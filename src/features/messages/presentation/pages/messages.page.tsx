import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { cn } from "cn";
import { APP_ROUTES } from "@/shared/constant/routes.constants";
import {
  Conversation,
  Message,
  type ConversationFilter,
  type MessageAttachment,
} from "@/shared/domain";
import { ChatRoom } from "../components/chat-room";
import { ConversationList } from "../components/conversation-list";
import { MessagesHeader } from "../components/messages-header";
import { NewChatDialog, type ContactItem } from "../components/new-chat-dialog";
import { useMainHeaderSlot } from "@/app/shell/main/header";
import { useLayout } from "@/app/providers/layout-provider";
import {
  sessionStore,
  useRememberedMessagesRoom,
  workspaceRouteMemoryStore,
} from "@/shared/store";
import {
  emitConversationTyping,
  joinConversationRoom,
  MESSAGES_CONVERSATIONS_QUERY_KEY,
  messagesRealtimeService,
  useConversationsQuery,
  useConversationDetailQuery,
  useSendMessageMutation,
  useCreateConversationMutation,
  useToggleReactionMutation,
} from "../../application";
import { useOrganizationMembersQuery } from "@/features/organization/application/queries/use-organization-members.query";

export function MessagesPage() {
  const { element: headerSlot } = useMainHeaderSlot();
  const { isSidebarOpen, setSidebarOpen } = useLayout();
  const { conversationId } = useParams<{ conversationId?: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const currentUser = sessionStore((state) => state.currentUser);
  const organizationId = currentUser?.activeOrganization?.id;
  const currentUserId = currentUser?.user?.id;
  const rememberedRoomId = useRememberedMessagesRoom(organizationId);

  // Real backend query for organization members
  const { data: members = [] } = useOrganizationMembersQuery(organizationId);

  // Real backend query for user conversations
  const conversationsQuery = useConversationsQuery(
    organizationId,
    currentUserId,
    members,
  );
  const conversations: Conversation[] = useMemo(
    () => conversationsQuery.data ?? [],
    [conversationsQuery.data],
  );

  // Active selected conversation from URL
  const selectedId = conversationId ?? null;

  // Persist active chat room in current session memory
  useEffect(() => {
    if (!organizationId || !conversationId) return;
    workspaceRouteMemoryStore
      .getState()
      .setMessagesRoom(organizationId, conversationId);
  }, [conversationId, organizationId]);

  // Join the active conversation Socket.IO room so chat:new_message and typing events flow to handlers
  useEffect(() => {
    if (!selectedId) return;
    return joinConversationRoom(selectedId);
  }, [selectedId]);

  const rawTypingUserIds = useSyncExternalStore(
    messagesRealtimeService.subscribe,
    () => messagesRealtimeService.getTypingUserIds(selectedId),
  );

  const typingContent = useMemo(() => {
    const others = rawTypingUserIds.filter((id) => id !== currentUserId);
    if (others.length === 0) return null;
    if (others.length === 1) {
      const member = members.find((m) => m.userId === others[0]);
      const displayName = member?.getDisplayName();
      return displayName ? (
        <>
          <span className="font-medium">{displayName}</span> is typing...
        </>
      ) : (
        "Typing..."
      );
    }
    return `${others.length} people typing...`;
  }, [rawTypingUserIds, currentUserId, members]);

  const handleTypingChange = useCallback(
    (isTyping: boolean) => {
      if (!selectedId) return;
      emitConversationTyping(selectedId, isTyping);
    },
    [selectedId],
  );

  // Chat list visibility state (especially for mobile and collapsible view)
  const [isChatListOpen, setIsChatListOpen] = useState(true);

  // Active conversation detail from backend (real messages)
  const detailQuery = useConversationDetailQuery(
    selectedId,
    currentUserId,
    members,
  );

  // Sync unread count clearing when an unread room is opened, or clear stale 404 room
  useEffect(() => {
    if (!selectedId || !organizationId) return;
    if (detailQuery.data) {
      const summary = conversations.find((c) => c.id === selectedId);
      if (summary && summary.unreadCount > 0) {
        void queryClient.invalidateQueries({
          queryKey: [MESSAGES_CONVERSATIONS_QUERY_KEY, organizationId],
        });
      }
      return;
    }
    if (detailQuery.error) {
      const status = (detailQuery.error as { response?: { status?: number } })?.response?.status;
      if (status === 404) {
        workspaceRouteMemoryStore.getState().setMessagesRoom(organizationId, null);
        navigate(APP_ROUTES.MESSAGES, { replace: true });
      }
    }
  }, [conversations, detailQuery.data, detailQuery.error, navigate, organizationId, queryClient, selectedId]);

  // Mutations for real messaging
  const sendMessageMutation = useSendMessageMutation(selectedId, organizationId);
  const toggleReactionMutation = useToggleReactionMutation(selectedId);
  const createConversationMutation = useCreateConversationMutation(organizationId);
  const [failedByConversation, setFailedByConversation] = useState<
    Record<string, Message[]>
  >({});

  // Filters and search
  const [activeFilter, setActiveFilter] = useState<ConversationFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [newChatDialogOpen, setNewChatDialogOpen] = useState(false);

  // Active conversation object (combines summary + detailed messages + failed local sends)
  const activeConversation = useMemo<Conversation | null>(() => {
    if (!selectedId) return null;
    const base = conversations.find((c) => c.id === selectedId);
    const failedMessages = failedByConversation[selectedId] ?? [];
    const baseMessages = detailQuery.data?.messages ?? base?.messages ?? [];
    const combinedMessages = [...baseMessages, ...failedMessages];

    if (!base) {
      if (!detailQuery.data?.conversation) return null;
      return new Conversation({
        ...detailQuery.data.conversation,
        messages: combinedMessages,
      });
    }

    return new Conversation({
      ...base,
      messages: combinedMessages,
    });
  }, [conversations, selectedId, detailQuery.data, failedByConversation]);

  const enrichedConversations = useMemo(() => {
    const detailConv = detailQuery.data?.conversation;
    if (!detailConv?.lastMessage) return conversations;
    return conversations.map((c) => {
      if (c.id !== detailConv.id || c.lastMessage) return c;
      return new Conversation({
        ...c,
        lastMessage: detailConv.lastMessage,
        lastMessageTime: detailConv.lastMessageTime || c.lastMessageTime,
      });
    });
  }, [conversations, detailQuery.data]);

  // Compute filtered conversations list
  const filteredConversations = useMemo(() => {
    return enrichedConversations.filter((c) => {
      // 1. Unread Only filter (from header toggle)
      if (unreadOnly && c.unreadCount === 0) {
        return false;
      }

      // 2. Tab filter
      if (activeFilter === "unread" && c.unreadCount === 0) {
        return false;
      }
      if (activeFilter === "direct" && c.type !== "direct") {
        return false;
      }
      if (activeFilter === "groups" && c.type !== "group") {
        return false;
      }

      // 3. Search query filter
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchesName = c.name.toLowerCase().includes(query);
        const matchesLast = c.lastMessage?.toLowerCase().includes(query);
        const matchesSubtitle = c.subtitle?.toLowerCase().includes(query);
        if (!matchesName && !matchesLast && !matchesSubtitle) {
          return false;
        }
      }

      return true;
    });
  }, [enrichedConversations, unreadOnly, activeFilter, searchQuery]);

  // Handlers
  const handleSelectConversation = (id: string) => {
    if (organizationId) {
      workspaceRouteMemoryStore.getState().setMessagesRoom(organizationId, id);
    }
    navigate(`${APP_ROUTES.MESSAGES}/${id}`);
    // On mobile, hide chat list to reveal chat room
    setIsChatListOpen(false);
    // On desktop, if sidebar was expanded, minimize it to reveal the chat room
    if (isSidebarOpen) {
      setSidebarOpen(false);
    }
  };

  const handleToggleChatList = () => {
    if (isSidebarOpen) {
      // If sidebar is expanded on desktop, auto-minimize sidebar and show the chat list
      setSidebarOpen(false);
      setIsChatListOpen(true);
    } else {
      setIsChatListOpen((prev) => !prev);
    }
  };

  const handleHideChatList = () => {
    setIsChatListOpen(false);
  };

  const handleSendMessage = (
    content: string,
    attachments?: MessageAttachment[],
  ) => {
    const trimmed = content.trim();
    const hasAttachments = Boolean(attachments && attachments.length > 0);
    if (!selectedId || (!trimmed && !hasAttachments)) return;
    const targetConversationId = selectedId;
    sendMessageMutation.mutate(
      {
        content: trimmed,
        attachmentUrl: attachments?.[0]?.url ?? null,
        attachments: attachments?.map<Record<string, unknown>>(
          (attachment) => ({ ...attachment }),
        ),
      },
      {
        onError: () => {
          const ownName = currentUser?.user
            ? `${currentUser.user.firstName ?? ""} ${currentUser.user.lastName ?? ""}`.trim() ||
              currentUser.user.email ||
              "You"
            : "You";
          const failedMsg = new Message({
            id: `failed-${Date.now()}`,
            senderId: currentUserId ?? "me",
            senderName: ownName,
            senderAvatar: currentUser?.user?.image ?? undefined,
            content: trimmed,
            attachments,
            createdAt: new Date().toLocaleTimeString([], {
              hour: "numeric",
              minute: "2-digit",
            }),
            isMine: true,
            sendFailed: true,
          });
          setFailedByConversation((prev) => ({
            ...prev,
            [targetConversationId]: [
              ...(prev[targetConversationId] ?? []),
              failedMsg,
            ],
          }));
        },
      },
    );
  };

  const handleRetryMessage = (failedMsg: Message) => {
    if (!selectedId) return;
    const targetConversationId = selectedId;
    setFailedByConversation((prev) => ({
      ...prev,
      [targetConversationId]: (prev[targetConversationId] ?? []).filter(
        (m) => m.id !== failedMsg.id,
      ),
    }));
    handleSendMessage(failedMsg.content, failedMsg.attachments);
  };

  const handleReact = (messageId: string, emoji: string) => {
    if (!selectedId) return;
    toggleReactionMutation.mutate({ messageId, emoji });
  };

  const handleMarkAllAsRead = () => {
    // Optional mark read handler
  };

  const handleStartChatFromContact = async (contact: ContactItem) => {
    if (!organizationId || !currentUserId) return;

    const existing = conversations.find((c) => c.id === contact.id);
    if (existing) {
      handleSelectConversation(existing.id);
      return;
    }

    const convType = (contact.conversationType ??
      (contact.type === "group" ? "classroom_group" : "teacher_teacher")) as
      | "student_teacher"
      | "parent_admin"
      | "classroom_group";
    const participants =
      contact.type === "group"
        ? [currentUserId]
        : [currentUserId, contact.userId ?? contact.id];

    try {
      const res = (await createConversationMutation.mutateAsync({
        orgId: organizationId,
        type: convType,
        participants,
        studentId:
          contact.conversationType === "student_teacher"
            ? currentUser?.user?.userType === "student"
              ? currentUserId
              : contact.userId ?? contact.id
            : undefined,
        parentId:
          contact.conversationType === "parent_admin"
            ? currentUser?.user?.userType === "parent"
              ? currentUserId
              : contact.userId ?? contact.id
            : undefined,
        classroomId: contact.classroomId,
        subject: contact.name,
      })) as { id?: string; conversationId?: string } | undefined;
      const createdId = res?.id || res?.conversationId;
      if (createdId) {
        handleSelectConversation(createdId);
      }
    } catch (e) {
      console.error("Failed to start conversation:", e);
    }
  };

  if (!conversationId && organizationId && rememberedRoomId) {
    return (
      <Navigate to={`${APP_ROUTES.MESSAGES}/${rememberedRoomId}`} replace />
    );
  }

  return (
    <>
      {/* 1. Header with Unread Toggle (Switch) & New Chat Button */}
      <MessagesHeader
        headerSlot={headerSlot}
        unreadOnly={unreadOnly}
        onToggleUnreadOnly={() => setUnreadOnly((prev) => !prev)}
        onOpenNewChat={() => setNewChatDialogOpen(true)}
      />

      {/* 2. Main Responsive Split Layout */}
      <div className="flex h-full w-full min-h-0 min-w-0 flex-1 overflow-hidden">
        {/* Left Column: Chat List */}
        <div
          className={cn(
            "h-full min-h-0 overflow-hidden flex-col bg-background/60",
            // Mobile visibility:
            isChatListOpen ? "flex w-full" : "hidden",
            // Desktop visibility:
            // When sidebar is expanded: auto-hide chat list
            // When sidebar is minimized: show chat list if isChatListOpen is true
            isSidebarOpen
              ? "md:hidden"
              : isChatListOpen
                ? "md:flex md:w-80 md:shrink-0 lg:w-96 md:border-r md:border-border/40"
                : "md:hidden",
          )}
        >
          <ConversationList
            conversations={filteredConversations}
            selectedId={selectedId}
            onSelect={handleSelectConversation}
            activeFilter={activeFilter}
            onFilterChange={setActiveFilter}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            onMarkAllAsRead={handleMarkAllAsRead}
            onStartNewChat={() => setNewChatDialogOpen(true)}
            onToggleCollapse={handleHideChatList}
          />
        </div>

        {/* Right Column: Chat Room or Empty State Card */}
        <div
          className={cn(
            "h-full min-h-0 overflow-hidden flex-col flex-1 min-w-0 bg-background",
            // Mobile visibility:
            !isChatListOpen ? "flex w-full" : "hidden",
            // Desktop visibility:
            // Always visible on desktop
            "md:flex",
          )}
        >
          <ChatRoom
            conversation={activeConversation}
            typingContent={typingContent}
            onSendMessage={handleSendMessage}
            onTypingChange={handleTypingChange}
            onReact={handleReact}
            onRetryMessage={handleRetryMessage}
            onCreateNewMessage={() => setNewChatDialogOpen(true)}
            onBrowseContacts={() => setNewChatDialogOpen(true)}
            onToggleChatList={handleToggleChatList}
            isChatListOpen={isChatListOpen}
          />
        </div>
      </div>

      {/* 3. New Chat Modal Dialog */}
      <NewChatDialog
        open={newChatDialogOpen}
        onOpenChange={setNewChatDialogOpen}
        onStartChat={handleStartChatFromContact}
      />
    </>
  );
}
