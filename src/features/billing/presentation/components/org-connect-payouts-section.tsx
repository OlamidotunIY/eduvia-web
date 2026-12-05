import {
  AlertCircle,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Clock,
  Landmark,
  Loader2,
  Wallet,
} from 'lucide-react';
import { useState } from 'react';
import { extractErrorMessage } from '@/shared/lib/errors';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import {
  useOrgWalletQuery,
  useRequestOrgPayoutMutation,
} from '../../application';

interface OrgConnectPayoutsSectionProps {
  organizationId: string;
}

function formatMoney(amountMinor: number, currency: string): string {
  try {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency: currency.toUpperCase(),
    }).format(amountMinor / 100);
  } catch {
    return `${currency.toUpperCase()} ${(amountMinor / 100).toFixed(2)}`;
  }
}

export function OrgConnectPayoutsSection({
  organizationId,
}: OrgConnectPayoutsSectionProps) {
  const walletQuery = useOrgWalletQuery(organizationId);
  const requestPayoutMutation = useRequestOrgPayoutMutation(organizationId);

  const [activeTab, setActiveTab] = useState<'payouts' | 'escrow' | 'ledger'>(
    'payouts',
  );
  const [withdrawAmountInput, setWithdrawAmountInput] = useState('');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (walletQuery.isLoading) {
    return (
      <div className="flex items-center gap-2 py-6 text-xs text-muted-foreground">
        <Loader2 className="size-4 animate-spin text-primary" />
        <span>Loading organization wallet &amp; payouts…</span>
      </div>
    );
  }

  const wallet = walletQuery.data;
  const profile = wallet?.payoutProfile;
  const primaryCurrency =
    wallet?.balances[0]?.currency ?? profile?.currency ?? 'USD';
  const primaryBalance = wallet?.balances.find(
    (b) => b.currency === primaryCurrency,
  ) ?? {
    currency: primaryCurrency,
    escrowMinor: 0,
    estimatedOrgEscrowShareMinor: 0,
    availableMinor: 0,
    reservedMinor: 0,
    totalPaidOutMinor: 0,
  };
  const minimumPayoutMinor = wallet?.minimumPayoutMinor ?? 2500;
  const canRequestPayout =
    Boolean(profile?.isConfigured) &&
    primaryBalance.availableMinor >= minimumPayoutMinor;

  const handleRequestPayout = async () => {
    setStatusMessage(null);
    setErrorMessage(null);

    const parsed = withdrawAmountInput.trim()
      ? Math.round(Number(withdrawAmountInput) * 100)
      : primaryBalance.availableMinor;

    if (!Number.isFinite(parsed) || parsed < minimumPayoutMinor) {
      setErrorMessage(
        `Minimum withdrawal is ${formatMoney(minimumPayoutMinor, primaryCurrency)}.`,
      );
      return;
    }

    try {
      await requestPayoutMutation.mutateAsync({
        amountMinor: parsed,
        currency: primaryCurrency,
      });
      setWithdrawAmountInput('');
      setStatusMessage(
        `Payout request for ${formatMoney(parsed, primaryCurrency)} submitted.`,
      );
    } catch (err) {
      setErrorMessage(
        extractErrorMessage(err, 'Unable to submit payout request.'),
      );
    }
  };

  return (
    <div className="space-y-5 pt-2">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex size-9 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
            <Wallet className="size-4.5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-semibold text-foreground">
                Tuition Wallet &amp; Payouts
              </h3>
              {profile?.isConfigured ? (
                <Badge className="gap-1 bg-emerald-600/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30 text-[10px]">
                  <CheckCircle2 className="size-3" />
                  Destination Saved
                </Badge>
              ) : (
                <Badge variant="outline" className="text-[10px]">
                  Payout Destination Needed
                </Badge>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              Parent tuition is held in billing-period escrow until month end,
              then released to your Available balance.
            </p>
          </div>
        </div>
      </div>

      {/* Balance Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-2xl bg-secondary/55 dark:bg-secondary/35 p-4 space-y-1">
          <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
            Available to Withdraw
          </span>
          <p className="text-xl font-semibold text-foreground">
            {formatMoney(primaryBalance.availableMinor, primaryCurrency)}
          </p>
          <p className="text-[11px] text-muted-foreground">
            Min. payout {formatMoney(minimumPayoutMinor, primaryCurrency)}
          </p>
        </div>

        <div className="rounded-2xl bg-secondary/55 dark:bg-secondary/35 p-4 space-y-1">
          <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
            In Escrow (Month-End)
          </span>
          <p className="text-xl font-semibold text-foreground">
            {formatMoney(
              primaryBalance.estimatedOrgEscrowShareMinor,
              primaryCurrency,
            )}
          </p>
          <p className="text-[11px] text-muted-foreground">
            Est. net share from{' '}
            {formatMoney(primaryBalance.escrowMinor, primaryCurrency)} gross
          </p>
        </div>

        <div className="rounded-2xl bg-secondary/55 dark:bg-secondary/35 p-4 space-y-1">
          <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
            Total Paid Out
          </span>
          <p className="text-xl font-semibold text-foreground">
            {formatMoney(primaryBalance.totalPaidOutMinor, primaryCurrency)}
          </p>
          <p className="text-[11px] text-muted-foreground">
            {primaryBalance.reservedMinor > 0
              ? `${formatMoney(primaryBalance.reservedMinor, primaryCurrency)} pending disbursement`
              : 'All cleared payouts'}
          </p>
        </div>
      </div>

      {statusMessage ? (
        <div className="rounded-xl bg-emerald-500/12 px-4 py-2.5 text-xs font-medium text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
          <Check className="size-4 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      ) : null}

      {errorMessage ? (
        <div className="rounded-xl bg-destructive/12 px-4 py-2.5 text-xs font-medium text-destructive flex items-center gap-2">
          <AlertCircle className="size-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      ) : null}

      {!profile?.isConfigured ? (
        <div className="rounded-2xl bg-secondary/55 dark:bg-secondary/35 p-4 flex items-start gap-3 text-xs text-muted-foreground">
          <Landmark className="size-4 shrink-0 mt-0.5 text-primary" />
          <div className="space-y-1">
            <p className="font-medium text-foreground">
              Add your payout destination to withdraw funds
            </p>
            <p>
              Go to{' '}
              <strong className="text-foreground">
                Marketplace Settings → Step 4 (Payouts)
              </strong>{' '}
              to save your bank account, Wise, Interac, or PayPal details.
            </p>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl bg-secondary/55 dark:bg-secondary/35 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs space-y-0.5">
            <p className="font-medium text-foreground">
              Destination: {profile.accountHolderName} ({profile.method.replace('_', ' ')})
            </p>
            <p className="text-muted-foreground">
              {profile.bankName
                ? `${profile.bankName} ${profile.accountNumberMasked ?? ''}`
                : profile.payoutEmail ?? profile.accountNumberMasked ?? ''}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Input
              type="number"
              min={minimumPayoutMinor / 100}
              step="0.01"
              value={withdrawAmountInput}
              onChange={(e) => setWithdrawAmountInput(e.target.value)}
              placeholder={(primaryBalance.availableMinor / 100).toFixed(2)}
              className="w-28 h-8 text-xs"
              disabled={!canRequestPayout}
            />
            <Button
              type="button"
              size="sm"
              disabled={!canRequestPayout || requestPayoutMutation.isPending}
              onClick={() => void handleRequestPayout()}
              className="gap-1.5"
            >
              {requestPayoutMutation.isPending ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <ArrowUpRight className="size-3.5" />
              )}
              <span>Request Payout</span>
            </Button>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="space-y-3">
        <div className="inline-flex items-center rounded-lg bg-secondary/60 p-1">
          {(
            [
              { id: 'payouts', label: 'Payout Requests' },
              { id: 'escrow', label: 'Escrow Holds' },
              { id: 'ledger', label: 'Ledger History' },
            ] as const
          ).map((tab) => (
            <Button
              key={tab.id}
              type="button"
              size="sm"
              variant={activeTab === tab.id ? 'secondary' : 'ghost'}
              onClick={() => setActiveTab(tab.id)}
              className="h-7 text-xs"
            >
              {tab.label}
            </Button>
          ))}
        </div>

        {activeTab === 'payouts' ? (
          <div className="space-y-2">
            {(wallet?.payoutRequests ?? []).length === 0 ? (
              <p className="text-xs text-muted-foreground py-4">
                No payout requests yet.
              </p>
            ) : (
              wallet?.payoutRequests.map((req) => (
                <div
                  key={req.id}
                  className="rounded-xl bg-secondary/45 px-4 py-3 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="space-y-0.5">
                    <p className="font-medium text-foreground">
                      {formatMoney(req.amountMinor, req.currency)} ·{' '}
                      {req.method.replace('_', ' ')}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {new Date(req.createdAt).toLocaleDateString()}
                      {req.externalReference
                        ? ` · Ref: ${req.externalReference}`
                        : ''}
                      {req.failureReason ? ` · ${req.failureReason}` : ''}
                    </p>
                  </div>
                  <Badge variant="outline" className="capitalize text-[10px]">
                    {req.status}
                  </Badge>
                </div>
              ))
            )}
          </div>
        ) : activeTab === 'escrow' ? (
          <div className="space-y-2">
            {(wallet?.escrowHolds ?? []).length === 0 ? (
              <p className="text-xs text-muted-foreground py-4">
                No tuition escrow holds yet.
              </p>
            ) : (
              wallet?.escrowHolds.map((hold) => (
                <div
                  key={hold.id}
                  className="rounded-xl bg-secondary/45 px-4 py-3 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="space-y-0.5">
                    <p className="font-medium text-foreground">
                      {formatMoney(hold.grossAmountMinor, hold.currency)} gross
                      {hold.refundedAmountMinor > 0
                        ? ` (${formatMoney(hold.refundedAmountMinor, hold.currency)} refunded)`
                        : ''}
                    </p>
                    <p className="text-[11px] text-muted-foreground flex items-center gap-1">
                      <Clock className="size-3" />
                      <span>
                        Releases {new Date(hold.periodEnd).toLocaleDateString()}
                      </span>
                    </p>
                  </div>
                  <Badge variant="outline" className="capitalize text-[10px]">
                    {hold.status.replace('_', ' ')}
                  </Badge>
                </div>
              ))
            )}
          </div>
        ) : (
          <div className="space-y-2">
            {(wallet?.recentJournals ?? []).length === 0 ? (
              <p className="text-xs text-muted-foreground py-4">
                No ledger entries yet.
              </p>
            ) : (
              wallet?.recentJournals.map((j) => (
                <div
                  key={j.id}
                  className="rounded-xl bg-secondary/45 px-4 py-3 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="space-y-0.5">
                    <p className="font-medium text-foreground">
                      {j.description}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {j.journalType.replace(/_/g, ' ')} ·{' '}
                      {new Date(j.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <span className="font-mono font-medium text-foreground">
                    {formatMoney(j.amountMinor, j.currency)}
                  </span>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
