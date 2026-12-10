import * as React from "react";
import { CheckIcon, CopyIcon, PaperclipIcon, PencilIcon } from "lucide-react";
import { Markdown } from "@/shared/composites/ai";
import {
  ChatAiResponseFooter,
  ChatDeliveryFooter,
  ChatStatusMarker,
  MessageAction,
} from "@/shared/composites/chat";
import type { AiMessage } from "@/shared/domain";
import { Badge } from "@/shared/ui/badge";
import { Bubble, BubbleContent } from "@/shared/ui/bubble";
import {
  Message as ShadcnMessage,
  MessageContent,
  MessageFooter,
} from "@/shared/ui/message";
import { TooltipProvider } from "@/shared/ui/tooltip";
import { CONTEXT_CATEGORY_META } from "../composer/composer-context-meta";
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
    const hasContextsOrFiles =
      message.contexts.length > 0 || message.attachments.length > 0;
    return (
      <ShadcnMessage align="end" className="animate-in fade-in-50 duration-200">
        <MessageContent className="gap-2">
          {hasContextsOrFiles && (
            <div className="flex flex-wrap justify-end gap-1.5">
              {message.contexts.map((ctx) => {
                const meta = CONTEXT_CATEGORY_META[ctx.category];
                const Icon = meta?.icon;
                return (
                  <Badge
                    key={`${ctx.category}-${ctx.id}`}
                    variant="secondary"
                    className="gap-1.5 rounded-lg border border-border/60 bg-muted/60 px-2 py-0.5 text-[11px] font-medium text-foreground/90"
                  >
                    {Icon && (
                      <Icon className="size-3 shrink-0 text-muted-foreground" />
                    )}
                    <span className="max-w-44 truncate">{ctx.label}</span>
                  </Badge>
                );
              })}
              {message.attachments.map((file, idx) => (
                <Badge
                  key={`${file.name}-${idx}`}
                  variant="secondary"
                  className="gap-1.5 rounded-lg border border-border/60 bg-muted/60 px-2 py-0.5 text-[11px] font-medium text-foreground/90"
                >
                  <PaperclipIcon className="size-3 shrink-0 text-muted-foreground" />
                  <span className="max-w-44 truncate">{file.name}</span>
                </Badge>
              ))}
            </div>
          )}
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

        {message.timeline.length > 0 ? (
          <>
            {message.timeline.map((block, idx) =>
              block.kind === "tool" ? (
                <AssistantToolTrace
                  key={block.id}
                  toolSteps={[block.step]}
                  reasoning={idx === 0 ? message.reasoning : undefined}
                  isStreaming={
                    message.isStreaming && block.step.status === "running"
                  }
                  isAnswering={block.step.status !== "running"}
                />
              ) : (
                <Markdown
                  key={block.id}
                  isStreaming={
                    message.isStreaming && idx === message.timeline.length - 1
                  }
                >
                  {block.content}
                </Markdown>
              ),
            )}
            {message.interrupts.map((interrupt) => (
              <HitlConfirmationCard
                key={interrupt.interruptId}
                interrupt={interrupt}
                onDecision={(interruptId, decision) =>
                  onResumeInterrupt?.(
                    threadId,
                    message.id,
                    interruptId,
                    decision,
                  )
                }
              />
            ))}
          </>
        ) : (
          <>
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
                  onResumeInterrupt?.(
                    threadId,
                    message.id,
                    interruptId,
                    decision,
                  )
                }
              />
            ))}

            {message.content && (
              <Markdown isStreaming={message.isStreaming}>
                {message.content}
              </Markdown>
            )}
          </>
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
