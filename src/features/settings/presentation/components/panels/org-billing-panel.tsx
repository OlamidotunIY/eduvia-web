import { Building2, Loader2, Sparkles } from 'lucide-react';
import {
  OrgConnectPayoutsSection,
  useOrgBillingQuery,
} from '@/features/billing';
import { sessionStore, useTeacherPlansDialog } from '@/shared/store';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';

export function OrgBillingPanel() {
  const currentUser = sessionStore((s) => s.currentUser);
  const org = currentUser?.activeOrganization;
  const activePlan = currentUser?.activePlan;

  const billingQuery = useOrgBillingQuery(org?.id);
  const account = billingQuery.data;

  if (billingQuery.isLoading) {
    return (
      <div className="flex items-center gap-2 py-12 text-xs text-muted-foreground">
        <Loader2 className="size-4 animate-spin text-primary" />
        <span>Loading organization billing…</span>
      </div>
    );
  }

  return (
    <div className="space-y-8 w-full">
      <div className="border-b border-border/50 pb-5">
        <h2 className="font-heading text-xl font-bold tracking-tight text-foreground">
          Organization Plan &amp; Billing
        </h2>
        <p className="mt-1 text-xs sm:text-sm text-muted-foreground">
          Manage your organization’s Eduvia subscription tier, split fee rates,
          and Stripe Connect tuition payouts.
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
            <span>Compare &amp; Upgrade Plans</span>
          </Button>
        </div>

        <div className="divide-y divide-border/30 text-xs">
          <div className="flex items-center justify-between py-2.5">
            <span className="text-muted-foreground">Billing model</span>
            <span className="font-medium capitalize text-foreground">
              {account?.billingModel ?? 'marketplace'}
            </span>
          </div>
          <div className="flex items-center justify-between py-2.5">
            <span className="text-muted-foreground">Active seats</span>
            <span className="font-medium text-foreground">
              {account?.seatCount ?? 0}
            </span>
          </div>
          <div className="flex items-center justify-between py-2.5">
            <span className="text-muted-foreground">Marketplace split fee</span>
            <span className="font-medium text-foreground">
              {account?.marketplaceFeePercent ?? 30}%
            </span>
          </div>
          <div className="flex items-center justify-between py-2.5">
            <span className="text-muted-foreground">Direct invite split fee</span>
            <span className="font-medium text-foreground">
              {account?.directInviteFeePercent ?? 10}%
            </span>
          </div>
        </div>
      </div>

      {org?.id ? <OrgConnectPayoutsSection organizationId={org.id} /> : null}
    </div>
  );
}
