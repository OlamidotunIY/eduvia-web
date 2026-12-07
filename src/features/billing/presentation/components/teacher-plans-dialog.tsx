import { useQueryClient } from '@tanstack/react-query';
import useEmblaCarousel from 'embla-carousel-react';
import {
  ArrowLeft,
  Check,
  ChevronRight,
  Loader2,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { apiClient } from '@/shared/api';
import { extractErrorMessage } from '@/shared/lib/errors';
import { cn } from '@/shared/lib/utils';
import { sessionStore, useTeacherPlansDialog } from '@/shared/store';
import { Button } from '@/shared/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/shared/ui/dialog';
import {
  useChangePlatformSubscriptionPlanMutation,
  useCreatePlatformSubscriptionIntentMutation,
  useOrgBillingQuery,
  usePlatformPlansQuery,
} from '../../application';
import { StripePaymentSheet } from './stripe-payment-sheet';

interface PendingCheckoutState {
  clientSecret: string;
  tierName: string;
  tier: 'starter' | 'professional';
  billingCycle: 'monthly' | 'yearly';
  amountDue: number;
  currency: string;
  marketplaceFeePercent: number;
  directInviteFeePercent: number;
  features: string[];
}

function formatTokens(limit: number): string {
  if (limit >= 1_000_000) {
    return `${(limit / 1_000_000).toFixed(limit % 1_000_000 === 0 ? 0 : 1)}M AI tokens/mo`;
  }
  return `${Math.round(limit / 1_000)}K AI tokens/mo`;
}

function formatMoney(minor: number, currency = 'USD'): string {
  try {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency: currency.toUpperCase(),
    }).format(minor / 100);
  } catch {
    return `${currency.toUpperCase()} ${(minor / 100).toFixed(2)}`;
  }
}

