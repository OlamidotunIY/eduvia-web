import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Cpu, Loader2, Sparkles, Zap } from "lucide-react";
import { useState } from "react";
import {
  StripePaymentSheet,
  useCancelPlatformSubscriptionMutation,
  useCreateAiTokenCheckoutIntentMutation,
  useOrgBillingQuery,
  usePlatformPlansQuery,
  useResumePlatformSubscriptionMutation,
} from "@/features/billing";
import { apiClient } from "@/shared/api";
import {
  ReadOnlyPermissionBanner,
  useFeature,
} from "@/shared/composites/rbac";
import { extractErrorMessage } from "@/shared/lib/errors";
import { sessionStore, useTeacherPlansDialog } from "@/shared/store";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";

function formatCurrency(minor: number, currency = "USD"): string {
  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency: currency.toUpperCase(),
    }).format(minor / 100);
  } catch {
    return `${currency.toUpperCase()} ${(minor / 100).toFixed(2)}`;
  }
}

export function OrgSubscriptionPanel() {
  const currentUser = sessionStore((s) => s.currentUser);
  const org = currentUser?.activeOrganization;
  const activePlan = currentUser?.activePlan;
  const queryClient = useQueryClient();
  const access = useFeature("org.billing.subscription");
  const canManage = access.canManage;

  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [pendingTokenCheckout, setPendingTokenCheckout] = useState<{
    clientSecret: string;
    label: string;
    amount: number;
    currency: string;
    tokens: number;
  } | null>(null);

  const billingQuery = useOrgBillingQuery(org?.id);
  const plansQuery = usePlatformPlansQuery(org?.id, Boolean(org?.id));
  const quotaQuery = useQuery({
    queryKey: ["org-ai-quota", org?.id],
    queryFn: () =>
      apiClient
        .get<{
          usedTokens?: number;
          limitTokens?: number;
          monthlyLimit?: number;
          usedThisMonth?: number;
          topUpBalance?: number;
        }>(`/orgs/${org!.id}/billing/ai-quota`)
        .then((r) => r.data),
    enabled: Boolean(org?.id),
  });

  const cancelSubMutation = useCancelPlatformSubscriptionMutation(org?.id);
  const resumeSubMutation = useResumePlatformSubscriptionMutation(org?.id);
  const tokenCheckoutMutation = useCreateAiTokenCheckoutIntentMutation(org?.id);

  const account = billingQuery.data;
  const topUpPacks = plansQuery.data?.topUpPacks ?? [];
  const hasPaidPlan =
    account?.planTier === "starter" || account?.planTier === "professional";

  const usedTokens =
    quotaQuery.data?.usedTokens ?? quotaQuery.data?.usedThisMonth ?? 0;
  const limitTokens =
    quotaQuery.data?.limitTokens ?? quotaQuery.data?.monthlyLimit ?? 0;
  const topUpBalance = quotaQuery.data?.topUpBalance ?? 0;
  const usagePercent =
    limitTokens > 0 ? Math.min(100, Math.round((usedTokens / limitTokens) * 100)) : 0;

  const handleToggleCancel = async () => {
    if (!canManage) return;
    setNotice(null);
    setErrorMsg(null);
    try {
      if (account?.cancelAtPeriodEnd) {
        await resumeSubMutation.mutateAsync();
        setNotice("Subscription auto-renewal has been resumed.");
      } else {
        await cancelSubMutation.mutateAsync();
        setNotice(
          "Your subscription will cancel at the end of the current billing period.",
        );
      }
    } catch (err) {
      setErrorMsg(
        extractErrorMessage(err, "Could not update subscription renewal."),
      );
    }
  };

  const handleBuyTokenPack = async (packId: string, label: string) => {
    if (!canManage) return;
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

  if (billingQuery.isLoading) {
    return (
      <div className="flex items-center gap-2 py-12 text-xs text-muted-foreground">
        <Loader2 className="size-4 animate-spin text-primary" />
        <span>Loading subscription &amp; AI quota…</span>
      </div>
    );
  }

  return (
    <div className="space-y-8 w-full">
      <div className="border-b border-border/50 pb-5">
        <h2 className="font-heading text-xl font-bold tracking-tight text-foreground">
          Subscription &amp; AI Quota
        </h2>
        <p className="mt-1 text-xs sm:text-sm text-muted-foreground">
          Manage your organization’s Eduvia SaaS tier, monthly AI token allowance, and token top-up packs.
        </p>
      </div>

      {access.isReadOnly ? (
        <ReadOnlyPermissionBanner featureLabel="Subscription & AI Quota" />
      ) : null}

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

      <div className="rounded-2xl border border-border/70 bg-card p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-base font-bold capitalize text-foreground">
                {activePlan?.name ?? account?.planTier ?? "Free"} Plan
              </span>
              <Badge variant="secondary" className="text-[10px] capitalize">
                {account?.status ?? activePlan?.status ?? "active"}
              </Badge>
              {account?.cancelAtPeriodEnd ? (
                <Badge variant="outline" className="text-[10px]">
                  Cancels at period end
                </Badge>
              ) : null}
            </div>
            <p className="text-xs text-muted-foreground">
              Billing model: {account?.billingModel ?? "subscription"} • Active seats:{" "}
              {account?.seatCount ?? 1}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              disabled={!canManage}
              onClick={() => useTeacherPlansDialog.getState().open()}
              className="gap-1.5 text-xs"
            >
              <Zap className="size-3.5" />
              Compare &amp; Upgrade Plans
            </Button>
            {hasPaidPlan ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={
                  !canManage ||
                  cancelSubMutation.isPending ||
                  resumeSubMutation.isPending
                }
                onClick={() => void handleToggleCancel()}
                className="text-xs"
              >
                {account?.cancelAtPeriodEnd
                  ? "Resume Auto-Renew"
                  : "Cancel Plan"}
              </Button>
            ) : null}
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-border/70 bg-card p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Cpu className="size-4 text-primary" />
            <h3 className="text-sm font-semibold text-foreground">
              Monthly AI Token Allowance
            </h3>
          </div>
          <span className="text-xs font-medium text-muted-foreground">
            {usedTokens.toLocaleString()} / {limitTokens.toLocaleString()} tokens
          </span>
        </div>

        <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-primary transition-all"
            style={{ width: `${usagePercent}%` }}
          />
        </div>

        {topUpBalance > 0 ? (
          <p className="text-xs text-muted-foreground">
            Bonus top-up balance remaining:{" "}
            <span className="font-semibold text-foreground">
              {topUpBalance.toLocaleString()} tokens
            </span>
          </p>
        ) : null}
      </div>

      {topUpPacks.length > 0 ? (
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
            <Sparkles className="size-4 text-primary" />
            <span>AI Token Top-Up Packs</span>
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {topUpPacks.map((pack) => (
              <div
                key={pack.id}
                className="rounded-xl border border-border/70 bg-card p-4 flex flex-col justify-between gap-3"
              >
                <div>
                  <p className="text-sm font-semibold text-foreground">
                    {pack.label}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {pack.tokens.toLocaleString()} bonus tokens
                  </p>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-border/40">
                  <span className="text-sm font-bold text-foreground">
                    {formatCurrency(pack.priceUsdCents, "USD")}
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={!canManage || tokenCheckoutMutation.isPending}
                    onClick={() => void handleBuyTokenPack(pack.id, pack.label)}
                    className="h-8 text-xs"
                  >
                    Buy Pack
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      <Dialog
        open={Boolean(pendingTokenCheckout)}
        onOpenChange={(open) => !open && setPendingTokenCheckout(null)}
      >
        <DialogContent className="sm:max-w-md">
          {pendingTokenCheckout ? (
            <>
              <DialogHeader>
                <DialogTitle>Purchase {pendingTokenCheckout.label}</DialogTitle>
                <DialogDescription>
                  Add {pendingTokenCheckout.tokens.toLocaleString()} bonus AI
                  tokens to your organization balance.
                </DialogDescription>
              </DialogHeader>
              <StripePaymentSheet
                clientSecret={pendingTokenCheckout.clientSecret}
                submitLabel="Complete Purchase"
                summaryTitle={pendingTokenCheckout.label}
                summarySubtitle={`${pendingTokenCheckout.tokens.toLocaleString()} bonus AI tokens`}
                amountLabel={formatCurrency(
                  pendingTokenCheckout.amount,
                  pendingTokenCheckout.currency,
                )}
                onBack={() => setPendingTokenCheckout(null)}
                onSuccess={() => {
                  const purchasedLabel = pendingTokenCheckout.label;
                  setPendingTokenCheckout(null);
                  setNotice(
                    `${purchasedLabel} purchased! Tokens are added automatically.`,
                  );
                  void queryClient.invalidateQueries({
                    queryKey: ["org-ai-quota", org?.id],
                  });
                }}
              />
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
