import * as React from "react";
import { CheckIcon, CopyIcon, PencilIcon } from "lucide-react";
import { Markdown } from "@/shared/composites/ai";
import {
  ChatAiResponseFooter,
  ChatDeliveryFooter,
  ChatStatusMarker,
  MessageAction,
} from "@/shared/composites/chat";
import type { AiMessage } from "@/shared/domain";
import { Bubble, BubbleContent } from "@/shared/ui/bubble";
import {
  Message as ShadcnMessage,
  MessageContent,
  MessageFooter,
} from "@/shared/ui/message";
import { TooltipProvider } from "@/shared/ui/tooltip";
import { AssistantToolTrace } from "./assistant-tool-trace";
import { HitlConfirmationCard } from "./hitl-confirmation-card";
import { MessageSources } from "./message-sources";
import { OrchestrationPipeline } from "./orchestration-pipeline";

interface MessageTurnProps {
  message: AiMessage;
  threadId: string;
  onResumeOrchestration: (threadId: string) => void;
  onSpeakReply: (threadId: string, text: string) => void;
  onRetryMessage?: (threadId: string, message: AiMessage) => void;
  onEditMessage?: (threadId: string, message: AiMessage) => void;
  onResumeInterrupt?: (
    threadId: string,
    messageId: string,
    interruptId: string,
    decision: "approve" | "reject",
  ) => void;
}

function formatToolChip(name: string): string {
  return name.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export function MessageTurn({
  message,
  threadId,
  onResumeOrchestration,
  onSpeakReply,
  onRetryMessage,
  onEditMessage,
  onResumeInterrupt,
}: MessageTurnProps) {
  const [copiedUser, setCopiedUser] = React.useState(false);

  React.useEffect(() => {
    if (!copiedUser) return;
    const timeout = window.setTimeout(() => setCopiedUser(false), 2000);
    return () => window.clearTimeout(timeout);
  }, [copiedUser]);

  if (message.isUser()) {
    return (
      <ShadcnMessage align="end" className="animate-in fade-in-50 duration-200">
        <MessageContent className="gap-2">
          <Bubble align="end" variant="muted">
            <BubbleContent>{message.content}</BubbleContent>
          </Bubble>
          {message.sendError ? (
            <div className="flex items-center justify-end gap-2">
              {onEditMessage && (
                <button
                  type="button"
                  onClick={() => onEditMessage(threadId, message)}
                  className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-colors cursor-pointer"
                >
                  <PencilIcon className="size-3" />
                  <span>Edit</span>
                </button>
              )}
              <ChatDeliveryFooter
                errorLabel={message.sendError}
                onRetry={
                  onRetryMessage
                    ? () => onRetryMessage(threadId, message)
                    : undefined
                }
              />
            </div>
          ) : (
            <TooltipProvider delay={200}>
              <MessageFooter>
                {onEditMessage && (
                  <MessageAction
                    label="Edit prompt"
                    onClick={() => onEditMessage(threadId, message)}
                  >
                    <PencilIcon className="size-3.5" />
                  </MessageAction>
                )}
                <MessageAction
                  label={copiedUser ? "Copied" : "Copy"}
                  onClick={() => {
                    void navigator.clipboard.writeText(message.content);
                    setCopiedUser(true);
                  }}
                >
                  {copiedUser ? (
                    <CheckIcon className="size-3.5" />
                  ) : (
                    <CopyIcon className="size-3.5" />
                  )}
                </MessageAction>
              </MessageFooter>
            </TooltipProvider>
          )}
        </MessageContent>
      </ShadcnMessage>
    );
  }

  const activeToolsSummary =
    message.activeTools.length > 0
      ? ` · ${message.activeTools.map(formatToolChip).join(", ")}`
      : "";

  const isStatusVisible = Boolean(
    message.statusLabel ||
      (message.isStreaming &&
        !message.content &&
        !message.hasToolSteps() &&
        message.interrupts.length === 0),
  );

  if (
    !isStatusVisible &&
    !message.content &&
    !message.orchestration &&
    !message.hasToolSteps() &&
    !message.reasoning &&
    message.interrupts.length === 0
  ) {
    return null;
  }

  return (
    <ShadcnMessage className="animate-in fade-in-50 duration-200">
      <MessageContent className="gap-3">
        {isStatusVisible && (
          <ChatStatusMarker>
            {message.statusLabel ?? "Thinking…"}
            {activeToolsSummary}
          </ChatStatusMarker>
        )}

        <AssistantToolTrace
          toolSteps={message.toolSteps}
          reasoning={message.reasoning}
          isStreaming={message.isStreaming}
          isAnswering={message.content.length > 0}
        />

        {message.interrupts.map((interrupt) => (
          <HitlConfirmationCard
            key={interrupt.interruptId}
            interrupt={interrupt}
            onDecision={(interruptId, decision) =>
              onResumeInterrupt?.(threadId, message.id, interruptId, decision)
            }
          />
        ))}

        {message.content && (
          <Markdown isStreaming={message.isStreaming}>
            {message.content}
          </Markdown>
        )}

        {message.orchestration && (
          <OrchestrationPipeline
            plan={message.orchestration}
            threadId={threadId}
            onResumeOrchestration={onResumeOrchestration}
          />
        )}

        {!message.isStreaming && message.hasCitations() && (
          <MessageSources citations={message.citations} />
        )}

        {message.content && !message.isStreaming && (
          <ChatAiResponseFooter
            content={message.content}
            onSpeak={() =>
              onSpeakReply(
                threadId,
                message.spokenNote ?? message.content.slice(0, 150),
              )
            }
          />
        )}
      </MessageContent>
    </ShadcnMessage>
  );
}
