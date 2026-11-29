import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  CircleDot,
  Clock,
  FileText,
  MessageSquare,
  MoreHorizontal,
  PauseCircle,
  Play,
  Share2,
  Sparkles,
  Workflow,
  Zap,
} from "lucide-react";
import { cn } from "cn";
import { AiMarkdown, useSmoothedStream } from "@/features/ai";
import {
  ChatAiResponseFooter,
  ChatDeliveryFooter,
  ChatStatusMarker,
} from "@/shared/composites/chat";
import { Bubble, BubbleContent } from "@/shared/ui/bubble";
import {
  Message as ShadcnMessage,
  MessageContent,
  MessageGroup,
} from "@/shared/ui/message";
import { Skeleton } from "@/shared/ui/skeleton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import type {
  CommandMessage,
  CommandThread,
  OrchestrationPlan,
  QuickCommandPrompt,
} from "../../model/command-center.types";

interface CommandCenterThreadProps {
  thread: CommandThread | null;
  isLoadingThread?: boolean;
  firstName?: string;
  userInitials: string;
  quickPrompts: QuickCommandPrompt[];
  hasFloatingHud?: boolean;
  onNewSession: () => void;
  onTriggerVoice: () => void;
  onSelectPrompt: (prompt: QuickCommandPrompt, runImmediately: boolean) => void;
  onResumeOrchestration: (threadId: string) => void;
  onSpeakReply: (threadId: string, spokenText: string) => void;
  onRetryMessage?: (threadId: string, message: CommandMessage) => void;
}

