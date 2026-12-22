import { Loader2, MessageSquare } from "lucide-react";
import { useCallback, useEffect, useMemo, useSyncExternalStore } from "react";
import {
  emitConversationTyping,
  joinConversationRoom,
  messagesRealtimeService,
  useConversationDetailQuery,
  useConversationsQuery,
  useSendMessageMutation,
  useToggleReactionMutation,
} from "@/features/messages/application";
import { ChatRoom } from "@/features/messages/presentation/components/chat-room";
import { useOrganizationMembersQuery } from "@/features/organization/application";
import { chatWsConnection, useScopedWsConnection } from "@/shared/api";
import { sessionStore } from "@/shared/store";
import type { MessageAttachment } from "@/shared/domain";

interface BoardChatDrawerContentProps {
  orgId?: string;
  classroomId?: string;
  classroomName?: string;
  onCloseDrawer?: () => void;
}

/**
 * Classroom Chat Drawer bound directly to the lesson's automatically provisioned classroom chatroom.
 * Reuses the platform's existing real-time ChatRoom component, mutations, and Socket.IO room.
 */
export function BoardChatDrawerContent({
  orgId: propOrgId,
  classroomId,
  classroomName,
  onCloseDrawer,
}: BoardChatDrawerContentProps) {
  const currentUser = sessionStore((s) => s.currentUser);
  const currentUserId = currentUser?.user?.id;
  const orgId = propOrgId ?? currentUser?.activeOrganization?.id;

  const { data: members = [] } = useOrganizationMembersQuery(orgId);
  const conversationsQuery = useConversationsQuery(orgId, currentUserId, members);

  const classroomConversationId = useMemo(() => {
    const list = conversationsQuery.data ?? [];
    if (!list.length) return null;

    if (classroomId) {
      const byClassroom = list.find(
        (c) => c.classroomId === classroomId || c.id === classroomId,
      );
      if (byClassroom) return byClassroom.id;
    }

    if (classroomName) {
      const lower = classroomName.trim().toLowerCase();
      const byExactClassroomGroup = list.find(
        (c) =>
          c.backendType === "classroom_group" &&
          c.name.trim().toLowerCase() === lower,
      );
      if (byExactClassroomGroup) return byExactClassroomGroup.id;

      const byName = list.find(
        (c) => c.type === "group" && c.name.toLowerCase().includes(lower),
      );
      if (byName) return byName.id;
    }

    return null;
  }, [classroomId, classroomName, conversationsQuery.data]);

  useScopedWsConnection(chatWsConnection, "/chat", Boolean(classroomConversationId));

  useEffect(() => {
    if (!classroomConversationId) return;
    return joinConversationRoom(classroomConversationId);
  }, [classroomConversationId]);

  const rawTypingUserIds = useSyncExternalStore(
    messagesRealtimeService.subscribe,
    () => messagesRealtimeService.getTypingUserIds(classroomConversationId),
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
      if (!classroomConversationId) return;
      emitConversationTyping(classroomConversationId, isTyping);
    },
    [classroomConversationId],
  );

  const detailQuery = useConversationDetailQuery(
    classroomConversationId,
    currentUserId,
    members,
  );
  const sendMutation = useSendMessageMutation(classroomConversationId, orgId);
  const reactionMutation = useToggleReactionMutation(classroomConversationId);

  if (
    conversationsQuery.isLoading ||
    (classroomConversationId && detailQuery.isLoading)
  ) {
    return (
      <div className="flex flex-1 items-center justify-center gap-2 text-xs text-muted-foreground">
        <Loader2 className="size-4 animate-spin" />
        <span>Loading classroom chat…</span>
      </div>
    );
  }

  if (!classroomConversationId || !detailQuery.data?.conversation) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-2 px-6 text-center text-xs text-muted-foreground">
        <MessageSquare className="size-7 opacity-40" />
        <p className="font-medium text-foreground">
          Classroom chatroom not ready yet
        </p>
        <p>
          Messages sent in this classroom will appear here automatically once
          the classroom chatroom is initialized.
        </p>
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <ChatRoom
        conversation={detailQuery.data.conversation}
        typingContent={typingContent}
        onTypingChange={handleTypingChange}
        onCloseDrawer={onCloseDrawer}
        onSendMessage={(content: string, attachments?: MessageAttachment[]) => {
          const trimmed = content.trim();
          const hasAttachments = Boolean(attachments && attachments.length > 0);
          if (!trimmed && !hasAttachments) return;
          sendMutation.mutate({
            content: trimmed,
            attachmentUrl: attachments?.[0]?.url ?? null,
            attachments: attachments?.map<Record<string, unknown>>(
              (attachment) => ({ ...attachment }),
            ),
          });
        }}
        onReact={(messageId, emoji) => {
          reactionMutation.mutate({ messageId, emoji });
        }}
        onCreateNewMessage={() => {}}
        onBrowseContacts={() => {}}
      />
    </div>
  );
}
