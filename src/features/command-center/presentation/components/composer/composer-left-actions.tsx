import { Plus, Sparkles, Zap } from "lucide-react";
import { cn } from "cn";
import type { CommandMode } from "@/shared/domain";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/ui/tooltip";

interface ComposerLeftActionsProps {
  mode: CommandMode;
  showContextPicker: boolean;
  selectedContextCount: number;
  onToggleContextPicker: () => void;
  onModeChange: (mode: CommandMode) => void;
}

export function ComposerLeftActions({
  mode,
  showContextPicker,
  selectedContextCount,
  onToggleContextPicker,
  onModeChange,
}: ComposerLeftActionsProps) {
  return (
    <div className="flex items-center gap-1 shrink-0">
      <Tooltip>
        <TooltipTrigger
          render={
            <button
              type="button"
              onClick={onToggleContextPicker}
              aria-label="Attach classroom or curriculum context"
              className={cn(
                "flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors cursor-pointer",
                (showContextPicker || selectedContextCount > 0) &&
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
  );
}
