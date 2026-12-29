import { ExternalLink, Loader2, Tag } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useOrgSubscriptionPlansQuery } from "@/features/billing";
import {
  ReadOnlyPermissionBanner,
  useFeature,
} from "@/shared/composites/rbac";
import { APP_ROUTES } from "@/shared/constant/routes.constants";
import { sessionStore } from "@/shared/store";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { useSettingsDialog } from "../../../application/use-settings-dialog";

function formatPrice(minor: number, currency = "USD"): string {
  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency: currency.toUpperCase(),
    }).format(minor / 100);
  } catch {
    return `${currency.toUpperCase()} ${(minor / 100).toFixed(2)}`;
  }
}

export function OrgTuitionPlansPanel() {
  const navigate = useNavigate();
  const closeSettings = useSettingsDialog((s) => s.closeSettings);
  const orgId = sessionStore((s) => s.currentUser?.activeOrganization?.id);
  const access = useFeature("org.billing.tuitionPlans");
  const canManage = access.canManage;

  const plansQuery = useOrgSubscriptionPlansQuery(orgId);
  const plans = plansQuery.data ?? [];

  return (
    <div className="space-y-8 w-full">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border/50 pb-5">
        <div>
          <h2 className="font-heading text-xl font-bold tracking-tight text-foreground">
            Tuition Plans
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-muted-foreground">
            Review and configure the tuition packages parents subscribe to for enrollment in your organization.
          </p>
        </div>

        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={!canManage}
          onClick={() => {
            closeSettings();
            navigate(`${APP_ROUTES.ORGANIZATION_MARKETPLACE_SETTINGS}?step=tuition`);
          }}
          className="gap-1.5 text-xs"
        >
          <ExternalLink className="size-3.5" />
          Configure Tuition Plans
        </Button>
      </div>

      {access.isReadOnly ? (
        <ReadOnlyPermissionBanner featureLabel="Tuition Plans" />
      ) : null}

      {plansQuery.isLoading ? (
        <div className="flex items-center gap-2 py-10 text-xs text-muted-foreground">
          <Loader2 className="size-4 animate-spin text-primary" />
          <span>Loading tuition plans…</span>
        </div>
      ) : plans.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border/70 p-8 text-center">
          <Tag className="size-6 mx-auto text-muted-foreground mb-2" />
          <p className="text-sm font-semibold text-foreground">
            No tuition plans configured yet
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            Create tuition tiers in your organization’s Marketplace &amp; Tuition setup to enroll families.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {plans.map((plan) => (
            <div
              key={plan.id}
              className="rounded-2xl border border-border/70 bg-card p-4 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-foreground">
                  {plan.name}
                </span>
                <Badge
                  variant={plan.isActive ? "secondary" : "outline"}
                  className="text-[10px]"
                >
                  {plan.isActive ? "Active" : "Inactive"}
                </Badge>
              </div>
              <p className="text-base font-bold text-primary">
                {formatPrice(plan.priceAmount, plan.currency)}
                <span className="text-xs font-normal text-muted-foreground">
                  {" "}
                  / {plan.billingInterval}
                </span>
              </p>
              {plan.description ? (
                <p className="text-xs text-muted-foreground line-clamp-2">
                  {plan.description}
                </p>
              ) : null}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
