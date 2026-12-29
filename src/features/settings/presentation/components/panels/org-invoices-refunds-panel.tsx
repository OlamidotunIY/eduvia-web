import { Download, Loader2, Receipt } from "lucide-react";
import { useOrgInvoicesQuery } from "@/features/billing";
import {
  ReadOnlyPermissionBanner,
  useFeature,
} from "@/shared/composites/rbac";
import { sessionStore } from "@/shared/store";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";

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

export function OrgInvoicesRefundsPanel() {
  const orgId = sessionStore((s) => s.currentUser?.activeOrganization?.id);
  const access = useFeature("org.billing.invoicesRefunds");
  const invoicesQuery = useOrgInvoicesQuery(orgId, Boolean(orgId) && access.canView);
  const invoices = invoicesQuery.data ?? [];

  return (
    <div className="space-y-8 w-full">
      <div className="border-b border-border/50 pb-5">
        <h2 className="font-heading text-xl font-bold tracking-tight text-foreground">
          Invoices &amp; Refunds
        </h2>
        <p className="mt-1 text-xs sm:text-sm text-muted-foreground">
          Download organization subscription invoices, billing receipts, and review refund records.
        </p>
      </div>

      {access.isReadOnly ? (
        <ReadOnlyPermissionBanner featureLabel="Invoices & Refunds" />
      ) : null}

      {invoicesQuery.isLoading ? (
        <div className="flex items-center gap-2 py-10 text-xs text-muted-foreground">
          <Loader2 className="size-4 animate-spin text-primary" />
          <span>Loading invoices…</span>
        </div>
      ) : invoices.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border/70 p-8 text-center">
          <Receipt className="size-6 mx-auto text-muted-foreground mb-2" />
          <p className="text-sm font-semibold text-foreground">No invoices yet</p>
          <p className="text-xs text-muted-foreground mt-1">
            Subscription invoices and billing receipts for your organization will appear here.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-border/40 rounded-2xl border border-border/70 bg-card">
          {invoices.map((inv) => (
            <div
              key={inv.id}
              className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5"
            >
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="text-xs sm:text-sm font-semibold text-foreground">
                    {inv.invoiceNumber ?? inv.id}
                  </span>
                  <Badge variant="secondary" className="text-[10px] capitalize">
                    {inv.status}
                  </Badge>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  {inv.kind ? `${inv.kind} invoice` : "Organization billing invoice"} •{" "}
                  {new Date(inv.createdAt).toLocaleDateString()}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs sm:text-sm font-bold text-foreground">
                  {formatCurrency(inv.amountPaid ?? inv.total ?? 0, inv.currency)}
                </span>
                {inv.invoicePdfUrl ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() =>
                      window.open(inv.invoicePdfUrl!, "_blank", "noopener,noreferrer")
                    }
                    className="h-8 gap-1 text-xs"
                  >
                    <Download className="size-3.5" />
                    PDF
                  </Button>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
