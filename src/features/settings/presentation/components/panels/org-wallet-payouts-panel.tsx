import { OrgConnectPayoutsSection } from "@/features/billing";
import {
  FeatureGate,
  ReadOnlyPermissionBanner,
  useFeature,
} from "@/shared/composites/rbac";
import { sessionStore } from "@/shared/store";

export function OrgWalletPayoutsPanel() {
  const orgId = sessionStore((s) => s.currentUser?.activeOrganization?.id);
  const access = useFeature("org.billing.walletPayouts");

  return (
    <div className="space-y-8 w-full">
      <div className="border-b border-border/50 pb-5">
        <h2 className="font-heading text-xl font-bold tracking-tight text-foreground">
          Wallet &amp; Payouts
        </h2>
        <p className="mt-1 text-xs sm:text-sm text-muted-foreground">
          Monitor your organization’s tuition wallet balances, escrow holds, payout destination, and withdrawal requests.
        </p>
      </div>

      {access.isReadOnly ? (
        <ReadOnlyPermissionBanner featureLabel="Wallet & Payouts" />
      ) : null}

      {orgId ? (
        access.canManage ? (
          <OrgConnectPayoutsSection organizationId={orgId} />
        ) : (
          <FeatureGate
            feature="org.billing.walletPayouts"
            action="manage"
            mode="disable"
          >
            <OrgConnectPayoutsSection organizationId={orgId} />
          </FeatureGate>
        )
      ) : null}
    </div>
  );
}