export function TeacherPlansDialog() {
  const { isOpen, close } = useTeacherPlansDialog();
  const orgId = sessionStore((s) => s.currentUser?.activeOrganization?.id);
  const queryClient = useQueryClient();

  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [pendingCheckout, setPendingCheckout] =
    useState<PendingCheckoutState | null>(null);

  const [emblaRef] = useEmblaCarousel({
    align: 'start',
    dragFree: true,
    containScroll: 'trimSnaps',
  });

  const plansQuery = usePlatformPlansQuery(orgId, isOpen);
  const billingQuery = useOrgBillingQuery(isOpen ? orgId : undefined);
  const createIntentMutation =
    useCreatePlatformSubscriptionIntentMutation(orgId);
  const changePlanMutation = useChangePlatformSubscriptionPlanMutation(orgId);

  const tiers = plansQuery.data?.tiers ?? [];
  const currentTier = billingQuery.data?.planTier ?? 'free';
  const hasPaidSubscription =
    currentTier === 'starter' || currentTier === 'professional';
  const loading = plansQuery.isLoading;
  const loadError = plansQuery.error
    ? extractErrorMessage(
        plansQuery.error,
        'Could not load subscription plans from the server.',
      )
    : null;

  const handleClose = () => {
    setStatusMessage(null);
    setActionError(null);
    setPendingCheckout(null);
    close();
  };

  const maxDiscount = tiers.reduce(
    (max, t) => Math.max(max, t.yearlyDiscountPercent ?? 0),
    0,
  );

  const handleSelectPlan = async (tierKey: string) => {
    if (createIntentMutation.isPending || changePlanMutation.isPending) {
      return;
    }
    const tierObj = tiers.find((t) => t.planTier === tierKey);
    if (!tierObj) return;

    const isEnterprise =
      tierObj.monthlyPriceUsd === null || tierObj.monthlyPriceUsd === undefined;

    setStatusMessage(null);
    setActionError(null);

    if (isEnterprise) {
      setStatusMessage(
        'Contact our sales team at sales@eduvia.name.ng for a tailored Enterprise quote, custom limits, and 0% direct-invite fee options.',
      );
      return;
    }

    if (tierKey !== 'starter' && tierKey !== 'professional') {
      return;
    }

    try {
      if (hasPaidSubscription) {
        await changePlanMutation.mutateAsync({
          tier: tierKey,
          billingCycle,
        });
        setStatusMessage(
          `Your organization plan has been updated to ${tierObj.name} (${billingCycle}) with immediate proration.`,
        );
        return;
      }

      const intent = await createIntentMutation.mutateAsync({
        tier: tierKey,
        billingCycle,
      });

      if (!intent.clientSecret) {
        setActionError(
          'Stripe did not return a payment client secret. Please check your Stripe configuration.',
        );
        return;
      }

      setPendingCheckout({
        clientSecret: intent.clientSecret,
        tierName: tierObj.name,
        tier: tierKey,
        billingCycle,
        amountDue: intent.amountDue,
        currency: intent.currency,
        marketplaceFeePercent: tierObj.marketplaceFeePercent,
        directInviteFeePercent: tierObj.directInviteFeePercent,
        features: tierObj.features ?? [],
      });
    } catch (err) {
      setActionError(
        extractErrorMessage(
          err,
          `Could not start checkout for ${tierObj.name}.`,
        ),
      );
    }
  };

  const handleCheckoutSuccess = async () => {
    const upgradedName = pendingCheckout?.tierName ?? 'your new plan';
    setPendingCheckout(null);
    setStatusMessage(`Payment confirmed! Activating Eduvia ${upgradedName}…`);
    if (orgId) {
      try {
        await apiClient.post(
          `/orgs/${orgId}/billing/platform-subscription/confirm`,
        );
      } catch {
        // Webhook will still activate if confirm fails transiently
      }
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ['billing', 'org-account', orgId],
        }),
        queryClient.invalidateQueries({
          queryKey: ['billing', 'org-invoices', orgId],
        }),
        queryClient.invalidateQueries({
          queryKey: ['organizations', orgId, 'ai', 'quota'],
        }),
        queryClient.invalidateQueries({
          queryKey: ['auth', 'me'],
        }),
      ]);
      setStatusMessage(
        `Eduvia ${upgradedName} is now active! Your AI quota and entitlements have been updated.`,
      );
    }
  };

  const isActionPending =
    createIntentMutation.isPending || changePlanMutation.isPending;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent
        showCloseButton={false}
        className="fixed inset-0 top-0 left-0 translate-x-0 translate-y-0 w-screen h-dvh max-w-none max-h-none sm:max-w-none rounded-none border-0 p-0 gap-0 overflow-hidden flex flex-col bg-background shadow-none"
      >
        <div className="sr-only">
          <DialogTitle>Choose your organization plan</DialogTitle>
          <DialogDescription>
            Compare organization plans, AI orchestration, advanced board features,
            capacity limits, and marketplace split fees.
          </DialogDescription>
        </div>

        {/* Fixed Full-Width Top Navigation Bar */}
        <header className="flex items-center justify-between gap-4 border-b border-border/60 bg-background px-6 py-4 shrink-0">
          <div className="flex items-center gap-2 text-xs font-medium">
            <button
              type="button"
              onClick={() => setPendingCheckout(null)}
              className={cn(
                'inline-flex items-center gap-2 rounded-full px-3 py-1 transition-colors cursor-pointer',
                !pendingCheckout
                  ? 'bg-primary/12 text-foreground font-semibold'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <span
                className={cn(
                  'grid size-5 place-items-center rounded-full text-[11px] font-bold',
                  !pendingCheckout
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400',
                )}
              >
                {pendingCheckout ? <Check className="size-3" /> : '1'}
              </span>
              <span>Choose Plan</span>
            </button>

            <ChevronRight className="size-3.5 text-muted-foreground/60" />

            <span
              className={cn(
                'inline-flex items-center gap-2 rounded-full px-3 py-1',
                pendingCheckout
                  ? 'bg-primary/12 text-foreground font-semibold'
                  : 'text-muted-foreground/60',
              )}
            >
              <span
                className={cn(
                  'grid size-5 place-items-center rounded-full text-[11px] font-bold',
                  pendingCheckout
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted text-muted-foreground',
                )}
              >
                2
              </span>
              <span>Payment &amp; Billing</span>
            </span>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Close"
            className="flex size-9 items-center justify-center rounded-full border border-border/70 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground cursor-pointer"
          >
            <X className="size-4" />
          </button>
        </header>

        {/* STEP 2: Full-Screen 2-Column Split Checkout (Left Form Scrolls, Right Summary Fixed) */}
        {pendingCheckout ? (
          <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
            {/* Left Side: Wider, ONLY Scrollable Region */}
            <div className="flex-1 min-h-0 overflow-y-auto px-6 py-8 sm:px-10 lg:px-14">
              <div className="mx-auto max-w-2xl space-y-6 pb-10">
                <div className="space-y-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setPendingCheckout(null)}
                    className="-ml-2 h-8 gap-1.5 text-xs text-muted-foreground hover:text-foreground"
                  >
                    <ArrowLeft className="size-3.5" />
                    Back to plans
                  </Button>
                  <h1 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
                    Complete your upgrade
                  </h1>
                  <p className="text-sm text-muted-foreground">
                    Enter your card and billing details to activate Eduvia{' '}
                    {pendingCheckout.tierName} immediately.
                  </p>
                </div>

                {actionError ? (
                  <div className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-xs font-medium text-destructive">
                    {actionError}
                  </div>
                ) : null}

                <StripePaymentSheet
                  clientSecret={pendingCheckout.clientSecret}
                  showBillingAddress
                  submitLabel={`Pay ${formatMoney(pendingCheckout.amountDue, pendingCheckout.currency)}`}
                  onBack={() => setPendingCheckout(null)}
                  onSuccess={handleCheckoutSuccess}
                />
              </div>
            </div>

            {/* Right Side: Fixed Non-Scrollable Subscription Summary Sidebar */}
            <aside className="w-full lg:w-[400px] xl:w-[440px] shrink-0 border-t lg:border-t-0 lg:border-l border-border/60 bg-muted/25 px-6 py-8 sm:px-8 lg:overflow-hidden flex flex-col justify-between gap-6">
              <div className="space-y-6">
                <div className="space-y-1">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-primary">
                    Order Summary
                  </p>
                  <h2 className="font-heading text-xl font-bold text-foreground">
                    Eduvia {pendingCheckout.tierName}
                  </h2>
                  <p className="text-xs text-muted-foreground capitalize">
                    Billed {pendingCheckout.billingCycle} · Cancel anytime
                  </p>
                </div>

                <div className="rounded-2xl border border-border/70 bg-background p-5 space-y-3 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">
                      Eduvia {pendingCheckout.tierName} ({pendingCheckout.billingCycle})
                    </span>
                    <span className="font-medium text-foreground">
                      {formatMoney(
                        pendingCheckout.amountDue,
                        pendingCheckout.currency,
                      )}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">Estimated tax</span>
                    <span className="text-muted-foreground">
                      {formatMoney(0, pendingCheckout.currency)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between border-t border-border/60 pt-3 font-heading text-base font-bold text-foreground">
                    <span>Total due today</span>
                    <span>
                      {formatMoney(
                        pendingCheckout.amountDue,
                        pendingCheckout.currency,
                      )}
                    </span>
                  </div>
                </div>

                <div className="rounded-xl bg-background/70 border border-border/50 px-4 py-3 text-xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">
                      Marketplace split fee
                    </span>
                    <span className="font-semibold text-foreground">
                      {pendingCheckout.marketplaceFeePercent}%
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">
                      Direct invite split fee
                    </span>
                    <span className="font-semibold text-foreground">
                      {pendingCheckout.directInviteFeePercent}%
                    </span>
                  </div>
                </div>

                {pendingCheckout.features.length > 0 ? (
                  <div className="space-y-2.5">
                    <p className="text-xs font-semibold text-foreground">
                      Included in your plan
                    </p>
                    <ul className="space-y-2 text-xs text-muted-foreground">
                      {pendingCheckout.features.slice(0, 5).map((feat) => (
                        <li key={feat} className="flex items-start gap-2">
                          <Check className="mt-0.5 size-3.5 shrink-0 text-primary" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </div>

              <div className="flex items-center gap-2 text-[11px] text-muted-foreground pt-4 border-t border-border/50">
                <ShieldCheck className="size-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>
                  256-bit TLS encrypted payment · Instant plan &amp; AI quota activation
                </span>
              </div>
            </aside>
          </div>
        ) : (
          /* STEP 1: Full-Screen Plans Carousel */
          <div className="flex-1 min-h-0 overflow-y-auto px-6 sm:px-10 py-8">
            <div className="mx-auto max-w-7xl space-y-6">
              <div className="text-center space-y-3">
                <h1 className="font-heading text-2xl sm:text-4xl font-bold tracking-tight text-foreground">
                  Choose your organization plan
                </h1>
                <p className="mx-auto max-w-2xl text-xs sm:text-sm text-muted-foreground">
                  Drag horizontally to compare plans. Unlock AI orchestration,
                  advanced math board tools, and lower marketplace split fees.
                </p>

                <div className="inline-flex items-center rounded-full border border-border bg-muted/40 p-1">
                  <button
                    type="button"
                    onClick={() => setBillingCycle('monthly')}
                    className={cn(
                      'rounded-full px-4 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                      billingCycle === 'monthly'
                        ? 'bg-background text-foreground shadow-xs'
                        : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    Monthly
                  </button>
                  <button
                    type="button"
                    onClick={() => setBillingCycle('yearly')}
                    className={cn(
                      'rounded-full px-4 py-1.5 text-xs font-medium transition-colors cursor-pointer flex items-center gap-1.5',
                      billingCycle === 'yearly'
                        ? 'bg-background text-foreground shadow-xs'
                        : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    <span>Yearly</span>
                    {maxDiscount > 0 ? (
                      <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
                        Save {maxDiscount}%
                      </span>
                    ) : null}
                  </button>
                </div>
              </div>

              {statusMessage ? (
                <div className="mx-auto max-w-2xl rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-center text-xs font-medium text-emerald-700 dark:text-emerald-300">
                  {statusMessage}
                </div>
              ) : null}

              {actionError ? (
                <div className="mx-auto max-w-2xl rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-center text-xs font-medium text-destructive">
                  {actionError}
                </div>
              ) : null}

              {loading ? (
                <div className="flex flex-col items-center justify-center gap-3 py-24 text-muted-foreground">
                  <Loader2 className="size-6 animate-spin text-primary" />
                  <p className="text-sm">Loading plans…</p>
                </div>
              ) : loadError ? (
                <div className="flex flex-col items-center justify-center gap-3 py-20 text-center">
                  <p className="text-sm font-medium text-destructive">
                    {loadError}
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => void plansQuery.refetch()}
                  >
                    Retry
                  </Button>
                </div>
              ) : (
                <div
                  ref={emblaRef}
                  className="overflow-hidden cursor-grab active:cursor-grabbing select-none py-2"
                >
                  <div className="flex items-stretch gap-5">
                    {tiers.map((tier) => {
                      const isCurrent = tier.planTier === currentTier;
                      const isEnterprise =
                        tier.monthlyPriceUsd === null ||
                        tier.monthlyPriceUsd === undefined;
                      const monthlyEquivalent =
                        billingCycle === 'yearly' &&
                        tier.yearlyPriceUsd !== null &&
                        tier.yearlyPriceUsd !== undefined &&
                        tier.yearlyPriceUsd > 0
                          ? Math.round(tier.yearlyPriceUsd / 12)
                          : tier.monthlyPriceUsd;
                      const showStrikethrough =
                        billingCycle === 'yearly' &&
                        !isEnterprise &&
                        (tier.monthlyPriceUsd ?? 0) > 0 &&
                        monthlyEquivalent !== tier.monthlyPriceUsd;

                      return (
                        <div
                          key={tier.planTier}
                          className={cn(
                            'flex flex-col rounded-2xl border bg-card p-6 sm:p-7 shrink-0 basis-[88%] sm:basis-[360px] lg:basis-[385px] transition-colors',
                            tier.popular
                              ? 'border-primary/80 ring-1 ring-primary/30 shadow-sm'
                              : 'border-border/80',
                          )}
                        >
                          <div className="h-5 mb-1 flex items-center justify-between">
                            {tier.popular ? (
                              <span className="text-[11px] font-bold uppercase tracking-wider text-primary">
                                Recommended
                              </span>
                            ) : isCurrent ? (
                              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                                Active Plan
                              </span>
                            ) : (
                              <span />
                            )}
                          </div>

                          <div className="space-y-3">
                            <h2 className="font-heading text-2xl font-bold tracking-tight text-foreground">
                              Eduvia{' '}
                              <span
                                className={tier.popular ? 'text-primary' : ''}
                              >
                                {tier.name}
                              </span>
                            </h2>

                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                                <Sparkles className="size-3 text-primary" />
                                {formatTokens(tier.monthlyAiTokenLimit)}
                              </span>
                              <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                                <Users className="size-3" />
                                {tier.maxTeachers === null
                                  ? 'Unlimited teachers'
                                  : `Up to ${tier.maxTeachers} teachers`}
                              </span>
                            </div>
                          </div>

                          <div className="mt-5 min-h-[72px]">
                            {showStrikethrough ? (
                              <p className="text-xs text-muted-foreground line-through">
                                ${tier.monthlyPriceUsd}/mo
                              </p>
                            ) : (
                              <p className="text-xs text-muted-foreground">
                                {isEnterprise ? 'Tailored pricing' : '\u00A0'}
                              </p>
                            )}
                            <div className="flex items-baseline gap-1">
                              <span
                                className={cn(
                                  'font-heading text-3xl sm:text-4xl font-bold tracking-tight',
                                  showStrikethrough
                                    ? 'text-emerald-700 dark:text-emerald-400'
                                    : 'text-foreground',
                                )}
                              >
                                {isEnterprise
                                  ? 'Custom'
                                  : `$${monthlyEquivalent}`}
                              </span>
                              {!isEnterprise ? (
                                <span className="text-sm text-muted-foreground">
                                  /mo
                                </span>
                              ) : null}
                            </div>
                            {billingCycle === 'yearly' &&
                            tier.yearlyPriceUsd !== null &&
                            tier.yearlyPriceUsd !== undefined &&
                            tier.yearlyPriceUsd > 0 ? (
                              <p className="mt-0.5 text-xs text-muted-foreground">
                                Billed ${tier.yearlyPriceUsd}/year (
                                {tier.yearlyDiscountPercent}% off)
                              </p>
                            ) : (
                              <p className="mt-0.5 text-xs text-muted-foreground line-clamp-2">
                                {tier.tagline}
                              </p>
                            )}
                          </div>

                          <div className="mt-5">
                            <Button
                              type="button"
                              className="w-full h-11 rounded-full text-sm font-semibold"
                              variant={
                                isCurrent
                                  ? 'outline'
                                  : tier.popular
                                    ? 'default'
                                    : 'secondary'
                              }
                              disabled={
                                isCurrent ||
                                isActionPending ||
                                tier.planTier === 'free'
                              }
                              onClick={() =>
                                void handleSelectPlan(tier.planTier)
                              }
                            >
                              {isActionPending ? (
                                <Loader2 className="size-4 animate-spin" />
                              ) : isCurrent ? (
                                'Your current plan'
                              ) : isEnterprise ? (
                                'Contact sales'
                              ) : tier.planTier === 'free' ? (
                                'Included by default'
                              ) : hasPaidSubscription ? (
                                `Switch to ${tier.name}`
                              ) : (
                                `Get Eduvia ${tier.name}`
                              )}
                            </Button>
                          </div>

                          <div className="mt-6 rounded-xl bg-muted/45 px-3.5 py-2.5 text-xs space-y-1.5">
                            <div className="flex items-center justify-between">
                              <span className="text-muted-foreground">
                                Marketplace split fee
                              </span>
                              <span className="font-semibold text-foreground">
                                {isEnterprise
                                  ? 'Custom (from 20%)'
                                  : `${tier.marketplaceFeePercent}%`}
                              </span>
                            </div>
                            <div className="flex items-center justify-between">
                              <span className="text-muted-foreground">
                                Direct invite split fee
                              </span>
                              <span className="font-semibold text-foreground">
                                {isEnterprise
                                  ? 'Custom (down to 0%)'
                                  : `${tier.directInviteFeePercent}%`}
                              </span>
                            </div>
                          </div>

                          <div className="mt-6 flex-1 border-t border-border/60 pt-5 space-y-3">
                            <p className="text-xs font-semibold text-foreground">
                              What’s included
                            </p>
                            <ul className="space-y-2.5 text-xs leading-relaxed text-foreground/90">
                              {(tier.features ?? []).map((feat) => (
                                <li
                                  key={feat}
                                  className="flex items-start gap-2.5"
                                >
                                  <Check className="mt-0.5 size-4 shrink-0 text-primary" />
                                  <span>{feat}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
