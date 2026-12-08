import { useEffect, useRef, useState } from "react";
import { ArrowDown } from "lucide-react";
import type { AiConversation, AiMessage } from "@/shared/domain";
import { MessageGroup } from "@/shared/ui/message";
import { MessageTurn } from "./message-turn";
import type { QuickCommandPrompt } from "./quick-prompts";
import { ThreadEmptyState } from "./thread-empty-state";
import { ThreadHeader } from "./thread-header";
import { ThreadLoadingSkeleton } from "./thread-loading-skeleton";

interface CommandCenterThreadProps {
  thread: AiConversation | null;
  composerHeight?: number;
  isLoadingThread?: boolean;
  quickPrompts: QuickCommandPrompt[];
  onNewSession: () => void;
  onSelectPrompt: (prompt: QuickCommandPrompt, runImmediately: boolean) => void;
  onResumeOrchestration: (threadId: string) => void;
  onSpeakReply: (threadId: string, spokenText: string) => void;
  onRetryMessage?: (threadId: string, message: AiMessage) => void;
  onEditMessage?: (threadId: string, message: AiMessage) => void;
  onResumeInterrupt?: (
    threadId: string,
    messageId: string,
    interruptId: string,
    decision: "approve" | "reject",
  ) => void;
}

export function CommandCenterThreadView({
  thread,
  composerHeight = 124,
  isLoadingThread = false,
  quickPrompts,
  onNewSession,
  onSelectPrompt,
  onResumeOrchestration,
  onSpeakReply,
  onRetryMessage,
  onEditMessage,
  onResumeInterrupt,
}: CommandCenterThreadProps) {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const bottomAnchorRef = useRef<HTMLDivElement>(null);
  const [showScrollBottom, setShowScrollBottom] = useState(false);

  const messageCount = thread?.messages.length ?? 0;
  const lastMessage =
    messageCount > 0 ? thread?.messages[messageCount - 1] : undefined;

  useEffect(() => {
    bottomAnchorRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [
    thread?.id,
    messageCount,
    lastMessage?.content,
    lastMessage?.statusLabel,
  ]);

  const handleScroll = () => {
    if (!scrollContainerRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = scrollContainerRef.current;
    setShowScrollBottom(scrollHeight - scrollTop - clientHeight > 120);
  };

  const scrollToBottom = () => {
    bottomAnchorRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="relative flex flex-1 min-h-0 flex-col overflow-hidden bg-background">
      <ThreadHeader thread={thread} onNewSession={onNewSession} />

      <div
        ref={scrollContainerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto px-4 sm:px-6 md:px-8 py-5 sm:py-6 scrollbar-thin"
      >
        <div
          className="mx-auto max-w-3xl lg:max-w-4xl xl:max-w-5xl space-y-6"
          style={{ paddingBottom: composerHeight + 24 }}
        >
          {isLoadingThread ? (
            <ThreadLoadingSkeleton />
          ) : !thread || thread.messages.length === 0 ? (
            <ThreadEmptyState
              quickPrompts={quickPrompts}
              onSelectPrompt={onSelectPrompt}
            />
          ) : (
            <MessageGroup className="gap-5">
              {thread.messages.map((message) => (
                <MessageTurn
                  key={message.id}
                  message={message}
                  threadId={thread.id}
                  onResumeOrchestration={onResumeOrchestration}
                  onSpeakReply={onSpeakReply}
                  onRetryMessage={onRetryMessage}
                  onEditMessage={onEditMessage}
                  onResumeInterrupt={onResumeInterrupt}
                />
              ))}
            </MessageGroup>
          )}

          <div ref={bottomAnchorRef} />
        </div>
      </div>

      {showScrollBottom && (
        <button
          type="button"
          onClick={scrollToBottom}
          aria-label="Scroll to latest message"
          style={{ bottom: composerHeight + 12 }}
          className="absolute left-1/2 -translate-x-1/2 flex size-8 items-center justify-center rounded-full border border-border/80 bg-background/95 hover:bg-muted text-muted-foreground hover:text-foreground shadow-md transition-all cursor-pointer backdrop-blur-xs z-30 animate-in fade-in-50 zoom-in-95"
        >
          <ArrowDown className="size-4" />
        </button>
      )}
    </div>
  );
}
