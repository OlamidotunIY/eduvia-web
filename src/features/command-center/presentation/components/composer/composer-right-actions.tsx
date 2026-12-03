import { ArrowUp, Mic, Square } from "lucide-react";
import { cn } from "cn";
import { TokenUsagePopover, VoiceVisualizer } from "@/shared/composites/ai";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/ui/tooltip";

interface ComposerRightActionsProps {
  hasDraft: boolean;
  isVoiceActive: boolean;
  audioLevels?: readonly [number, number, number, number];
  isGenerating: boolean;
  onStop?: () => void;
  onToggleVoice: () => void;
}

export function ComposerRightActions({
  hasDraft,
  isVoiceActive,
  audioLevels,
  isGenerating,
  onStop,
  onToggleVoice,
}: ComposerRightActionsProps) {
  return (
    <div className="flex items-center gap-1 shrink-0">
      <TokenUsagePopover />

      <Tooltip>
        <TooltipTrigger
          render={
            <button
              type="button"
              onClick={onToggleVoice}
              aria-pressed={isVoiceActive}
              aria-label={
                isVoiceActive ? "Stop voice dictation" : "Start voice dictation"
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
          {isVoiceActive ? "Stop voice dictation" : "Voice dictation"}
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
          type="submit"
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
  );
}
