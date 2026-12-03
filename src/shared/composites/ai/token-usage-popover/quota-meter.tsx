import { Loader2 } from "lucide-react";
import type { AiTurnUsage } from "@/shared/domain";
import type { OrgAiQuotaSummary } from "@/shared/store";
import { Progress } from "@/shared/ui/progress";

interface QuotaMeterProps {
  quota?: OrgAiQuotaSummary;
  lastTurnUsage?: AiTurnUsage;
  isError: boolean;
  onRetry: () => void;
}

function formatTokens(value: number): string {
  if (value < 1000) return String(value);
  return `${(value / 1000).toFixed(1).replace(/\.0$/, "")}k`;
}

export function QuotaMeter({
  quota,
  lastTurnUsage,
  isError,
  onRetry,
}: QuotaMeterProps) {
  if (!quota) {
    return (
      <div className="rounded-lg border border-dashed border-border/70 p-3 text-xs text-muted-foreground">
        {isError ? (
          <div className="flex items-center justify-between gap-2">
            <span>Unable to load quota.</span>
            <button
              type="button"
              onClick={onRetry}
              className="font-medium text-primary hover:underline cursor-pointer"
            >
              Retry
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <Loader2 className="size-3.5 animate-spin text-primary" />
            <span>Loading token quota...</span>
          </div>
        )}
      </div>
    );
  }

  const limit = quota.monthlyLimit ?? 0;
  const used = quota.monthlyUsed ?? 0;
  const remaining = quota.tokensRemaining;
  const purchased = quota.purchasedBalance ?? 0;
  const usedPercent =
    limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 0;

  const breakdownRows = [
    lastTurnUsage?.inputTokens !== undefined
      ? { label: "Input", value: lastTurnUsage.inputTokens }
      : null,
    lastTurnUsage?.outputTokens !== undefined
      ? { label: "Output", value: lastTurnUsage.outputTokens }
      : null,
    lastTurnUsage?.reasoningTokens !== undefined
      ? { label: "Reasoning", value: lastTurnUsage.reasoningTokens }
      : null,
  ].filter((r): r is { label: string; value: number } => r !== null);

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-center justify-between gap-3 text-xs">
        <span className="font-medium text-foreground">Monthly quota</span>
        <span className="font-mono text-muted-foreground">
          {formatTokens(used)} / {formatTokens(limit)}
        </span>
      </div>

      <Progress value={usedPercent} aria-label="AI monthly token usage" />

      <div className="flex items-center justify-between text-[11px] text-muted-foreground">
        <span>
          {remaining !== undefined
            ? `${formatTokens(remaining)} remaining`
            : "—"}
        </span>
        <span>{usedPercent}% used</span>
      </div>

      {purchased > 0 && (
        <p className="text-[11px] text-primary font-medium">
          +{formatTokens(purchased)} purchased bonus tokens
        </p>
      )}

      {breakdownRows.length > 0 && (
        <div className="flex flex-col gap-1 border-t border-border/50 pt-2 text-xs">
          {breakdownRows.map((row) => (
            <div key={row.label} className="flex justify-between gap-3">
              <span className="text-muted-foreground">{row.label}</span>
              <span className="font-mono">{formatTokens(row.value)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
