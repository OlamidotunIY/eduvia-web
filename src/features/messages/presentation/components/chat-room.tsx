import { useEffect, useMemo, useRef, type ReactNode } from "react";
import {
  ArrowLeft,
  ArrowDown,
  Calculator,
  GraduationCap,
  Leaf,
  MoreHorizontal,
  PanelLeft,
  Search,
  ShieldCheck,
  Star,
  UsersRound,
  X,
} from "lucide-react";
import type { Conversation, Message, MessageAttachment } from "@/shared/domain";
import { ChatStatusMarker } from "@/shared/composites/chat";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { ChatEmptyState } from "./chat-empty-state";
import { ChatMessage } from "./chat-message";
import { ConversationOffersStrip } from "./conversation-offers-strip";
import { MessageInput } from "./message-input";
import { Avatar, AvatarFallback, AvatarImage } from "@/shared/ui/avatar";
import { MessageGroup } from "@/shared/ui/message";

interface ChatRoomProps {
  conversation: Conversation | null;
  typingContent?: ReactNode | null;
  onSendMessage: (content: string, attachments?: MessageAttachment[]) => void;
  onTypingChange?: (isTyping: boolean) => void;
  onReact: (messageId: string, emoji: string) => void;
  onRetryMessage?: (message: Message) => void;
  onAttachmentClick?: (attachment: MessageAttachment, index: number) => void;
  onCreateNewMessage: () => void;
  onBrowseContacts: () => void;
  onToggleChatList?: () => void;
  isChatListOpen?: boolean;
  onCloseDrawer?: () => void;
}

/** Groups consecutive messages sent by the same participant into turns unless split by unread/failure markers. */
function groupConsecutiveMessages(messages: Message[]): Message[][] {
  const groups: Message[][] = [];
  for (const msg of messages) {
    const currentGroup = groups[groups.length - 1];
    const prev = currentGroup?.[currentGroup.length - 1];
    const canGroup =
      prev &&
      prev.senderId === msg.senderId &&
      Boolean(prev.sendFailed) === Boolean(msg.sendFailed) &&
      !msg.isUnreadDividerBefore;

    if (canGroup) {
      currentGroup.push(msg);
    } else {
      groups.push([msg]);
    }
  }
  return groups;
}

