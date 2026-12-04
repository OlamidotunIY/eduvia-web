import { Check, Loader2, Sparkles, X } from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/shared/lib/utils';
import { sessionStore, useTeacherPlansDialog } from '@/shared/store';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/shared/ui/dialog';
import { useOrgBillingQuery, usePlatformPlansQuery } from '../../application';

export function TeacherPlansDialog() {
  const { isOpen, close } = useTeacherPlansDialog();
  const orgId = sessionStore((s) => s.currentUser?.activeOrganization?.id);

  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const plansQuery = usePlatformPlansQuery(orgId, isOpen);
  const billingQuery = useOrgBillingQuery(isOpen ? orgId : undefined);

  const tiers = plansQuery.data?.tiers ?? [];
  const currentTier = billingQuery.data?.planTier ?? 'free';
  const loading = plansQuery.isLoading;
  const error = plansQuery.error
    ? plansQuery.error instanceof Error
      ? plansQuery.error.message
      : 'Could not load subscription plans from the server.'
    : null;

  const handleClose = () => {
    setStatusMessage(null);
    close();
  };

  const maxDiscount = tiers.reduce(
    (max, t) => Math.max(max, t.yearlyDiscountPercent ?? 0),
    0,
  );

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent
        showCloseButton={false}
        className="w-full max-w-full h-full max-h-full sm:w-[94vw] md:w-[92vw] lg:w-[90vw] sm:max-w-5xl lg:max-w-6xl sm:h-[88dvh] sm:max-h-[88dvh] top-0 left-0 translate-x-0 translate-y-0 sm:top-1/2 sm:left-1/2 sm:-translate-x-1/2 sm:-translate-y-1/2 p-0 gap-0 overflow-hidden flex flex-col rounded-none sm:rounded-2xl border-0 sm:border border-border/80 bg-background shadow-2xl"
      >
        <div className="sr-only">
          <DialogTitle>Compare Eduvia Plans</DialogTitle>
          <DialogDescription>
            Compare organization plans, AI orchestration, advanced board features,
            capacity limits, and marketplace split fees.
          </DialogDescription>
        </div>

        <div className="relative flex items-center justify-center px-6 pt-6 pb-4 shrink-0">
          <div className="text-center space-y-2">
            <h1 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              Choose your organization plan
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground">
              Unlock AI orchestration, AI lesson plans, advanced math board tools,
              and lower marketplace split fees.
            </p>

            <div className="inline-flex items-center rounded-full border border-border bg-muted/40 p-1 mt-2">
              <button
                type="button"
                onClick={() => setBillingCycle('monthly')}
                className={cn(
                  'rounded-full px-3.5 py-1 text-xs font-medium transition-colors cursor-pointer',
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
                  'inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-medium transition-colors cursor-pointer',
                  billingCycle === 'yearly'
                    ? 'bg-background text-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                <span>Yearly</span>
                {maxDiscount > 0 && (
                  <span className="rounded-full bg-primary/15 px-1.5 py-0.5 text-[10px] font-semibold text-primary">
                    Save {maxDiscount}%
                  </span>
                )}
              </button>
            </div>
          </div>

          <Button
            variant="ghost"
            size="icon-sm"
            onClick={handleClose}
            className="absolute top-4 right-4 size-8 rounded-lg text-muted-foreground hover:text-foreground cursor-pointer"
          >
            <X className="size-4.5" />
            <span className="sr-only">Close plans</span>
          </Button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 md:px-8 pb-8">
          {loading ? (
            <div className="flex h-64 items-center justify-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin text-primary" />
              <span>Loading plans…</span>
            </div>
          ) : error ? (
            <div className="mx-auto max-w-md rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-center text-sm text-destructive">
              {error}
            </div>
          ) : (
            <div className="space-y-4">
              {statusMessage && (
                <div className="mx-auto max-w-2xl rounded-lg border border-primary/30 bg-primary/10 px-4 py-2.5 text-center text-xs text-foreground">
                  {statusMessage}
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 items-stretch">
                {tiers.map((tier) => {
                  const isCurrent = currentTier === tier.planTier;
                  const rawPrice =
                    billingCycle === 'yearly'
                      ? tier.yearlyPriceUsd
                      : tier.monthlyPriceUsd;
                  const monthlyEquivalent =
                    rawPrice === null || rawPrice === undefined
                      ? null
                      : billingCycle === 'yearly'
                        ? Math.round(rawPrice / 12)
                        : rawPrice;

                  return (
                    <div
                      key={tier.planTier}
                      className={cn(
                        'flex flex-col justify-between rounded-2xl border p-5 transition-all',
                        tier.popular
                          ? 'border-primary bg-primary/[0.03] shadow-md ring-1 ring-primary/20'
                          : isCurrent
                            ? 'border-border/90 bg-muted/20'
                            : 'border-border bg-card',
                      )}
                    >
                      <div className="space-y-4">
                        <div className="flex items-center justify-between gap-2">
                          <h2 className="font-heading text-lg font-bold text-foreground">
                            {tier.name}
                          </h2>
                          {tier.popular ? (
                            <Badge className="gap-1 text-[10px]">
                              <Sparkles className="size-2.5" />
                              Popular
                            </Badge>
                          ) : isCurrent ? (
                            <Badge variant="outline" className="text-[10px]">
                              Current
                            </Badge>
                          ) : null}
                        </div>

                        <div className="space-y-1">
                          <div className="flex items-baseline gap-1">
                            <span className="font-heading text-3xl font-bold tracking-tight">
                              {monthlyEquivalent === null
                                ? 'Custom'
                                : `$${monthlyEquivalent}`}
                            </span>
                            {monthlyEquivalent !== null && (
                              <span className="text-xs text-muted-foreground">
                                / month
                              </span>
                            )}
                          </div>
                          {billingCycle === 'yearly' &&
                            tier.yearlyPriceUsd !== null &&
                            tier.yearlyPriceUsd !== undefined &&
                            tier.yearlyPriceUsd > 0 && (
                              <p className="text-[11px] text-muted-foreground">
                                Billed ${tier.yearlyPriceUsd} yearly (
                                {tier.yearlyDiscountPercent}% off)
                              </p>
                            )}
                          <p className="text-xs leading-relaxed text-muted-foreground pt-1">
                            {tier.tagline}
                          </p>
                        </div>

                        <div className="rounded-lg bg-secondary/50 px-3 py-2 text-[11px] space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="text-muted-foreground">
                              Marketplace split
                            </span>
                            <span className="font-semibold text-foreground">
                              {tier.planTier === 'enterprise'
                                ? 'Custom (from 20%)'
                                : `${tier.marketplaceFeePercent}%`}
                            </span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-muted-foreground">
                              Direct invite split
                            </span>
                            <span className="font-semibold text-foreground">
                              {tier.planTier === 'enterprise'
                                ? 'Custom (down to 0%)'
                                : `${tier.directInviteFeePercent}%`}
                            </span>
                          </div>
                        </div>

                        <Button
                          type="button"
                          className="w-full"
                          variant={
                            isCurrent
                              ? 'outline'
                              : tier.popular
                                ? 'default'
                                : 'secondary'
                          }
                          disabled={isCurrent}
                          onClick={() =>
                            setStatusMessage(
                              monthlyEquivalent === null
                                ? 'Contact our sales team at sales@eduvia.name.ng for a tailored Enterprise quote, custom limits, and 0% direct-invite fee options.'
                                : `Stripe embedded checkout for ${tier.name} (${billingCycle}) will open in Phase 3.`,
                            )
                          }
                        >
                          {isCurrent
                            ? 'Your current plan'
                            : monthlyEquivalent === null
                              ? 'Contact sales'
                              : `Upgrade to ${tier.name}`}
                        </Button>

                        <ul className="space-y-2 border-t pt-4 text-xs text-foreground/90">
                          {(tier.features ?? []).map((feat) => (
                            <li key={feat} className="flex items-start gap-2">
                              <Check className="mt-0.5 size-3.5 shrink-0 text-primary" />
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
      </DialogContent>
    </Dialog>
  );
}
