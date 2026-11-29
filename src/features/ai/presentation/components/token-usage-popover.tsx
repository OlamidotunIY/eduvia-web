import { Cpu, Loader2, Sparkles, Zap } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { apiClient } from '@/shared/api';
import {
  aiDrawerStore,
  aiQuotaStore,
  sessionStore,
  useTeacherPlansDialog,
  type OrgAiQuotaSummary,
} from '@/shared/store';
import { useSettingsDialog } from '@/features/settings';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/ui/popover';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/shared/ui/tooltip';

interface OrgAiQuotaResponse extends OrgAiQuotaSummary {
  entitlements?: {
    maxAiModelTier?: string;
  };
}

export function TokenUsagePopover() {
  const currentUser = sessionStore((s) => s.currentUser);
  const orgId = currentUser?.activeOrganization?.id;
  const activePlan = currentUser?.activePlan;

  const [open, setOpen] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const quota = aiQuotaStore((s) => (orgId ? s.quotasByOrg[orgId] : undefined));
  const setQuota = aiQuotaStore((s) => s.setQuota);

  const loadQuota = useCallback(async () => {
    if (!orgId) return;
    const response = await apiClient.get<OrgAiQuotaResponse>(
      `/orgs/${orgId}/billing/ai-quota`,
    );
    setLoadError(false);
    setQuota({
      ...response.data,
      orgId,
      maxAiModelTier:
        response.data.maxAiModelTier ??
        response.data.entitlements?.maxAiModelTier,
    });
  }, [orgId, setQuota]);

  useEffect(() => {
    if (!orgId) return;
    let cancelled = false;
    apiClient
      .get<OrgAiQuotaResponse>(`/orgs/${orgId}/billing/ai-quota`)
      .then((response) => {
        if (cancelled) return;
        setLoadError(false);
        setQuota({
          ...response.data,
          orgId,
          maxAiModelTier:
            response.data.maxAiModelTier ??
            response.data.entitlements?.maxAiModelTier,
        });
      })
      .catch(() => {
        if (!cancelled) {
          setLoadError(true);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [orgId, open, setQuota]);

  const handleRetry = () => {
    setLoadError(false);
    void loadQuota().catch(() => setLoadError(true));
  };

  if (!orgId) return null;

  const planLabel = activePlan?.name ?? quota?.planTier;
  const tierLabel = activePlan?.maxAiModelTier ?? quota?.maxAiModelTier;
  const statusLabel = activePlan?.status;
  const limit = quota?.monthlyLimit;
  const used = quota?.monthlyUsed;
  const remaining = quota?.tokensRemaining;
  const purchased = quota?.purchasedBalance ?? 0;
  const pct =
    limit !== undefined && used !== undefined && limit > 0
      ? Math.min(100, Math.round((used / limit) * 100))
      : null;

  return (
    <Popover open={open} onOpenChange={setOpen}>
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
        <TooltipContent side="top" className="max-w-60 text-xs">
          {quota && remaining !== undefined
            ? `Token usage (${remaining.toLocaleString()} tokens remaining)`
            : 'View AI token usage & monthly quota'}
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
                  .join(' · ')}
              </p>
            )}
          </div>
          {statusLabel && (
            <Badge variant="outline" className="text-[10px] capitalize">
              {statusLabel}
            </Badge>
          )}
        </div>

        {!quota ? (
          <div className="rounded-lg border border-dashed border-border/70 p-3 text-xs text-muted-foreground">
            {loadError ? (
              <div className="flex items-center justify-between gap-2">
                <span>Unable to load quota.</span>
                <button
                  type="button"
                  onClick={handleRetry}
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
        ) : (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Remaining</span>
              <span className="font-mono font-semibold text-foreground">
                {remaining !== undefined ? remaining.toLocaleString() : '—'}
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
              <span>
                {used !== undefined ? `${used.toLocaleString()} used` : '—'}
              </span>
              <span>
                {limit !== undefined ? `${limit.toLocaleString()} / mo` : '—'}
              </span>
            </div>
            {purchased > 0 && (
              <p className="text-[11px] text-primary font-medium">
                +{purchased.toLocaleString()} purchased bonus tokens
              </p>
            )}
          </div>
        )}

        <div className="grid grid-cols-2 gap-2 pt-1">
          <Button
            type="button"
            size="xs"
            variant="outline"
            className="gap-1"
            onClick={() => {
              setOpen(false);
              aiDrawerStore.getState().close();
              useSettingsDialog.getState().openSettings('ai-tokens');
            }}
          >
            <Zap className="size-3" /> Buy Tokens
          </Button>
          <Button
            type="button"
            size="xs"
            className="gap-1"
            onClick={() => {
              setOpen(false);
              aiDrawerStore.getState().close();
              useTeacherPlansDialog.getState().open();
            }}
          >
            <Sparkles className="size-3" /> Upgrade
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