export function ChatRoom({
  conversation,
  typingContent,
  onSendMessage,
  onTypingChange,
  onReact,
  onRetryMessage,
  onAttachmentClick,
  onCreateNewMessage,
  onBrowseContacts,
  onToggleChatList,
  isChatListOpen,
  onCloseDrawer,
}: ChatRoomProps) {
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const groupedMessages = useMemo(
    () => groupConsecutiveMessages(conversation?.messages ?? []),
    [conversation?.messages],
  );

  // Auto-scroll on new message or typing indicator change
  const isTyping = Boolean(typingContent);
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [conversation?.messages.length, isTyping]);

  if (!conversation) {
    return (
      <ChatEmptyState
        onCreateNewMessage={onCreateNewMessage}
        onBrowseContacts={onBrowseContacts}
        onToggleChatList={onToggleChatList}
        isChatListOpen={isChatListOpen}
      />
    );
  }

  const renderHeaderIcon = () => {
    if (conversation.type === "direct" && conversation.avatar) {
      return (
        <Avatar className="size-9 rounded-full border border-border/40">
          <AvatarImage
            src={conversation.avatar}
            alt={conversation.name}
            className="object-cover"
          />
          <AvatarFallback className="rounded-full text-xs font-semibold bg-muted">
            {conversation.name
              .trim()
              .split(/\s+/)
              .filter(Boolean)
              .slice(0, 2)
              .map((p) => p[0])
              .join("")
              .toUpperCase() || "U"}
          </AvatarFallback>
        </Avatar>
      );
    }

    const colorClasses = {
      emerald: "bg-[#0f3424] text-[#00c978] border-[#1c553a]",
      purple: "bg-[#1e1933] text-[#a78bfa] border-[#372a5a]",
      blue: "bg-[#112438] text-[#38bdf8] border-[#1c4164]",
      amber: "bg-[#2d1f14] text-[#fb923c] border-[#52331d]",
      leaf: "bg-[#0f3424] text-[#4ade80] border-[#1c553a]",
    }[conversation.iconColor ?? "emerald"];

    const IconComponent = {
      users: UsersRound,
      graduation: GraduationCap,
      calculator: Calculator,
      shield: ShieldCheck,
      leaf: Leaf,
    }[conversation.iconType ?? "users"];

    return (
      <div
        className={`flex size-9 items-center justify-center rounded-xl border ${colorClasses}`}
      >
        <IconComponent className="size-4.5" />
      </div>
    );
  };

  return (
    <div className="flex h-full min-h-0 flex-1 min-w-0 flex-col bg-background overflow-hidden">
      {/* 1. Chat Header */}
      <div className="flex h-14 items-center justify-between border-b border-border/40 px-3.5 md:px-5 shrink-0 bg-background/50">
        <div className="flex items-center gap-2.5 md:gap-3 min-w-0">
          {onToggleChatList && (
            <button
              type="button"
              onClick={onToggleChatList}
              title={
                isChatListOpen
                  ? "Hide conversation list"
                  : "Show conversation list"
              }
              className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-border/40 text-muted-foreground hover:bg-muted/30 hover:text-foreground transition-colors cursor-pointer"
            >
              <PanelLeft className="size-4 hidden md:block" />
              <ArrowLeft className="size-4 md:hidden" />
            </button>
          )}
          {renderHeaderIcon()}
          <div className="min-w-0 flex-1">
            <h3 className="truncate font-heading text-sm font-bold text-foreground">
              {conversation.name}
            </h3>
            {conversation.subtitle && (
              <p className="truncate text-xs text-muted-foreground">
                {conversation.subtitle}
              </p>
            )}
          </div>
        </div>

        {/* Action icons */}
        <div className="flex items-center gap-1.5 shrink-0 text-muted-foreground">
          <button
            type="button"
            title="Search in conversation"
            className="flex size-8 items-center justify-center rounded-lg border border-border/40 hover:bg-muted/30 hover:text-foreground transition-colors cursor-pointer"
          >
            <Search className="size-4" />
          </button>
          <button
            type="button"
            title="Star conversation"
            className="flex size-8 items-center justify-center rounded-lg border border-border/40 hover:bg-muted/30 hover:text-foreground transition-colors cursor-pointer"
          >
            <Star className="size-4" />
          </button>
          <button
            type="button"
            title="Conversation members"
            className="flex size-8 items-center justify-center rounded-lg border border-border/40 hover:bg-muted/30 hover:text-foreground transition-colors cursor-pointer"
          >
            <UsersRound className="size-4" />
          </button>
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <button
                  type="button"
                  title="More options"
                  aria-label="More chat options"
                  className="flex size-8 items-center justify-center rounded-lg border border-border/40 hover:bg-muted/30 hover:text-foreground transition-colors cursor-pointer"
                />
              }
            >
              <MoreHorizontal className="size-4" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-44">
              <DropdownMenuItem
                onClick={() =>
                  messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
                }
              >
                <ArrowDown className="size-4" />
                <span>Jump to latest</span>
              </DropdownMenuItem>
              {onCloseDrawer ? (
                <DropdownMenuItem onClick={onCloseDrawer}>
                  <X className="size-4" />
                  <span>Close chat</span>
                </DropdownMenuItem>
              ) : null}
            </DropdownMenuContent>
          </DropdownMenu>

          {onCloseDrawer ? (
            <button
              type="button"
              onClick={onCloseDrawer}
              title="Close chat"
              aria-label="Close chat"
              className="flex md:hidden size-8 items-center justify-center rounded-lg border border-border/40 hover:bg-muted/30 hover:text-foreground transition-colors cursor-pointer"
            >
              <X className="size-4" />
            </button>
          ) : null}
        </div>
      </div>

      {/* 2. Messages Scroll Area */}
      <div className="min-h-0 flex-1 overflow-y-auto px-4 md:px-6 py-4">
        <MessageGroup className="gap-5">
          {groupedMessages.map((group) => (
            <ChatMessage
              key={group[0].id}
              messages={group}
              onReact={onReact}
              onRetry={onRetryMessage}
              onAttachmentClick={onAttachmentClick}
            />
          ))}

          {typingContent && (
            <ChatStatusMarker>{typingContent}</ChatStatusMarker>
          )}
        </MessageGroup>

        <div ref={messagesEndRef} />
      </div>

      {/* Custom Enrollment Offers Strip */}
      <ConversationOffersStrip
        conversationId={conversation.id}
        isDirect={conversation.type === "direct"}
      />

      {/* 3. Bottom Message Input */}
      <MessageInput
        conversationName={conversation.name}
        onSendMessage={onSendMessage}
        onTypingChange={onTypingChange}
      />
    </div>
  );
}
