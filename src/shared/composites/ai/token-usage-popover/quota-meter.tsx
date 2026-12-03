import { Loader2 } from "lucide-react";
import type { OrgAiQuotaSummary } from "@/shared/store";

interface QuotaMeterProps {
  quota?: OrgAiQuotaSummary;
  isError: boolean;
  onRetry: () => void;
}

export function QuotaMeter({ quota, isError, onRetry }: QuotaMeterProps) {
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

  const limit = quota.monthlyLimit;
  const used = quota.monthlyUsed;
  const remaining = quota.tokensRemaining;
  const purchased = quota.purchasedBalance ?? 0;
  const pct =
    limit !== undefined && used !== undefined && limit > 0
      ? Math.min(100, Math.round((used / limit) * 100))
      : null;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="text-muted-foreground">Remaining</span>
        <span className="font-mono font-semibold text-foreground">
          {remaining !== undefined ? remaining.toLocaleString() : "—"}
        </span>
      </div>
      {pct !== null && (
        <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-primary transition-all"
            style={{ width: `${Math.max(4, 100 - pct)}%` }}
          />
        </div>
      )}
      <div className="flex items-center justify-between text-[11px] text-muted-foreground">
        <span>{used !== undefined ? `${used.toLocaleString()} used` : "—"}</span>
        <span>
          {limit !== undefined ? `${limit.toLocaleString()} / mo` : "—"}
        </span>
      </div>
      {purchased > 0 && (
        <p className="text-[11px] text-primary font-medium">
          +{purchased.toLocaleString()} purchased bonus tokens
        </p>
      )}
    </div>
  );
}
