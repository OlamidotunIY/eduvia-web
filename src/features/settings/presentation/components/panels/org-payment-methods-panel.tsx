import { useQuery } from "@tanstack/react-query";
import { CreditCard, ExternalLink, Loader2 } from "lucide-react";
import { useState } from "react";
import { useCreateBillingPortalSessionMutation } from "@/features/billing";
import { apiClient } from "@/shared/api";
import {
  ReadOnlyPermissionBanner,
  useFeature,
} from "@/shared/composites/rbac";
import { extractErrorMessage } from "@/shared/lib/errors";
import { sessionStore } from "@/shared/store";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";

interface OrgSavedMethod {
  id: string;
  brand?: string;
  last4?: string;
  expMonth?: number;
  expYear?: number;
  isDefault?: boolean;
}

export function OrgPaymentMethodsPanel() {
  const orgId = sessionStore((s) => s.currentUser?.activeOrganization?.id);
  const access = useFeature("org.billing.paymentMethods");
  const canManage = access.canManage;

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const portalMutation = useCreateBillingPortalSessionMutation(orgId);

  const methodsQuery = useQuery({
    queryKey: ["org-payment-methods", orgId],
    queryFn: () =>
      apiClient
        .get<{ paymentMethods?: OrgSavedMethod[]; items?: OrgSavedMethod[] }>(
          `/orgs/${orgId!}/billing/payment-methods`,
        )
        .then((r) => r.data.paymentMethods ?? r.data.items ?? []),
    enabled: Boolean(orgId) && access.canView,
  });

  const methods = methodsQuery.data ?? [];

  const handleOpenPortal = async () => {
    if (!canManage) return;
    setErrorMsg(null);
    try {
      const { url } = await portalMutation.mutateAsync(window.location.href);
      window.open(url, "_blank", "noopener,noreferrer");
    } catch (err) {
      setErrorMsg(
        extractErrorMessage(
          err,
          "Could not open Stripe Billing Portal. Verify your billing setup.",
        ),
      );
    }
  };

  return (
    <div className="space-y-8 w-full">
      <div className="border-b border-border/50 pb-5">
        <h2 className="font-heading text-xl font-bold tracking-tight text-foreground">
          Billing &amp; Payment Methods
        </h2>
        <p className="mt-1 text-xs sm:text-sm text-muted-foreground">
          Manage the payment cards and Stripe customer portal used for your organization’s subscriptions.
        </p>
      </div>

      {access.isReadOnly ? (
        <ReadOnlyPermissionBanner featureLabel="Billing & Payment Methods" />
      ) : null}

      {errorMsg ? (
        <div className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-xs font-medium text-destructive">
          {errorMsg}
        </div>
      ) : null}

      <div className="rounded-2xl border border-border/70 bg-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CreditCard className="size-4 text-primary" />
            <h3 className="text-sm font-semibold text-foreground">
              Organization Payment Cards
            </h3>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!canManage || portalMutation.isPending}
            onClick={() => void handleOpenPortal()}
            className="gap-1.5 text-xs"
          >
            <ExternalLink className="size-3.5" />
            {portalMutation.isPending
              ? "Opening Portal..."
              : "Manage Cards in Stripe Portal"}
          </Button>
        </div>

        {methodsQuery.isLoading ? (
          <div className="flex items-center gap-2 py-6 text-xs text-muted-foreground">
            <Loader2 className="size-4 animate-spin text-primary" />
            <span>Loading saved payment methods…</span>
          </div>
        ) : methods.length === 0 ? (
          <p className="text-xs text-muted-foreground py-4">
            No saved organization payment cards yet. Use the Stripe Billing Portal to add or update your billing card.
          </p>
        ) : (
          <div className="divide-y divide-border/40">
            {methods.map((method) => (
              <div
                key={method.id}
                className="flex items-center justify-between py-3"
              >
                <div className="flex items-center gap-3">
                  <CreditCard className="size-4 text-muted-foreground" />
                  <div>
                    <p className="text-xs sm:text-sm font-medium capitalize text-foreground">
                      {method.brand ?? "Card"} •••• {method.last4 ?? "****"}
                    </p>
                    {method.expMonth && method.expYear ? (
                      <p className="text-[11px] text-muted-foreground">
                        Expires {String(method.expMonth).padStart(2, "0")}/
                        {method.expYear}
                      </p>
                    ) : null}
                  </div>
                </div>
                {method.isDefault ? (
                  <Badge variant="secondary" className="text-[10px]">
                    Default
                  </Badge>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
