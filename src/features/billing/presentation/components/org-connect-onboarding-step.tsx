import {
  ConnectAccountOnboarding,
  ConnectNotificationBanner,
} from '@stripe/react-connect-js';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Landmark,
  Loader2,
  ShieldCheck,
} from 'lucide-react';
import { useState } from 'react';
import { useSettingsDialog } from '@/features/settings';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { useConnectStatusQuery } from '../../application';
import { isStripePublishableKeyConfigured } from './stripe-connect-config';
import { StripeConnectProvider } from './stripe-connect-provider';

interface OrgConnectOnboardingStepProps {
  organizationId: string;
  canManage: boolean;
}

export function OrgConnectOnboardingStep({
  organizationId,
  canManage,
}: OrgConnectOnboardingStepProps) {
  const connectQuery = useConnectStatusQuery(organizationId);
  const [onboardingOpen, setOnboardingOpen] = useState(false);

  if (connectQuery.isLoading) {
    return (
      <div className="flex items-center gap-2 py-10 text-xs text-muted-foreground">
        <Loader2 className="size-4 animate-spin text-primary" />
        <span>Checking Stripe Connect verification status…</span>
      </div>
    );
  }

  const status = connectQuery.data;
  const isVerified = Boolean(status?.chargesEnabled && status?.payoutsEnabled);
  const hasFrontendKey = isStripePublishableKeyConfigured();

  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-secondary/55 dark:bg-secondary/35 p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Landmark className="size-5" />
            </div>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-semibold text-foreground">
                  Payouts & Compliance Verification (Stripe Connect)
                </h3>
                {isVerified ? (
                  <Badge className="gap-1 bg-emerald-600/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30 text-[11px]">
                    <CheckCircle2 className="size-3" />
                    Verified & Ready
                  </Badge>
                ) : status?.detailsSubmitted ? (
                  <Badge
                    variant="outline"
                    className="text-[11px] border-amber-500/40 text-amber-700 dark:text-amber-300"
                  >
                    Pending Review
                  </Badge>
                ) : (
                  <Badge variant="outline" className="text-[11px]">
                    Action Required
                  </Badge>
                )}
              </div>
              <p className="text-xs text-muted-foreground max-w-2xl">
                Verify your organization identity and payout bank account directly
                inside Eduvia so you can legally collect parent tuition and
                receive automated payouts.
              </p>
            </div>
          </div>

          {status ? (
            <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
              <span className="rounded-md bg-background/70 px-2.5 py-1 border border-border/60">
                Marketplace split:{' '}
                <strong className="text-foreground">
                  {status.marketplaceFeePercent}%
                </strong>
              </span>
              <span className="rounded-md bg-background/70 px-2.5 py-1 border border-border/60">
                Direct invite split:{' '}
                <strong className="text-foreground">
                  {status.directInviteFeePercent}%
                </strong>
              </span>
            </div>
          ) : null}
        </div>

        {isVerified ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/25 bg-emerald-500/8 px-4 py-3 text-xs">
            <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-200">
              <ShieldCheck className="size-4 shrink-0" />
              <span>
                Your academy is verified to accept tuition payments and receive
                payouts. Manage ongoing earnings and withdrawals in Organization
                Billing.
              </span>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-8 text-xs gap-1.5"
              onClick={() => useSettingsDialog.getState().openSettings('org-billing')}
            >
              <span>Open Organization Billing</span>
              <ExternalLink className="size-3.5" />
            </Button>
          </div>
        ) : !status?.stripeConfigured || !hasFrontendKey ? (
          <div className="flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-800 dark:text-amber-200">
            <AlertCircle className="size-4 shrink-0 mt-0.5" />
            <span>
              Stripe Connect keys are not configured in this environment yet (
              <code className="font-mono">STRIPE_SECRET_KEY</code> on backend /{' '}
              <code className="font-mono">VITE_STRIPE_PUBLISHABLE_KEY</code> on
              frontend). Once set, the embedded KYC &amp; bank verification form
              renders here without leaving Eduvia.
            </span>
          </div>
        ) : !canManage ? (
          <p className="text-xs text-muted-foreground">
            Only an organization administrator with marketplace management
            permission can complete Stripe Connect verification.
          </p>
        ) : !onboardingOpen ? (
          <div className="flex items-center justify-between gap-3 pt-1">
            <p className="text-xs text-muted-foreground">
              Complete KYC and payout bank details in-app. No external redirects.
            </p>
            <Button
              type="button"
              size="sm"
              className="h-9 text-xs"
              onClick={() => setOnboardingOpen(true)}
            >
              {status?.stripeAccountId
                ? 'Continue Verification'
                : 'Start Payout Verification'}
            </Button>
          </div>
        ) : (
          <div className="rounded-xl border border-border/70 bg-background p-4 space-y-4">
            <StripeConnectProvider organizationId={organizationId}>
              <ConnectNotificationBanner />
              <ConnectAccountOnboarding
                onExit={() => {
                  setOnboardingOpen(false);
                  void connectQuery.refetch();
                }}
              />
            </StripeConnectProvider>
          </div>
        )}
      </div>
    </div>
  );
}
