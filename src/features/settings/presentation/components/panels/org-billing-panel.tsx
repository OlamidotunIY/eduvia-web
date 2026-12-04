import { useQueryClient } from '@tanstack/react-query';
import {
  Building2,
  Check,
  Copy,
  CreditCard,
  Download,
  ExternalLink,
  Link2,
  Loader2,
  Receipt,
  Sparkles,
  Zap,
} from 'lucide-react';
import { useState } from 'react';
import {
  OrgConnectPayoutsSection,
  StripePaymentSheet,
  useCancelPlatformSubscriptionMutation,
  useCreateAiTokenCheckoutIntentMutation,
  useCreateBillingPortalSessionMutation,
  useCreateDirectInviteLinkMutation,
  useOrgBillingQuery,
  useOrgInvoicesQuery,
  usePlatformPlansQuery,
  useResumePlatformSubscriptionMutation,
} from '@/features/billing';
import { extractErrorMessage } from '@/shared/lib/errors';
import { sessionStore, useTeacherPlansDialog } from '@/shared/store';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';

function formatCurrency(minor: number, currency = 'USD'): string {
  try {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency: currency.toUpperCase(),
    }).format(minor / 100);
  } catch {
    return `${currency.toUpperCase()} ${(minor / 100).toFixed(2)}`;
  }
}