// Orchestration Pipeline Card
function OrchestrationPipeline({
  plan,
  threadId,
  onResumeOrchestration,
}: {
  plan: OrchestrationPlan;
  threadId: string;
  onResumeOrchestration: (threadId: string) => void;
  onSpeakReply: (threadId: string, text: string) => void;
}) {
  const completedCount = plan.steps.filter((s) => s.status === "completed").length;

  return (
    <div className="mt-2.5 max-w-xl space-y-2">
      <div className="rounded-lg border border-border/60 bg-muted/20 dark:bg-[#141816] p-3">
        <div className="flex flex-wrap items-center justify-between gap-1.5 pb-2 border-b border-border/40">
          <div className="flex items-center gap-1.5 min-w-0">
            <Workflow className="size-3.5 shrink-0 text-emerald-500" aria-hidden="true" />
            <span className="truncate text-xs font-semibold text-foreground">
              {plan.goal}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <span className="text-[0.7rem] font-medium tabular-nums text-muted-foreground">
              {completedCount}/{plan.steps.length} steps
            </span>

            {plan.state === "paused" && (
              <button
                type="button"
                onClick={() => onResumeOrchestration(threadId)}
                className="inline-flex h-5.5 items-center gap-1 rounded bg-emerald-600 hover:bg-emerald-500 px-2 text-[0.7rem] font-semibold text-white transition-transform active:scale-[0.97] cursor-pointer"
              >
                <Play className="size-2 fill-current" />
                <span>Resume</span>
              </button>
            )}
          </div>
        </div>

        {/* Connected Vertical Step Spine */}
        <ol className="relative mt-2.5 ml-1.5 border-l border-border/60 pl-4 space-y-2.5">
          {plan.steps.map((step) => (
            <li key={step.id} className="relative">
              <span
                className="absolute -left-[22px] top-0.5 flex size-3.5 items-center justify-center rounded-full bg-background dark:bg-[#141816]"
                aria-hidden="true"
              >
                {step.status === "completed" ? (
                  <CheckCircle2 className="size-3 text-emerald-500" />
                ) : step.status === "running" ? (
                  <CircleDot className="size-3 text-emerald-400 motion-safe:animate-pulse" />
                ) : step.status === "paused" ? (
                  <PauseCircle className="size-3 text-amber-400" />
                ) : (
                  <Clock className="size-3 text-muted-foreground/60" />
                )}
              </span>

              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <span
                  className={cn(
                    "text-xs font-semibold",
                    step.status === "pending"
                      ? "text-muted-foreground"
                      : "text-foreground",
                  )}
                >
                  {step.title}
                </span>

                <div className="flex items-center gap-1 shrink-0">
                  {step.durationLabel && (
                    <span className="text-[0.65rem] tabular-nums text-muted-foreground/70">
                      {step.durationLabel}
                    </span>
                  )}
                  <span className="rounded border border-border/50 bg-background/60 px-1 py-0.2 text-[0.65rem] font-medium text-muted-foreground">
                    {step.module}
                  </span>
                </div>
              </div>

              <p className="mt-0.5 text-xs text-muted-foreground/85 leading-relaxed">
                {step.detail}
              </p>
            </li>
          ))}
        </ol>
      </div>

      {/* Deliverable Links */}
      {plan.artifacts && plan.artifacts.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {plan.artifacts.map((artifact) => (
            <Link
              key={artifact.id}
              to={artifact.targetRoute}
              className="flex min-w-48 max-w-xs items-center justify-between gap-2.5 rounded-lg border border-border/50 bg-muted/20 hover:border-emerald-500/40 p-2 transition-colors"
            >
              <div className="flex items-center gap-2 min-w-0">
                <div className="flex size-6 shrink-0 items-center justify-center rounded-md border border-border/50 bg-background text-emerald-500">
                  <FileText className="size-3" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-foreground">
                    {artifact.label}
                  </p>
                  <p className="truncate text-[0.65rem] text-muted-foreground">
                    {artifact.meta}
                  </p>
                </div>
              </div>
              <ArrowUpRight className="size-3 shrink-0 text-muted-foreground" />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

// Formatted Message Turn
function MessageTurn({
  message,
  threadId,
  onResumeOrchestration,
  onSpeakReply,
  onRetryMessage,
}: {
  message: CommandMessage;
  threadId: string;
  onResumeOrchestration: (threadId: string) => void;
  onSpeakReply: (threadId: string, text: string) => void;
  onRetryMessage?: (threadId: string, message: CommandMessage) => void;
}) {
  const isUser = message.role === "user";
  const [toolsExpanded, setToolsExpanded] = useState(false);
  const smoothedContent = useSmoothedStream(
    message.content,
    Boolean(message.isStreaming),
  );

  // User turn: @shadcn/message + @shadcn/bubble with retry footer on send error
  if (isUser) {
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

  // Assistant Turn: @shadcn/marker for live status + tool trace + @shadcn/bubble + @shadcn/message footer
  const formatToolChip = (name: string) =>
    name.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

  const activeToolsSummary =
    message.activeTools && message.activeTools.length > 0
      ? ` · ${message.activeTools.map(formatToolChip).join(", ")}`
      : "";

  const toolSteps = message.toolSteps ?? [];
  const hasToolSteps = toolSteps.length > 0;
  const showToolTrace = Boolean(message.isStreaming) || toolsExpanded;

  const isStatusVisible = Boolean(
    message.statusLabel || (message.isStreaming && !message.content),
  );

  if (!isStatusVisible && !smoothedContent && !message.orchestration && !hasToolSteps) {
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

      {hasToolSteps && (
        <div className="space-y-1.5 pl-1">
          {!message.isStreaming && (
            <button
              type="button"
              onClick={() => setToolsExpanded((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
            >
              <span>
                {toolSteps.length} {toolSteps.length === 1 ? "tool step" : "tool steps"}
              </span>
              <ChevronDown
                className={cn(
                  "size-3.5 transition-transform duration-150",
                  toolsExpanded && "rotate-180",
                )}
              />
            </button>
          )}

          {showToolTrace && (
            <div className="space-y-1.5 border-l border-border/60 pl-3">
              {toolSteps.map((step) => (
                <div key={step.id} className="flex items-start gap-2 text-xs leading-relaxed">
                  {step.status === "running" ? (
                    <span
                      aria-hidden="true"
                      className="mt-1.5 size-2 shrink-0 rounded-full bg-emerald-500 animate-pulse"
                    />
                  ) : step.status === "failed" ? (
                    <AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-destructive" />
                  ) : step.status === "proposed" ? (
                    <Clock className="mt-0.5 size-3.5 shrink-0 text-amber-500" />
                  ) : step.status === "skipped" ? (
                    <CircleDot className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />
                  ) : (
                    <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-emerald-500" />
                  )}
                  <div className="min-w-0">
                    <span className="font-medium text-foreground/90">
                      {formatToolChip(step.toolName)}
                    </span>
                    {step.summary && (
                      <p className="text-muted-foreground line-clamp-2">
                        {step.summary}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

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
                onSpeakReply={onSpeakReply}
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

export function CommandCenterThreadView({
  thread,
  isLoadingThread = false,
  quickPrompts,
  onNewSession,
  onSelectPrompt,
  onResumeOrchestration,
  onSpeakReply,
  onRetryMessage,
}: CommandCenterThreadProps) {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const bottomAnchorRef = useRef<HTMLDivElement>(null);
  const [showScrollBottom, setShowScrollBottom] = useState(false);

  const messageCount = thread?.messages.length ?? 0;
  const lastMessage =
    messageCount > 0 ? thread?.messages[messageCount - 1] : undefined;

  // Auto-scroll on new message or streamed chunk/status update
  useEffect(() => {
    bottomAnchorRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [
    thread?.id,
    messageCount,
    lastMessage?.content,
    lastMessage?.statusLabel,
  ]);

  // Monitor scroll position to show/hide circular down arrow button
  const handleScroll = () => {
    if (!scrollContainerRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = scrollContainerRef.current;
    const distanceToBottom = scrollHeight - scrollTop - clientHeight;
    setShowScrollBottom(distanceToBottom > 120);
  };

  const scrollToBottom = () => {
    bottomAnchorRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="relative flex flex-1 min-h-0 flex-col overflow-hidden bg-background">
      {/* 1. Header Bar: Compact, clean, no folder icon */}
      <div className="flex h-11 sm:h-12 items-center justify-between px-4 sm:px-5 border-b border-border/40 bg-background/80 backdrop-blur-xs shrink-0 select-none">
        <div className="flex items-center gap-2.5 min-w-0">
          {thread ? (
            <div className="flex items-center gap-2 min-w-0">
              <MessageSquare className="size-3.5 text-muted-foreground/60 shrink-0" />
              <span className="truncate text-xs sm:text-sm font-semibold text-foreground">
                {thread.title}
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Sparkles className="size-3.5 text-primary" />
              <span className="text-xs sm:text-sm font-semibold text-foreground">
                New conversation
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-1 sm:gap-1.5">
          {thread?.kind === "orchestrate" && (
            <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-xs font-medium text-amber-500">
              <Zap className="size-2.5 fill-amber-500/30" />
              <span>Full access</span>
            </span>
          )}

          <button
            type="button"
            className="flex size-7.5 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-colors cursor-pointer"
            title="Share session"
          >
            <Share2 className="size-3.5" />
          </button>

          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <button
                  type="button"
                  className="flex size-7.5 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-colors cursor-pointer"
                />
              }
            >
              <MoreHorizontal className="size-4" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-40 text-xs sm:text-sm">
              <DropdownMenuItem onClick={onNewSession} className="gap-2 text-xs sm:text-sm">
                <Sparkles className="size-3.5" />
                <span>New Session</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* 2. Messages Timeline Scroll Container */}
      <div
        ref={scrollContainerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto px-4 sm:px-6 md:px-8 py-5 sm:py-6 scrollbar-thin"
      >
        <div className="mx-auto max-w-3xl lg:max-w-4xl xl:max-w-5xl space-y-6 pb-28">
          {isLoadingThread ? (
            <div className="space-y-5 py-6">
              <div className="flex justify-end">
                <Skeleton className="h-10 w-56 rounded-2xl" />
              </div>
              <div className="space-y-2.5">
                <Skeleton className="h-4 w-3/4 rounded-md" />
                <Skeleton className="h-4 w-5/6 rounded-md" />
                <Skeleton className="h-4 w-2/3 rounded-md" />
              </div>
            </div>
          ) : !thread || thread.messages.length === 0 ? (
            /* Empty State / Hero prompt launcher */
            <div className="py-10 sm:py-16 flex flex-col items-center justify-center text-center animate-in fade-in-50 duration-200">
              <div className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary border border-primary/20 shadow-2xs mb-4">
                <Sparkles className="size-6" />
              </div>
              <h2 className="font-heading text-xl sm:text-2xl font-bold tracking-tight text-foreground">
                How can Eduvia assist your teaching today?
              </h2>
              <p className="mt-1.5 text-xs sm:text-sm text-muted-foreground max-w-lg">
                Orchestrate lesson board decks, balance assessment questions, or draft comprehensive parent progress digests.
              </p>

              {/* Prompt Suggestions Grid */}
              <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-3 w-full text-left">
                {quickPrompts.map((qp) => (
                  <button
                    key={qp.id}
                    type="button"
                    onClick={() => onSelectPrompt(qp, false)}
                    className="flex flex-col items-start p-3.5 sm:p-4 rounded-xl border border-border/60 hover:border-primary/40 hover:bg-muted/40 transition-colors group cursor-pointer shadow-2xs"
                  >
                    <span className="text-xs sm:text-sm font-semibold text-foreground group-hover:text-primary transition-colors">
                      {qp.title}
                    </span>
                    <span className="text-xs text-muted-foreground mt-1 line-clamp-2 leading-relaxed">
                      {qp.description}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            /* Render Thread Messages */
            <MessageGroup className="gap-5">
              {thread.messages.map((message) => (
                <MessageTurn
                  key={message.id}
                  message={message}
                  threadId={thread.id}
                  onResumeOrchestration={onResumeOrchestration}
                  onSpeakReply={onSpeakReply}
                  onRetryMessage={onRetryMessage}
                />
              ))}
            </MessageGroup>
          )}

          <div ref={bottomAnchorRef} />
        </div>
      </div>

      {/* 3. Floating Scroll To Bottom Button */}
      {showScrollBottom && (
        <button
          type="button"
          onClick={scrollToBottom}
          aria-label="Scroll to latest message"
          className="absolute bottom-20 left-1/2 -translate-x-1/2 flex size-7 items-center justify-center rounded-full border border-border/80 bg-background/95 hover:bg-muted text-muted-foreground hover:text-foreground shadow-md transition-all cursor-pointer backdrop-blur-xs z-10 animate-in fade-in-50 zoom-in-95"
        >
          <ArrowDown className="size-3" />
        </button>
      )}
    </div>
  );
}
