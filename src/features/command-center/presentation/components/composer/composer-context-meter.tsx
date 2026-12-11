import { cn } from "cn";
import { aiQuotaStore, sessionStore } from "@/shared/store";
import { Button } from "@/shared/ui/button";
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@/shared/ui/hover-card";
import { Progress } from "@/shared/ui/progress";
import { useOrgAiQuotaQuery } from "../../../application";

interface ComposerContextMeterProps {
  orgId?: string;
}

export function formatAiTokenCount(count: number): string {
  const safe = Math.max(0, count);
  if (safe >= 1_000_000) {
    const millions = safe / 1_000_000;
    const formatted = Number.isInteger(millions)
      ? String(millions)
      : parseFloat(millions.toFixed(2)).toString();
    return `${formatted}M`;
  }
  if (safe >= 1_000) {
    const thousands = safe / 1_000;
    const formatted = Number.isInteger(thousands)
      ? String(thousands)
      : parseFloat(thousands.toFixed(1)).toString();
    return `${formatted}K`;
  }
  return safe.toLocaleString();
}

/** AI token usage remaining indicator with hover breakdown card. */
export function ComposerContextMeter({ orgId }: ComposerContextMeterProps) {
  const currentUser = sessionStore((s) => s.currentUser);
  const resolvedOrgId = orgId ?? currentUser?.activeOrganization?.id;
  const quota = aiQuotaStore((s) =>
    resolvedOrgId ? s.quotasByOrg[resolvedOrgId] : undefined,
  );
  useOrgAiQuotaQuery(resolvedOrgId);

  if (!resolvedOrgId || !quota) return null;

  const totalBudget = Math.max(0, quota.monthlyLimit + quota.purchasedBalance);
  if (totalBudget <= 0) return null;

  const remaining = Math.max(0, quota.tokensRemaining);
  const rawRemainingPercent = Math.min(
    100,
    Math.max(0, (remaining / totalBudget) * 100),
  );
  const percentLabel =
    rawRemainingPercent > 0 && rawRemainingPercent < 10
      ? `${rawRemainingPercent.toFixed(1)}%`
      : `${Math.round(rawRemainingPercent)}%`;
  const progressValue = Math.min(100, Math.round(rawRemainingPercent));

  const dotClass =
    rawRemainingPercent <= 10
      ? "bg-destructive"
      : rawRemainingPercent <= 30
        ? "bg-amber-500"
        : "bg-emerald-500";

  const planLabel = quota.planTier ?? currentUser?.activePlan?.name;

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
            aria-label={`${percentLabel} AI tokens remaining`}
          />
        }
      >
        <span className={cn("inline-block size-2 rounded-full", dotClass)} />
        <span>{percentLabel}</span>
      </HoverCardTrigger>
      <HoverCardContent
        side="top"
        align="end"
        className="w-64 space-y-3 p-3.5 text-xs"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="font-medium text-foreground">
            {percentLabel} remaining
          </span>
          <span className="text-muted-foreground tabular-nums">
            {formatAiTokenCount(remaining)} / {formatAiTokenCount(totalBudget)}
          </span>
        </div>

        <Progress value={progressValue} />

        <div className="space-y-1.5 border-t border-border/50 pt-2 text-muted-foreground">
          <div className="flex items-center justify-between">
            <span>Monthly Used</span>
            <span className="font-mono text-foreground tabular-nums">
              {formatAiTokenCount(quota.monthlyUsed)} /{" "}
              {formatAiTokenCount(quota.monthlyLimit)}
            </span>
          </div>
          {quota.purchasedBalance > 0 && (
            <div className="flex items-center justify-between">
              <span>Top-Up Balance</span>
              <span className="font-mono text-foreground tabular-nums">
                {formatAiTokenCount(quota.purchasedBalance)}
              </span>
            </div>
          )}
          {planLabel && (
            <div className="flex items-center justify-between">
              <span>Plan</span>
              <span className="font-medium capitalize text-foreground">
                {planLabel}
              </span>
            </div>
          )}
        </div>
      </HoverCardContent>
    </HoverCard>
  );
}
