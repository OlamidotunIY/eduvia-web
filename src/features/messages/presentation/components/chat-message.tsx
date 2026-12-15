import { SmilePlus } from "lucide-react";
import { cn } from "cn";
import type { Message, MessageAttachment } from "@/shared/domain";
import {
  ChatAttachmentList,
  ChatDeliveryFooter,
} from "@/shared/composites/chat";
import { Avatar, AvatarFallback, AvatarImage } from "@/shared/ui/avatar";
import {
  Bubble,
  BubbleContent,
  BubbleGroup,
  BubbleReactions,
} from "@/shared/ui/bubble";
import { Marker, MarkerContent } from "@/shared/ui/marker";
import { MessageContent, MessageHeader } from "@/shared/ui/message";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/shared/ui/popover";
import {
  RichTextContent,
  stripRichTextToPlainText,
} from "@/shared/ui/rich-text-editor";

const QUICK_REACTIONS = ["👍", "❤️", "😂", "😮", "🎉"] as const;

interface ChatMessageProps {
  messages?: Message[];
  message?: Message;
  onReact: (messageId: string, emoji: string) => void;
  onRetry?: (message: Message) => void;
  onAttachmentClick?: (attachment: MessageAttachment, index: number) => void;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return "U";
}

function renderSingleMessageItem(
  msg: Message,
  isMine: boolean,
  isLastInTurn: boolean,
  onReact: (messageId: string, emoji: string) => void,
  onAttachmentClick?: (attachment: MessageAttachment, index: number) => void,
) {
  const hasReactions = Boolean(msg.reactions && msg.reactions.length > 0);
  const canReact = !msg.sendFailed && !msg.id.startsWith("failed-");

  const hasTextContent = stripRichTextToPlainText(msg.content).length > 0;

  return (
    <div
      key={msg.id}
      className={cn(
        "group/item flex flex-col gap-1.5 min-w-0 max-w-full",
        isMine ? "items-end" : "items-start",
      )}
    >
      {msg.attachments && msg.attachments.length > 0 && (
        <ChatAttachmentList
          attachments={msg.attachments}
          onAttachmentClick={onAttachmentClick}
        />
      )}

      {hasTextContent && (
        <div
          className={cn(
            "flex items-center gap-1.5 min-w-0 max-w-full",
            isMine ? "flex-row-reverse" : "flex-row",
          )}
        >
          <Bubble
            variant={isMine ? "default" : "muted"}
            align={isMine ? "end" : "start"}
            className={cn(
              "max-w-full",
              hasReactions && !isLastInTurn && "mb-3.5",
            )}
          >
            <BubbleContent className="min-w-28">
              <RichTextContent
                content={msg.content}
                className={
                  isMine
                    ? "text-primary-foreground [&_*]:text-primary-foreground [&_a]:underline [&_code]:bg-white/20 [&_blockquote]:border-white/50"
                    : "text-foreground [&_code]:bg-background/60"
                }
              />
            </BubbleContent>
            {hasReactions && (
              <BubbleReactions align={isMine ? "end" : "start"}>
                {msg.reactions!.map((reaction) => (
                  <button
                    key={reaction.emoji}
                    type="button"
                    disabled={!canReact}
                    onClick={() => onReact(msg.id, reaction.emoji)}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-xs transition-colors cursor-pointer",
                      reaction.hasReacted
                        ? "bg-primary/15 text-primary font-semibold"
                        : "text-foreground/85 hover:bg-muted/80",
                    )}
                  >
                    <span>{reaction.emoji}</span>
                    {reaction.count > 1 && (
                      <span className="text-[11px] font-medium">
                        {reaction.count}
                      </span>
                    )}
                  </button>
                ))}
              </BubbleReactions>
            )}
          </Bubble>

          {canReact && (
            <Popover>
              <PopoverTrigger
                render={
                  <button
                    type="button"
                    title="React"
                    aria-label="Add reaction"
                    className="opacity-0 group-hover/item:opacity-100 focus-visible:opacity-100 transition-opacity flex size-6 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
                  />
                }
              >
                <SmilePlus className="size-3.5" />
              </PopoverTrigger>
              <PopoverContent
                align={isMine ? "end" : "start"}
                className="w-auto p-1.5 flex items-center gap-1"
              >
                {QUICK_REACTIONS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => onReact(msg.id, emoji)}
                    className="flex size-7 items-center justify-center rounded-md text-base hover:bg-muted transition-colors cursor-pointer"
                  >
                    {emoji}
                  </button>
                ))}
              </PopoverContent>
            </Popover>
          )}
        </div>
      )}
    </div>
  );
}

/** Renders a single message or a grouped consecutive turn with Avatar aligned to the bubble baseline and Footer below. */
export function ChatMessage({
  messages,
  message,
  onReact,
  onRetry,
  onAttachmentClick,
}: ChatMessageProps) {
  const items = messages ?? (message ? [message] : []);
  if (items.length === 0) return null;

  const first = items[0];
  const last = items[items.length - 1];
  const isMine = first.isMine;
  const align = isMine ? "end" : "start";
  const lastHasReactions = Boolean(last.reactions && last.reactions.length > 0);

  return (
    <div className="space-y-3">
      {first.isUnreadDividerBefore && (
        <Marker variant="separator" className="my-4 text-xs text-muted-foreground">
          <MarkerContent className="rounded-full border border-border/60 bg-muted px-3 py-0.5 text-[11px] font-semibold text-foreground">
            New messages
          </MarkerContent>
        </Marker>
      )}

      <div
        data-slot="message"
        data-align={align}
        className={cn(
          "group/message flex w-full min-w-0 flex-col gap-1 text-sm",
          isMine ? "items-end" : "items-start",
        )}
      >
        {!isMine && (
          <MessageHeader className="pl-11 pr-0">
            <span className="font-semibold text-foreground">
              {first.senderName}
            </span>
          </MessageHeader>
        )}

        {/* Avatar and bubble container share the exact same bottom baseline */}
        <div
          className={cn(
            "flex w-full min-w-0 items-end gap-2",
            isMine ? "flex-row-reverse" : "flex-row",
          )}
        >
          <Avatar className="size-8 shrink-0 rounded-full bg-muted">
            <AvatarImage
              src={first.senderAvatar}
              alt={first.senderName}
              className="object-cover"
            />
            <AvatarFallback className="rounded-full bg-muted text-xs font-semibold">
              {getInitials(first.senderName)}
            </AvatarFallback>
          </Avatar>

          <MessageContent className="gap-1.5">
            {items.length > 1 ? (
              <BubbleGroup data-slot="bubble-group">
                {items.map((msg, idx) =>
                  renderSingleMessageItem(
                    msg,
                    isMine,
                    idx === items.length - 1,
                    onReact,
                    onAttachmentClick,
                  ),
                )}
              </BubbleGroup>
            ) : (
              renderSingleMessageItem(
                first,
                isMine,
                true,
                onReact,
                onAttachmentClick,
              )
            )}
          </MessageContent>
        </div>

        {/* Footer sits underneath both the avatar and the message content */}
        <div
          className={cn(
            "flex w-full",
            isMine ? "justify-end pr-10" : "pl-10",
            lastHasReactions && "mt-3",
          )}
        >
          <ChatDeliveryFooter
            timestamp={last.createdAt}
            status={last.status}
            showStatusIcon={isMine}
            errorLabel={last.sendFailed ? "Failed to send" : null}
            onRetry={
              last.sendFailed && onRetry ? () => onRetry(last) : undefined
            }
          />
        </div>
      </div>
    </div>
  );
}
