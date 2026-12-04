import {
  ConnectNotificationBanner,
  ConnectPayments,
  ConnectPayouts,
} from '@stripe/react-connect-js';
import {
  AlertCircle,
  CheckCircle2,
  Landmark,
  Loader2,
  Wallet,
} from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { useConnectStatusQuery } from '../../application';
import { isStripePublishableKeyConfigured } from './stripe-connect-config';
import { StripeConnectProvider } from './stripe-connect-provider';

interface OrgConnectPayoutsSectionProps {
  organizationId: string;
}

export function OrgConnectPayoutsSection({
  organizationId,
}: OrgConnectPayoutsSectionProps) {
  const connectQuery = useConnectStatusQuery(organizationId);
  const [activeTab, setActiveTab] = useState<'payouts' | 'payments'>('payouts');

  if (connectQuery.isLoading) {
    return (
      <div className="flex items-center gap-2 py-6 text-xs text-muted-foreground">
        <Loader2 className="size-4 animate-spin text-primary" />
        <span>Loading Stripe Connect payouts…</span>
      </div>
    );
  }

  const status = connectQuery.data;
  const isVerified = Boolean(status?.chargesEnabled && status?.payoutsEnabled);
  const hasKeys =
    Boolean(status?.stripeConfigured) && isStripePublishableKeyConfigured();

  return (
    <div className="space-y-4 pt-2">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex size-9 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
            <Wallet className="size-4.5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-semibold text-foreground">
                Tuition Earnings &amp; Payouts
              </h3>
              {isVerified ? (
                <Badge className="gap-1 bg-emerald-600/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30 text-[10px]">
                  <CheckCircle2 className="size-3" />
                  Connected
                </Badge>
              ) : (
                <Badge variant="outline" className="text-[10px]">
                  Not verified
                </Badge>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              Track parent tuition payments, platform split fees, and bank
              withdrawals.
            </p>
          </div>
        </div>

        {status ? (
          <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
            <span>
              Marketplace:{' '}
              <strong className="text-foreground">
                {status.marketplaceFeePercent}%
              </strong>
            </span>
            <span>·</span>
            <span>
              Direct Invite:{' '}
              <strong className="text-foreground">
                {status.directInviteFeePercent}%
              </strong>
            </span>
          </div>
        ) : null}
      </div>

      {!isVerified ? (
        <div className="rounded-xl border border-border/70 bg-secondary/40 p-4 flex items-start gap-3 text-xs text-muted-foreground">
          <Landmark className="size-4 shrink-0 mt-0.5 text-primary" />
          <div className="space-y-1">
            <p className="font-medium text-foreground">
              Complete Payout &amp; Compliance Verification first
            </p>
            <p>
              Go to{' '}
              <strong className="text-foreground">
                Marketplace Settings → Step 2 (Payouts &amp; Compliance)
              </strong>{' '}
              to submit your academy KYC and payout bank account details.
            </p>
          </div>
        </div>
      ) : !hasKeys ? (
        <div className="flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-800 dark:text-amber-200">
          <AlertCircle className="size-4 shrink-0 mt-0.5" />
          <span>
            Configure <code className="font-mono">VITE_STRIPE_PUBLISHABLE_KEY</code>{' '}
            to render embedded Stripe payouts and payments here.
          </span>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="inline-flex items-center rounded-lg border border-border bg-muted/40 p-1">
            <Button
              type="button"
              size="sm"
              variant={activeTab === 'payouts' ? 'secondary' : 'ghost'}
              className="h-7 text-xs"
              onClick={() => setActiveTab('payouts')}
            >
              Payouts &amp; Withdrawals
            </Button>
            <Button
              type="button"
              size="sm"
              variant={activeTab === 'payments' ? 'secondary' : 'ghost'}
              className="h-7 text-xs"
              onClick={() => setActiveTab('payments')}
            >
              Tuition Payments
            </Button>
          </div>

          <div className="rounded-xl border border-border/70 bg-background p-4 space-y-4">
            <StripeConnectProvider organizationId={organizationId}>
              <ConnectNotificationBanner />
              {activeTab === 'payouts' ? (
                <ConnectPayouts />
              ) : (
                <ConnectPayments />
              )}
            </StripeConnectProvider>
          </div>
        </div>
      )}
    </div>
  );
}
