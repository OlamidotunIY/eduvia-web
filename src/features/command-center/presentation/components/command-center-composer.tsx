import { useState, useRef, useEffect, type KeyboardEvent } from "react";
import {
  ArrowUp,
  AtSign,
  Check,
  Mic,
  Plus,
  Sparkles,
  Square,
  X,
  Zap,
} from "lucide-react";
import { cn } from "cn";
import { TokenUsagePopover, VoiceVisualizer } from "@/features/ai";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/shared/ui/tooltip";
import { AVAILABLE_CONTEXTS } from "../../model/command-center.mock";
import type {
  CommandMode,
  ContextAttachment,
} from "../../model/command-center.types";

interface CommandCenterComposerProps {
  draft: string;
  mode: CommandMode;
  selectedContexts: ContextAttachment[];
  isVoiceActive: boolean;
  audioLevels?: readonly [number, number, number, number];
  isGenerating?: boolean;
  onDraftChange: (value: string) => void;
  onModeChange: (mode: CommandMode) => void;
  onToggleContext: (ctx: ContextAttachment) => void;
  onSend: () => void;
  onStop?: () => void;
  onTriggerVoiceSimulation: () => void;
}

export function CommandCenterComposer({
  draft,
  mode,
  selectedContexts,
  isVoiceActive,
  audioLevels,
  isGenerating = false,
  onDraftChange,
  onModeChange,
  onToggleContext,
  onSend,
  onStop,
  onTriggerVoiceSimulation,
}: CommandCenterComposerProps) {
  const [showContextPicker, setShowContextPicker] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-resize textarea height based on content up to max height (224px), then scroll
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      const nextHeight = Math.min(textareaRef.current.scrollHeight, 224);
      textareaRef.current.style.height = `${nextHeight}px`;
      if (isVoiceActive) {
        textareaRef.current.scrollTop = textareaRef.current.scrollHeight;
      }
    }
  }, [draft, isVoiceActive]);

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (!isGenerating && draft.trim()) {
        onSend();
      }
    }
  };

  const hasDraft = draft.trim().length > 0;

  return (
    <TooltipProvider delay={250}>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-background via-background/85 to-transparent px-4 sm:px-6 md:px-8 pt-6 pb-3">
        <div className="pointer-events-auto mx-auto max-w-3xl lg:max-w-4xl xl:max-w-5xl">
          <div className="relative rounded-2xl border border-border/70 bg-card/75 dark:bg-[#18181b]/95 shadow-sm backdrop-blur-md transition-all focus-within:border-primary/50 focus-within:ring-1 focus-within:ring-primary/20 overflow-hidden">
            {/* Optional Context Picker Popover Banner */}
            {showContextPicker && (
              <div
                role="region"
                aria-label="Scope AI to Eduvia context"
                className="border-b border-border/40 bg-muted/30 p-2 flex flex-wrap items-center gap-1.5 animate-in fade-in-50 duration-150"
              >
                <span className="mr-1 text-xs font-semibold text-muted-foreground">
                  Attach Context:
                </span>
                {AVAILABLE_CONTEXTS.map((ctx) => {
                  const selected = selectedContexts.some((c) => c.id === ctx.id);
                  return (
                    <button
                      key={ctx.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => onToggleContext(ctx)}
                      className={cn(
                        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors cursor-pointer",
                        selected
                          ? "border-primary/50 bg-primary/15 text-primary"
                          : "border-border/50 bg-background/60 text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {selected && <Check className="size-3" />}
                      <span>{ctx.label}</span>
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => setShowContextPicker(false)}
                  aria-label="Close context picker"
                  className="ml-auto flex size-6 items-center justify-center rounded-md text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  <X className="size-3.5" />
                </button>
              </div>
            )}

            {/* Selected Context Chips */}
            {selectedContexts.length > 0 && !showContextPicker && (
              <div className="flex flex-wrap items-center gap-1.5 px-3 pt-2">
                {selectedContexts.map((ctx) => (
                  <span
                    key={ctx.id}
                    className="inline-flex items-center gap-1 rounded-full border border-primary/40 bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary"
                  >
                    <AtSign className="size-2.5" />
                    <span>{ctx.label}</span>
                    <button
                      type="button"
                      onClick={() => onToggleContext(ctx)}
                      className="hover:text-foreground ml-0.5 cursor-pointer"
                    >
                      <X className="size-2.5" />
                    </button>
                  </span>
                ))}
              </div>
            )}

            {/* Compact Single-Line Bar: [Left Icons] [Input] [Right Icons] */}
            <div className="flex items-end gap-1.5 px-2 py-1.5">
              {/* Left Section: Attach Context (+) & Mode Toggle */}
              <div className="flex items-center gap-1 shrink-0">
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <button
                        type="button"
                        onClick={() => setShowContextPicker((prev) => !prev)}
                        aria-label="Attach classroom or curriculum context"
                        className={cn(
                          "flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors cursor-pointer",
                          (showContextPicker || selectedContexts.length > 0) &&
                            "text-primary bg-primary/10",
                        )}
                      />
                    }
                  >
                    <Plus className="size-4" />
                  </TooltipTrigger>
                  <TooltipContent side="top" className="text-xs">
                    Attach classroom or curriculum context
                  </TooltipContent>
                </Tooltip>

                <Tooltip>
                  <TooltipTrigger
                    render={
                      <button
                        type="button"
                        onClick={() =>
                          onModeChange(
                            mode === "orchestrate" ? "discuss" : "orchestrate",
                          )
                        }
                        aria-label={
                          mode === "orchestrate"
                            ? "Full access mode (click for Discuss)"
                            : "Discuss mode (click for Full access)"
                        }
                        className={cn(
                          "flex size-8 items-center justify-center rounded-lg transition-colors cursor-pointer",
                          mode === "orchestrate"
                            ? "bg-amber-500/15 text-amber-500 hover:bg-amber-500/20"
                            : "text-muted-foreground hover:text-foreground hover:bg-muted/50",
                        )}
                      />
                    }
                  >
                    {mode === "orchestrate" ? (
                      <Zap className="size-4 fill-amber-500/30" />
                    ) : (
                      <Sparkles className="size-4" />
                    )}
                  </TooltipTrigger>
                  <TooltipContent side="top" className="max-w-60 text-xs">
                    {mode === "orchestrate"
                      ? "Full access mode: AI can run multi-step Eduvia actions. Click to switch to Discuss."
                      : "Discuss mode: ask questions and draft plans. Click to switch to Full access."}
                  </TooltipContent>
                </Tooltip>
              </div>

              {/* Center Input */}
              <div className="flex-1 min-w-0 flex items-center">
                <textarea
                  ref={textareaRef}
                  rows={1}
                  value={draft}
                  onChange={(e) => onDraftChange(e.target.value)}
                  onKeyDown={handleKeyDown}
                  aria-label="Prompt or instruction for Eduvia AI"
                  placeholder={
                    mode === "orchestrate"
                      ? "Instruct Eduvia AI to orchestrate actions..."
                      : "Work with Eduvia AI..."
                  }
                  className="w-full resize-none overflow-y-auto bg-transparent py-1.5 px-1.5 text-sm text-foreground placeholder:text-muted-foreground/60 placeholder:text-sm focus:outline-none min-h-8 max-h-56 leading-5 scrollbar-thin"
                />
              </div>

              {/* Right Section: Token Usage + Voice + Send/Stop */}
              <div className="flex items-center gap-1 shrink-0">
                <TokenUsagePopover />

                <Tooltip>
                  <TooltipTrigger
                    render={
                      <button
                        type="button"
                        onClick={onTriggerVoiceSimulation}
                        aria-pressed={isVoiceActive}
                        aria-label={
                          isVoiceActive
                            ? "Stop voice dictation"
                            : "Start voice dictation"
                        }
                        className={cn(
                          "flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors cursor-pointer",
                          isVoiceActive && "text-emerald-500 bg-emerald-500/10",
                        )}
                      />
                    }
                  >
                    {isVoiceActive ? (
                      <VoiceVisualizer levels={audioLevels} />
                    ) : (
                      <Mic className="size-4" />
                    )}
                  </TooltipTrigger>
                  <TooltipContent side="top" className="text-xs">
                    {isVoiceActive
                      ? "Stop voice dictation"
                      : "Voice dictation"}
                  </TooltipContent>
                </Tooltip>

                {isGenerating ? (
                  <Tooltip>
                    <TooltipTrigger
                      render={
                        <button
                          type="button"
                          onClick={onStop}
                          aria-label="Stop response"
                          className="flex size-8 shrink-0 items-center justify-center rounded-full bg-foreground text-background hover:bg-foreground/90 transition-all shadow-2xs cursor-pointer active:scale-95"
                        />
                      }
                    >
                      <Square className="size-3.5 fill-current" />
                    </TooltipTrigger>
                    <TooltipContent side="top" className="text-xs">
                      Stop response
                    </TooltipContent>
                  </Tooltip>
                ) : (
                  <button
                    type="button"
                    onClick={onSend}
                    disabled={!hasDraft}
                    aria-label="Send message"
                    className={cn(
                      "flex size-8 shrink-0 items-center justify-center rounded-full transition-all shadow-2xs",
                      hasDraft
                        ? "bg-blue-600 hover:bg-blue-500 text-white cursor-pointer active:scale-95"
                        : "bg-muted text-muted-foreground/40 cursor-not-allowed opacity-60",
                    )}
                  >
                    <ArrowUp className="size-4 stroke-[2.5]" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </TooltipProvider>
  );
}
