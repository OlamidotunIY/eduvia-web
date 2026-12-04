import { Calendar, FileCheck2, Loader2, Mail, Receipt } from 'lucide-react';
import {
  useParentBillingHistoryQuery,
  useParentSubscriptionsQuery,
} from '@/features/billing';
import { sessionStore } from '@/shared/store';
import { Badge } from '@/shared/ui/badge';

function formatCurrency(amount: number, currency = 'USD'): string {
  try {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency: currency.toUpperCase(),
    }).format(amount);
  } catch {
    return `${currency.toUpperCase()} ${amount.toFixed(2)}`;
  }
}

function formatDate(value?: string | null): string {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString(undefined, {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  });
}

export function BillingPanel() {
  const userEmail = sessionStore((s) => s.currentUser?.user?.email ?? '');
  const subscriptionsQuery = useParentSubscriptionsQuery();
  const historyQuery = useParentBillingHistoryQuery();

  const subscriptions = subscriptionsQuery.data ?? [];
  const invoices = historyQuery.data ?? [];

  return (
    <div className="space-y-8 w-full">
      <div className="border-b border-border/50 pb-5">
        <h2 className="font-heading text-xl font-bold tracking-tight text-foreground">
          Billing &amp; Invoices
        </h2>
        <p className="mt-1 text-xs sm:text-sm text-muted-foreground">
          Review your active tuition subscriptions, invoice history, and billing contact details.
        </p>
      </div>

      {/* Active Subscriptions */}
      <div className="pb-6 border-b border-border/40 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-foreground">
            Active Subscriptions
          </h3>
          <span className="text-xs text-muted-foreground">
            {subscriptions.length} {subscriptions.length === 1 ? 'subscription' : 'subscriptions'}
          </span>
        </div>

        {subscriptionsQuery.isLoading ? (
          <div className="flex items-center gap-2 py-4 text-xs text-muted-foreground">
            <Loader2 className="size-4 animate-spin text-primary" />
            <span>Loading subscriptions…</span>
          </div>
        ) : subscriptions.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border/70 px-4 py-6 text-center">
            <p className="text-xs font-medium text-foreground">
              No active tuition subscriptions yet
            </p>
            <p className="mt-1 text-[11px] text-muted-foreground">
              Enroll a learner in an academy from the Marketplace to see your subscription plan here.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-border/30">
            {subscriptions.map((sub) => (
              <div
                key={sub.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-3 first:pt-0 last:pb-0"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-foreground">
                      {sub.planName ?? `Tuition Subscription (${sub.planId.slice(0, 8)})`}
                    </span>
                    <Badge
                      variant="secondary"
                      className="bg-primary/15 text-primary text-[10px] font-semibold py-0 h-4 capitalize"
                    >
                      {sub.status}
                    </Badge>
                  </div>
                  {sub.currentPeriodEnd ? (
                    <p className="text-[11px] text-muted-foreground flex items-center gap-1">
                      <Calendar className="size-3" />
                      Current period ends {formatDate(sub.currentPeriodEnd)}
                    </p>
                  ) : null}
                </div>

                {typeof sub.priceAmount === 'number' ? (
                  <div className="text-left sm:text-right">
                    <span className="text-lg font-bold font-heading text-foreground">
                      {formatCurrency(sub.priceAmount / 100, sub.currency)}
                    </span>
                    {sub.billingInterval ? (
                      <span className="text-xs text-muted-foreground">
                        {' '}/ {sub.billingInterval}
                      </span>
                    ) : null}
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Invoice Delivery Contact */}
      <div className="space-y-2 pb-6 border-b border-border/40">
        <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
          <Mail className="size-4 text-primary" />
          <span>Invoice Delivery Contact</span>
        </h3>
        <p className="text-xs text-foreground font-medium">
          {userEmail || 'No email configured on your account'}
        </p>
        <p className="text-[11px] text-muted-foreground">
          Payment receipts and tuition invoices are sent to your account email address.
        </p>
      </div>

      {/* Invoice History */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
            <Receipt className="size-4 text-primary" />
            <span>Invoice &amp; Payment History</span>
          </h3>
          <span className="text-xs text-muted-foreground">
            {invoices.length} {invoices.length === 1 ? 'statement' : 'statements'}
          </span>
        </div>

        {historyQuery.isLoading ? (
          <div className="flex items-center gap-2 py-4 text-xs text-muted-foreground">
            <Loader2 className="size-4 animate-spin text-primary" />
            <span>Loading billing history…</span>
          </div>
        ) : invoices.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border/70 px-4 py-6 text-center">
            <p className="text-xs font-medium text-foreground">
              No invoices or payments recorded yet
            </p>
            <p className="mt-1 text-[11px] text-muted-foreground">
              Completed tuition payments will appear here automatically.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-border/30">
            {invoices.map((inv) => (
              <div
                key={inv.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3"
              >
                <div className="flex items-center gap-3">
                  <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary shrink-0">
                    <FileCheck2 className="size-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-foreground">
                        {inv.invoiceNumber}
                      </span>
                      <Badge
                        variant="outline"
                        className="text-[10px] border-primary/30 text-primary py-0 h-4 capitalize"
                      >
                        {inv.status}
                      </Badge>
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                      {[inv.orgName, inv.subjectName, inv.childName]
                        .filter(Boolean)
                        .join(' · ') || 'Tuition payment'}{' '}
                      • {formatDate(inv.date)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 self-end sm:self-auto">
                  <span className="text-xs font-semibold font-mono text-foreground">
                    {formatCurrency(inv.amount, inv.currency)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
