import type { ComposerContextUsage } from "../../../application";
import { Button } from "@/shared/ui/button";
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@/shared/ui/hover-card";
import { Progress } from "@/shared/ui/progress";

interface ComposerContextMeterProps {
  usage: ComposerContextUsage | null;
}

function formatTokenCount(count: number): string {
  if (count >= 1000) {
    const k = count / 1000;
    return `${Number.isInteger(k) ? k : k.toFixed(1)}k`;
  }
  return count.toLocaleString();
}

/** Context window progress indicator with token breakdown hover card. */
export function ComposerContextMeter({ usage }: ComposerContextMeterProps) {
  if (!usage || usage.limit <= 0) return null;

  const safeLimit = usage.limit;
  const rawPercent = Math.min(100, (usage.used / safeLimit) * 100);
  const percentLabel =
    rawPercent > 0 && rawPercent < 10
      ? `${rawPercent.toFixed(1)}%`
      : `${Math.round(rawPercent)}%`;
  const progressValue = Math.min(100, Math.round(rawPercent));

  return (
    <HoverCard>
      <HoverCardTrigger
        delay={150}
        closeDelay={100}
        render={
          <Button
            type="button"
            variant="ghost"
            size="xs"
            className="h-7 gap-1.5 px-2 text-xs text-muted-foreground hover:text-foreground tabular-nums"
            aria-label={`${percentLabel} context window used`}
          />
        }
      >
        <span className="inline-block size-2 rounded-full bg-primary/70" />
        <span>{percentLabel}</span>
      </HoverCardTrigger>
      <HoverCardContent
        side="top"
        align="end"
        className="w-60 space-y-3 p-3.5 text-xs"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="font-medium text-foreground">
            {percentLabel} context
          </span>
          <span className="text-muted-foreground tabular-nums">
            {formatTokenCount(usage.used)} / {formatTokenCount(safeLimit)}
          </span>
        </div>

        <Progress value={progressValue} />

        <div className="space-y-1.5 border-t border-border/50 pt-2 text-muted-foreground">
          <div className="flex items-center justify-between">
            <span>Input</span>
            <span className="font-mono text-foreground tabular-nums">
              {usage.input.toLocaleString()}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span>Output</span>
            <span className="font-mono text-foreground tabular-nums">
              {usage.output.toLocaleString()}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span>Reasoning</span>
            <span className="font-mono text-foreground tabular-nums">
              {usage.reasoning.toLocaleString()}
            </span>
          </div>
        </div>
      </HoverCardContent>
    </HoverCard>
  );
}
