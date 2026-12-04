import { CheckCircle2, ExternalLink } from 'lucide-react';
import {
  isStripePublishableKeyConfigured,
  useConnectStatusQuery,
} from '@/features/billing';
import { useSettingsDialog } from '@/features/settings';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';

interface PayoutAccountStatusCardProps {
  organizationId: string;
  canManage: boolean;
  isVerifying: boolean;
  onStartVerification: () => void;
}

export function PayoutAccountStatusCard({
  organizationId,
  canManage,
  isVerifying,
  onStartVerification,
}: PayoutAccountStatusCardProps) {
  const connectQuery = useConnectStatusQuery(organizationId);
  const status = connectQuery.data;
  const isVerified = Boolean(status?.chargesEnabled && status?.payoutsEnabled);
  const hasFrontendKey = isStripePublishableKeyConfigured();
  const isConfigured = Boolean(status?.stripeConfigured && hasFrontendKey);

  return (
    <div className="rounded-2xl bg-secondary/55 dark:bg-secondary/35 p-5 space-y-4">
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Payout Account <span className="text-destructive">*</span>
        </span>
        {isVerified ? (
          <Badge className="gap-1 bg-emerald-600/15 text-emerald-700 dark:text-emerald-300 border-0 text-[11px]">
            <CheckCircle2 className="size-3" />
            Verified
          </Badge>
        ) : status?.detailsSubmitted ? (
          <Badge
            variant="secondary"
            className="bg-amber-500/15 text-amber-700 dark:text-amber-300 text-[11px]"
          >
            Pending Review
          </Badge>
        ) : (
          <Badge variant="secondary" className="text-[11px]">
            Not Connected
          </Badge>
        )}
      </div>

      {isVerified ? (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl bg-background/60 p-3">
              <div className="text-muted-foreground">Tuition Charges</div>
              <div className="mt-1 font-semibold text-emerald-600 dark:text-emerald-400">
                Enabled
              </div>
            </div>
            <div className="rounded-xl bg-background/60 p-3">
              <div className="text-muted-foreground">Automated Payouts</div>
              <div className="mt-1 font-semibold text-emerald-600 dark:text-emerald-400">
                Enabled
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="gap-1.5 text-xs"
              onClick={() =>
                useSettingsDialog.getState().openSettings('org-billing')
              }
            >
              <span>Open Billing</span>
              <ExternalLink className="size-3.5" />
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            {!isConfigured
              ? 'Stripe Connect keys are not configured for this environment yet.'
              : status?.stripeAccountId
                ? 'Verification started. Complete your remaining bank and identity details.'
                : 'No payout account connected yet.'}
          </p>

          {canManage && isConfigured && !isVerifying ? (
            <div className="flex justify-end">
              <Button
                type="button"
                size="sm"
                onClick={onStartVerification}
                className="text-xs"
              >
                {status?.stripeAccountId
                  ? 'Continue Verification'
                  : 'Start Verification'}
              </Button>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
