import { Cpu, Sparkles, Zap } from "lucide-react";
import { useState } from "react";
import { useOrgAiQuotaQuery } from "@/features/command-center/application";
import { useSettingsDialog } from "@/features/settings";
import {
  aiDrawerStore,
  aiQuotaStore,
  sessionStore,
  useTeacherPlansDialog,
} from "@/shared/store";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/ui/tooltip";
import { QuotaMeter } from "./quota-meter";

export interface TokenUsagePopoverProps {
  tooltipSide?: "top" | "bottom";
}

export function TokenUsagePopover({
  tooltipSide = "top",
}: TokenUsagePopoverProps = {}) {
  const currentUser = sessionStore((s) => s.currentUser);
  const orgId = currentUser?.activeOrganization?.id;
  const activePlan = currentUser?.activePlan;

  const [open, setOpen] = useState(false);
  const quota = aiQuotaStore((s) => (orgId ? s.quotasByOrg[orgId] : undefined));
  const { isError, refetch } = useOrgAiQuotaQuery(orgId);

  if (!orgId) return null;

  const planLabel = quota?.planTier ?? activePlan?.name;
  const tierLabel = quota?.maxAiModelTier ?? activePlan?.maxAiModelTier;
  const statusLabel = activePlan?.status;
  const remaining = quota?.tokensRemaining;
  const totalBudget =
    quota !== undefined
      ? Math.max(0, quota.monthlyLimit + quota.purchasedBalance)
      : 0;
  const isQuotaLow =
    quota !== undefined &&
    (quota.tokensRemaining <= 0 ||
      (totalBudget > 0 && quota.tokensRemaining / totalBudget <= 0.2));

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (nextOpen && orgId) {
      void refetch();
    }
  };

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <Tooltip>
        <TooltipTrigger
          render={
            <PopoverTrigger
              render={
                <button
                  type="button"
                  aria-label="AI token usage and quota"
                  className="flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors cursor-pointer"
                />
              }
            >
              <Cpu className="size-4 text-primary" />
            </PopoverTrigger>
          }
        />
        <TooltipContent side={tooltipSide} className="max-w-60 text-xs">
          {quota && remaining !== undefined
            ? `Token usage (${remaining.toLocaleString()} tokens remaining)`
            : "View AI token usage & monthly quota"}
        </TooltipContent>
      </Tooltip>

      <PopoverContent align="end" className="w-72 p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-xs font-semibold text-foreground">
              AI Token Usage
            </p>
            {(planLabel || tierLabel) && (
              <p className="text-[11px] text-muted-foreground capitalize">
                {[
                  planLabel ? `${planLabel} plan` : null,
                  tierLabel ? `${tierLabel} tier` : null,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            )}
          </div>
          {statusLabel && (
            <Badge variant="outline" className="text-[10px] capitalize">
              {statusLabel}
            </Badge>
          )}
        </div>

        <QuotaMeter
          quota={quota}
          isError={isError}
          onRetry={() => void refetch()}
        />

        {isQuotaLow ? (
          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <Button
              type="button"
              variant="outline"
              className="h-9 gap-1.5 text-xs font-medium"
              onClick={() => {
                setOpen(false);
                aiDrawerStore.getState().close();
                useSettingsDialog.getState().openSettings("ai-tokens");
              }}
            >
              <Zap className="size-3.5" /> Buy Tokens
            </Button>
            <Button
              type="button"
              className="h-9 gap-1.5 text-xs font-medium"
              onClick={() => {
                setOpen(false);
                aiDrawerStore.getState().close();
                useTeacherPlansDialog.getState().open();
              }}
            >
              <Sparkles className="size-3.5" /> Upgrade
            </Button>
          </div>
        ) : null}
      </PopoverContent>
    </Popover>
  );
}
