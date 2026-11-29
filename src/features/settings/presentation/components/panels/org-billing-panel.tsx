import { Building2, Loader2, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import { apiClient } from '@/shared/api';
import { sessionStore, useTeacherPlansDialog } from '@/shared/store';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';

interface OrgBillingAccountDto {
  id: string;
  orgId: string;
  planTier: string;
  status: string;
  billingModel: string;
  seatCount: number;
}

export function OrgBillingPanel() {
  const currentUser = sessionStore((s) => s.currentUser);
  const org = currentUser?.activeOrganization;
  const activePlan = currentUser?.activePlan;

  const [account, setAccount] = useState<OrgBillingAccountDto | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!org?.id) {
      setLoading(false);
      return;
    }
    setLoading(true);
    void apiClient
      .get<OrgBillingAccountDto>(`/orgs/${org.id}/billing`)
      .then((r) => setAccount(r.data))
      .catch(() => setAccount(null))
      .finally(() => setLoading(false));
  }, [org?.id]);

  if (loading) {
    return (
      <div className="flex items-center gap-2 py-12 text-xs text-muted-foreground">
        <Loader2 className="size-4 animate-spin text-primary" />
        <span>Loading organization billing…</span>
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-3xl">
      <div className="border-b border-border/50 pb-5">
        <h2 className="font-heading text-xl font-bold tracking-tight text-foreground">
          Organization Plan & Billing
        </h2>
        <p className="mt-1 text-xs sm:text-sm text-muted-foreground">
          Manage your organization’s active subscription tier and seat allocation.
        </p>
      </div>

      <div className="space-y-4 pb-6 border-b border-border/40">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Building2 className="size-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-foreground">
                  {org?.name ?? 'Organization'}
                </span>
                <Badge variant="outline" className="text-[10px] capitalize">
                  {activePlan?.status ?? account?.status ?? 'active'}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground capitalize">
                Current plan: {activePlan?.name ?? account?.planTier ?? 'Free'}
              </p>
            </div>
          </div>

          <Button
            type="button"
            size="sm"
            className="h-8 text-xs gap-1.5"
            onClick={() => useTeacherPlansDialog.getState().open()}
          >
            <Sparkles className="size-3.5" />
            <span>Compare & Upgrade Plans</span>
          </Button>
        </div>

        <div className="divide-y divide-border/30 text-xs">
          <div className="flex items-center justify-between py-3">
            <span className="text-muted-foreground">Active Organization Seats</span>
            <span className="font-semibold text-foreground">
              {account?.seatCount ?? org?.memberCount ?? 1}
            </span>
          </div>
          <div className="flex items-center justify-between py-3">
            <span className="text-muted-foreground">AI Orchestration & Ask AI Drawer</span>
            <span className="font-semibold text-foreground">
              {activePlan?.canUseOrchestration ? 'Included' : 'Requires Paid Plan'}
            </span>
          </div>
          <div className="flex items-center justify-between py-3">
            <span className="text-muted-foreground">Maximum AI Model Tier</span>
            <span className="font-semibold text-foreground capitalize">
              {activePlan?.maxAiModelTier ?? 'low'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