export function OrgBillingPanel() {
  const currentUser = sessionStore((s) => s.currentUser);
  const org = currentUser?.activeOrganization;
  const activePlan = currentUser?.activePlan;
  const queryClient = useQueryClient();

  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [pendingTokenCheckout, setPendingTokenCheckout] = useState<{
    clientSecret: string;
    label: string;
    amount: number;
    currency: string;
    tokens: number;
  } | null>(null);

  const billingQuery = useOrgBillingQuery(org?.id);
  const plansQuery = usePlatformPlansQuery(org?.id, Boolean(org?.id));
  const invoicesQuery = useOrgInvoicesQuery(org?.id, Boolean(org?.id));

  const portalMutation = useCreateBillingPortalSessionMutation(org?.id);
  const cancelSubMutation = useCancelPlatformSubscriptionMutation(org?.id);
  const resumeSubMutation = useResumePlatformSubscriptionMutation(org?.id);
  const tokenCheckoutMutation = useCreateAiTokenCheckoutIntentMutation(org?.id);
  const directInviteMutation = useCreateDirectInviteLinkMutation(org?.id);

  const account = billingQuery.data;
  const topUpPacks = plansQuery.data?.topUpPacks ?? [];
  const invoices = invoicesQuery.data ?? [];
  const hasPaidPlan =
    account?.planTier === 'starter' || account?.planTier === 'professional';

  const handleOpenPortal = async () => {
    setNotice(null);
    setErrorMsg(null);
    try {
      const { url } = await portalMutation.mutateAsync(window.location.href);
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch (err) {
      setErrorMsg(
        extractErrorMessage(
          err,
          'Could not open Stripe Billing Portal. Ensure Customer Portal is enabled in Stripe Dashboard.',
        ),
      );
    }
  };

  const handleToggleCancel = async () => {
    setNotice(null);
    setErrorMsg(null);
    try {
      if (account?.cancelAtPeriodEnd) {
        await resumeSubMutation.mutateAsync();
        setNotice('Subscription auto-renewal has been resumed.');
      } else {
        await cancelSubMutation.mutateAsync();
        setNotice(
          'Your subscription will cancel at the end of the current billing period. You keep full access until then.',
        );
      }
    } catch (err) {
      setErrorMsg(
        extractErrorMessage(err, 'Could not update subscription cancellation.'),
      );
    }
  };

  const handleBuyTokenPack = async (packId: string, label: string) => {
    setNotice(null);
    setErrorMsg(null);
    try {
      const intent = await tokenCheckoutMutation.mutateAsync(packId);
      setPendingTokenCheckout({
        clientSecret: intent.clientSecret,
        label,
        amount: intent.amount,
        currency: intent.currency,
        tokens: intent.tokens,
      });
    } catch (err) {
      setErrorMsg(
        extractErrorMessage(err, `Could not start checkout for ${label}.`),
      );
    }
  };

  const handleCopyDirectInvite = async () => {
    setNotice(null);
    setErrorMsg(null);
    try {
      const res = await directInviteMutation.mutateAsync();
      const slugOrId = res.slug || res.orgId;
      const inviteUrl = `${window.location.origin}/marketplace/academies/${slugOrId}?invite=${encodeURIComponent(res.inviteToken)}`;
      await navigator.clipboard.writeText(inviteUrl);
      setCopiedInvite(true);
      setNotice(
        `Direct invite link copied! Families who enroll via this link qualify for your ${res.directInviteFeePercent}% direct-invite split fee.`,
      );
      setTimeout(() => setCopiedInvite(false), 3000);
    } catch (err) {
      setErrorMsg(
        extractErrorMessage(err, 'Could not generate direct invite link.'),
      );
    }
  };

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
          Manage your organization’s Eduvia subscription tier, AI token top-ups,
          direct invite links, invoices, and Stripe Connect tuition payouts.
        </p>
      </div>

      {notice ? (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs font-medium text-emerald-700 dark:text-emerald-300">
          {notice}
        </div>
      ) : null}

      {errorMsg ? (
        <div className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-xs font-medium text-destructive">
          {errorMsg}
        </div>
      ) : null}

      {/* Current Plan Overview */}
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
                {account?.cancelAtPeriodEnd ? (
                  <Badge
                    variant="secondary"
                    className="text-[10px] bg-amber-500/15 text-amber-700 dark:text-amber-300"
                  >
                    Cancels at period end
                  </Badge>
                ) : null}
              </div>
              <p className="text-xs text-muted-foreground capitalize">
                Current plan: {activePlan?.name ?? account?.planTier ?? 'Free'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 text-xs gap-1.5"
              disabled={portalMutation.isPending}
              onClick={() => void handleOpenPortal()}
            >
              {portalMutation.isPending ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <CreditCard className="size-3.5" />
              )}
              <span>Manage Cards &amp; Portal</span>
            </Button>

            {hasPaidPlan ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-8 text-xs text-muted-foreground hover:text-foreground"
                disabled={cancelSubMutation.isPending || resumeSubMutation.isPending}
                onClick={() => void handleToggleCancel()}
              >
                {account?.cancelAtPeriodEnd ? 'Resume Auto-Renew' : 'Cancel Plan'}
              </Button>
            ) : null}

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

      {/* Direct Invite Link */}
      <div className="space-y-3 pb-6 border-b border-border/40">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
              <Link2 className="size-4 text-primary" />
              <span>Direct Parent Invite Link</span>
            </h3>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Share your signed invite link with families you recruit directly so
              enrollments use your lower{' '}
              <strong>{account?.directInviteFeePercent ?? 10}%</strong> direct
              split fee.
            </p>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 text-xs gap-1.5"
            disabled={directInviteMutation.isPending}
            onClick={() => void handleCopyDirectInvite()}
          >
            {directInviteMutation.isPending ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : copiedInvite ? (
              <Check className="size-3.5 text-emerald-600" />
            ) : (
              <Copy className="size-3.5" />
            )}
            <span>{copiedInvite ? 'Copied Link' : 'Copy Direct Invite Link'}</span>
          </Button>
        </div>
      </div>

      {/* AI Token Top-Up Packs */}
      {topUpPacks.length > 0 ? (
        <div className="space-y-4 pb-6 border-b border-border/40">
          <div>
            <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
              <Zap className="size-4 text-primary" />
              <span>AI Token Top-Up Packs</span>
            </h3>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Need extra AI tokens this month? Top-up tokens never expire and
              are credited immediately after payment.
            </p>
          </div>

          {pendingTokenCheckout ? (
            <div className="max-w-lg">
              <StripePaymentSheet
                clientSecret={pendingTokenCheckout.clientSecret}
                summaryTitle={pendingTokenCheckout.label}
                summarySubtitle={`${pendingTokenCheckout.tokens.toLocaleString()} one-time AI tokens`}
                amountLabel={formatCurrency(
                  pendingTokenCheckout.amount,
                  pendingTokenCheckout.currency,
                )}
                submitLabel={`Pay ${formatCurrency(pendingTokenCheckout.amount, pendingTokenCheckout.currency)}`}
                onBack={() => setPendingTokenCheckout(null)}
                onSuccess={() => {
                  setPendingTokenCheckout(null);
                  setNotice(
                    `${pendingTokenCheckout.tokens.toLocaleString()} AI tokens purchased! Your balance will update momentarily.`,
                  );
                  if (org?.id) {
                    void queryClient.invalidateQueries({
                      queryKey: ['billing', 'org-account', org.id],
                    });
                  }
                }}
              />
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {topUpPacks.map((pack) => (
                <div
                  key={pack.id}
                  className="flex flex-col justify-between rounded-xl border border-border/70 bg-background/80 p-4 space-y-3"
                >
                  <div>
                    <p className="text-sm font-semibold text-foreground">
                      {pack.label}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {pack.tokens.toLocaleString()} tokens
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <span className="font-heading text-base font-bold text-foreground">
                      {formatCurrency(pack.priceUsdCents, 'USD')}
                    </span>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-7 text-xs"
                      disabled={tokenCheckoutMutation.isPending}
                      onClick={() =>
                        void handleBuyTokenPack(pack.id, pack.label)
                      }
                    >
                      Buy Pack
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : null}

      {/* Platform Invoices */}
      <div className="space-y-3 pb-6 border-b border-border/40">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
            <Receipt className="size-4 text-primary" />
            <span>Invoices &amp; Receipts</span>
          </h3>
          <span className="text-xs text-muted-foreground">
            {invoices.length} {invoices.length === 1 ? 'invoice' : 'invoices'}
          </span>
        </div>

        {invoicesQuery.isLoading ? (
          <div className="flex items-center gap-2 py-3 text-xs text-muted-foreground">
            <Loader2 className="size-3.5 animate-spin" />
            <span>Loading invoices…</span>
          </div>
        ) : invoices.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            No invoices recorded yet. Paid subscription and tuition invoices will
            appear here automatically.
          </p>
        ) : (
          <div className="divide-y divide-border/30">
            {invoices.map((inv) => (
              <div
                key={inv.id}
                className="flex flex-wrap items-center justify-between gap-3 py-2.5 text-xs"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-foreground">
                      {inv.invoiceNumber ?? inv.stripeInvoiceId.slice(0, 14)}
                    </span>
                    <Badge variant="outline" className="text-[10px] capitalize py-0 h-4">
                      {inv.status}
                    </Badge>
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    {new Date(inv.paidAt ?? inv.createdAt).toLocaleDateString()}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <span className="font-mono font-semibold text-foreground">
                    {formatCurrency(inv.amountPaid || inv.total, inv.currency)}
                  </span>
                  {inv.invoicePdfUrl ? (
                    <a
                      href={inv.invoicePdfUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-[11px] text-muted-foreground hover:text-foreground"
                    >
                      <Download className="size-3" />
                      PDF
                    </a>
                  ) : null}
                  {inv.hostedInvoiceUrl ? (
                    <a
                      href={inv.hostedInvoiceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-[11px] text-muted-foreground hover:text-foreground"
                    >
                      <ExternalLink className="size-3" />
                      View
                    </a>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {org?.id ? <OrgConnectPayoutsSection organizationId={org.id} /> : null}
    </div>
  );
}
