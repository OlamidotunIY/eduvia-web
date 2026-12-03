import { AiMarkdown } from "@/shared/composites/ai";
import {
  ChatAiResponseFooter,
  ChatDeliveryFooter,
  ChatStatusMarker,
} from "@/shared/composites/chat";
import type { AiMessage } from "@/shared/domain";
import { useSmoothedStream } from "@/shared/hooks";
import { Bubble, BubbleContent } from "@/shared/ui/bubble";
import { Message as ShadcnMessage, MessageContent } from "@/shared/ui/message";
import { AssistantToolTrace } from "./assistant-tool-trace";
import { OrchestrationPipeline } from "./orchestration-pipeline";

interface MessageTurnProps {
  message: AiMessage;
  threadId: string;
  onResumeOrchestration: (threadId: string) => void;
  onSpeakReply: (threadId: string, text: string) => void;
  onRetryMessage?: (threadId: string, message: AiMessage) => void;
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
}: MessageTurnProps) {
  const smoothedContent = useSmoothedStream(
    message.content,
    message.isStreaming,
  );

  if (message.isUser()) {
    return (
      <ShadcnMessage align="end" className="animate-in fade-in-50 duration-200">
        <MessageContent>
          <Bubble align="end">
            <BubbleContent>{message.content}</BubbleContent>
          </Bubble>
          {message.sendError && (
            <ChatDeliveryFooter
              errorLabel={message.sendError}
              onRetry={
                onRetryMessage
                  ? () => onRetryMessage(threadId, message)
                  : undefined
              }
            />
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
    message.statusLabel || (message.isStreaming && !message.content),
  );

  if (
    !isStatusVisible &&
    !smoothedContent &&
    !message.orchestration &&
    !message.hasToolSteps()
  ) {
    return null;
  }

  return (
    <div className="animate-in fade-in-50 duration-200 space-y-2">
      {isStatusVisible && (
        <ChatStatusMarker>
          {message.statusLabel ?? "Thinking…"}
          {activeToolsSummary}
        </ChatStatusMarker>
      )}

      <AssistantToolTrace
        toolSteps={message.toolSteps}
        isStreaming={message.isStreaming}
      />

      {(smoothedContent || message.orchestration) && (
        <ShadcnMessage>
          <MessageContent className="gap-1.5">
            {smoothedContent && (
              <Bubble variant="muted" className="max-w-full sm:max-w-[92%]">
                <BubbleContent className="max-w-full px-4 py-3">
                  <AiMarkdown content={smoothedContent} />
                </BubbleContent>
              </Bubble>
            )}

            {message.orchestration && (
              <OrchestrationPipeline
                plan={message.orchestration}
                threadId={threadId}
                onResumeOrchestration={onResumeOrchestration}
              />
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
      )}
    </div>
  );
}
