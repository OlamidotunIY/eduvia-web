import {
  Calendar,
  Download,
  ExternalLink,
  FileCheck2,
  Loader2,
  Mail,
  Pause,
  Play,
  Receipt,
  XCircle,
} from 'lucide-react';
import { useState } from 'react';
import {
  useCancelParentSubscriptionMutation,
  useParentBillingHistoryQuery,
  useParentSubscriptionsQuery,
  usePauseParentSubscriptionMutation,
  useResumeParentSubscriptionMutation,
} from '@/features/billing';
import { extractErrorMessage } from '@/shared/lib/errors';
import { sessionStore } from '@/shared/store';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';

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
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const subscriptionsQuery = useParentSubscriptionsQuery();
  const historyQuery = useParentBillingHistoryQuery();
  const pauseMutation = usePauseParentSubscriptionMutation();
  const resumeMutation = useResumeParentSubscriptionMutation();
  const cancelMutation = useCancelParentSubscriptionMutation();

  const subscriptions = subscriptionsQuery.data ?? [];
  const invoices = historyQuery.data ?? [];
  const isMutating =
    pauseMutation.isPending ||
    resumeMutation.isPending ||
    cancelMutation.isPending;

  const handlePause = async (id: string) => {
    setActionNotice(null);
    setActionError(null);
    try {
      await pauseMutation.mutateAsync(id);
      setActionNotice('Subscription paused.');
    } catch (err) {
      setActionError(extractErrorMessage(err, 'Could not pause subscription.'));
    }
  };

  const handleResume = async (id: string) => {
    setActionNotice(null);
    setActionError(null);
    try {
      await resumeMutation.mutateAsync(id);
      setActionNotice('Subscription resumed.');
    } catch (err) {
      setActionError(extractErrorMessage(err, 'Could not resume subscription.'));
    }
  };

  const handleCancel = async (id: string) => {
    setActionNotice(null);
    setActionError(null);
    try {
      await cancelMutation.mutateAsync({ subscriptionId: id });
      setActionNotice('Subscription cancelled.');
    } catch (err) {
      setActionError(extractErrorMessage(err, 'Could not cancel subscription.'));
    }
  };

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

      {actionNotice ? (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
          {actionNotice}
        </div>
      ) : null}

      {actionError ? (
        <div className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-2.5 text-xs font-medium text-destructive">
          {actionError}
        </div>
      ) : null}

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
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-3.5 first:pt-0 last:pb-0"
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

                <div className="flex flex-wrap items-center gap-2">
                  {typeof sub.priceAmount === 'number' ? (
                    <div className="mr-2 text-left sm:text-right">
                      <span className="text-base font-bold font-heading text-foreground">
                        {formatCurrency(sub.priceAmount / 100, sub.currency)}
                      </span>
                      {sub.billingInterval ? (
                        <span className="text-xs text-muted-foreground">
                          {' '}/ {sub.billingInterval}
                        </span>
                      ) : null}
                    </div>
                  ) : null}

                  {sub.status === 'active' ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-7 gap-1 text-xs"
                      disabled={isMutating}
                      onClick={() => void handlePause(sub.id)}
                    >
                      <Pause className="size-3" />
                      Pause
                    </Button>
                  ) : null}

                  {sub.status === 'paused' ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-7 gap-1 text-xs"
                      disabled={isMutating}
                      onClick={() => void handleResume(sub.id)}
                    >
                      <Play className="size-3" />
                      Resume
                    </Button>
                  ) : null}

                  {sub.status !== 'cancelled' ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-7 gap-1 text-xs text-muted-foreground hover:text-destructive"
                      disabled={isMutating}
                      onClick={() => void handleCancel(sub.id)}
                    >
                      <XCircle className="size-3" />
                      Cancel
                    </Button>
                  ) : null}
                </div>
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

                <div className="flex items-center gap-2 self-end sm:self-auto">
                  <span className="text-xs font-semibold font-mono text-foreground mr-1">
                    {formatCurrency(inv.amount, inv.currency)}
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
                      Receipt
                    </a>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
