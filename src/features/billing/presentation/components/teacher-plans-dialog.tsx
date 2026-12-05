import { useQueryClient } from '@tanstack/react-query';
import useEmblaCarousel from 'embla-carousel-react';
import { Check, Loader2, Sparkles, Users, X } from 'lucide-react';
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
}

function formatTokens(limit: number): string {
  if (limit >= 1_000_000) {
    return `${(limit / 1_000_000).toFixed(limit % 1_000_000 === 0 ? 0 : 1)}M AI tokens/mo`;
  }
  return `${Math.round(limit / 1_000)}K AI tokens/mo`;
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

  const handleSelectPlan = async (
    tierKey: string,
    tierName: string,
    isEnterprise: boolean,
  ) => {
    if (createIntentMutation.isPending || changePlanMutation.isPending) {
      return;
    }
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
          `Your organization plan has been updated to ${tierName} (${billingCycle}) with immediate proration.`,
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
        tierName,
        tier: tierKey,
        billingCycle,
        amountDue: intent.amountDue,
        currency: intent.currency,
      });
    } catch (err) {
      setActionError(
        extractErrorMessage(err, `Could not start checkout for ${tierName}.`),
      );
    }
  };

  const handleCheckoutSuccess = async () => {
    setPendingCheckout(null);
    setStatusMessage('Payment confirmed! Activating your plan and AI token quota…');
    if (orgId) {
      try {
        await apiClient.post(`/orgs/${orgId}/billing/platform-subscription/confirm`);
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
        'Your organization plan and AI token quota are now active!',
      );
    }
  };

  const isActionPending =
    createIntentMutation.isPending || changePlanMutation.isPending;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent
        showCloseButton={false}
        className="w-full max-w-full h-full max-h-full sm:w-[95vw] lg:w-[92vw] sm:max-w-6xl xl:max-w-7xl sm:h-[90dvh] sm:max-h-[90dvh] top-0 left-0 translate-x-0 translate-y-0 sm:top-1/2 sm:left-1/2 sm:-translate-x-1/2 sm:-translate-y-1/2 p-0 gap-0 overflow-hidden flex flex-col rounded-none sm:rounded-2xl border-0 sm:border border-border/80 bg-background shadow-2xl"
      >
        <div className="sr-only">
          <DialogTitle>Choose your organization plan</DialogTitle>
          <DialogDescription>
            Compare organization plans, AI orchestration, advanced board features,
            capacity limits, and marketplace split fees.
          </DialogDescription>
        </div>

        {/* Header */}
        <div className="relative flex items-center justify-center px-6 pt-6 pb-4 shrink-0 border-b border-border/40">
          <div className="text-center space-y-2">
            <h1 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              {pendingCheckout
                ? `Upgrade to Eduvia ${pendingCheckout.tierName}`
                : 'Choose your organization plan'}
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground">
              {pendingCheckout
                ? 'Complete your payment securely below — your new entitlements activate immediately.'
                : 'Drag horizontally to compare plans. Unlock AI orchestration, advanced math board tools, and lower split fees.'}
            </p>

            {!pendingCheckout ? (
              <div className="inline-flex items-center rounded-full border border-border bg-muted/40 p-1 mt-1">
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
            ) : null}
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Close"
            className="absolute right-4 top-4 flex size-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground cursor-pointer"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-8 pb-8 pt-6">
          {statusMessage ? (
            <div className="mx-auto mb-5 max-w-2xl rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-center text-xs font-medium text-emerald-700 dark:text-emerald-300">
              {statusMessage}
            </div>
          ) : null}

          {actionError ? (
            <div className="mx-auto mb-5 max-w-2xl rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-center text-xs font-medium text-destructive">
              {actionError}
            </div>
          ) : null}

          {pendingCheckout ? (
            <div className="mx-auto max-w-lg py-2">
              <StripePaymentSheet
                clientSecret={pendingCheckout.clientSecret}
                summaryTitle={`Eduvia ${pendingCheckout.tierName}`}
                summarySubtitle={`Billed ${pendingCheckout.billingCycle} · Cancel anytime`}
                amountLabel={`${pendingCheckout.currency} ${(pendingCheckout.amountDue / 100).toFixed(2)}`}
                submitLabel={`Pay ${pendingCheckout.currency} ${(pendingCheckout.amountDue / 100).toFixed(2)}`}
                onBack={() => setPendingCheckout(null)}
                onSuccess={handleCheckoutSuccess}
              />
            </div>
          ) : loading ? (
            <div className="flex flex-col items-center justify-center gap-3 py-24 text-muted-foreground">
              <Loader2 className="size-6 animate-spin text-primary" />
              <p className="text-sm">Loading plans…</p>
            </div>
          ) : loadError ? (
            <div className="flex flex-col items-center justify-center gap-3 py-20 text-center">
              <p className="text-sm font-medium text-destructive">{loadError}</p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => void plansQuery.refetch()}
              >
                Retry
              </Button>
            </div>
          ) : (
            <div className="mx-auto max-w-7xl">
              {/* Mouse-draggable Embla carousel with zero visible horizontal scrollbar */}
              <div
                ref={emblaRef}
                className="overflow-hidden cursor-grab active:cursor-grabbing select-none py-1"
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
                        {/* Top Eyebrow */}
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

                        {/* Plan Title + Capacity Pills */}
                        <div className="space-y-3">
                          <h2 className="font-heading text-2xl font-bold tracking-tight text-foreground">
                            Eduvia{' '}
                            <span className={tier.popular ? 'text-primary' : ''}>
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

                        {/* Big Bold Price */}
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

                        {/* Prominent Pill CTA */}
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
                              void handleSelectPlan(
                                tier.planTier,
                                tier.name,
                                isEnterprise,
                              )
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

                        {/* Split Fee Summary */}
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

                        {/* Feature List */}
                        <div className="mt-6 flex-1 border-t border-border/60 pt-5 space-y-3">
                          <p className="text-xs font-semibold text-foreground">
                            What’s included
                          </p>
                          <ul className="space-y-2.5 text-xs leading-relaxed text-foreground/90">
                            {(tier.features ?? []).map((feat) => (
                              <li key={feat} className="flex items-start gap-2.5">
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
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
