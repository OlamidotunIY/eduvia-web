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
import { cn } from '@/shared/lib/utils';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/ui/dialog';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import {
  useOrgWalletQuery,
  useRequestOrgPayoutMutation,
  useUpsertOrgPayoutProfileMutation,
  type OrgPayoutMethod,
} from '../../application';

const WITHDRAWAL_METHODS: Array<{ value: OrgPayoutMethod; label: string }> = [
  { value: 'bank_transfer', label: 'Bank Transfer' },
  { value: 'wise', label: 'Wise' },
  { value: 'paypal', label: 'PayPal' },
  { value: 'interac', label: 'Interac e-Transfer' },
  { value: 'mobile_money', label: 'Mobile Money' },
];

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
  const saveProfileMutation = useUpsertOrgPayoutProfileMutation(organizationId);

  const [activeTab, setActiveTab] = useState<'payouts' | 'escrow' | 'ledger'>(
    'payouts',
  );
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [withdrawAmountInput, setWithdrawAmountInput] = useState('');
  const [useDifferentMethod, setUseDifferentMethod] = useState(false);
  const [method, setMethod] = useState<OrgPayoutMethod>('bank_transfer');
  const [country, setCountry] = useState('US');
  const [accountHolderName, setAccountHolderName] = useState('');
  const [bankName, setBankName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [routingCode, setRoutingCode] = useState('');
  const [swiftBic, setSwiftBic] = useState('');
  const [payoutEmail, setPayoutEmail] = useState('');
  const [dialogError, setDialogError] = useState<string | null>(null);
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
  const hasSavedMethod = Boolean(profile?.isConfigured);
  const showNewMethodForm = !hasSavedMethod || useDifferentMethod;
  const isSubmittingWithdrawal =
    saveProfileMutation.isPending || requestPayoutMutation.isPending;

  const openWithdrawDialog = () => {
    setDialogError(null);
    setWithdrawAmountInput(
      primaryBalance.availableMinor > 0
        ? (primaryBalance.availableMinor / 100).toFixed(2)
        : '',
    );
    setUseDifferentMethod(!hasSavedMethod);
    if (profile?.country) setCountry(profile.country);
    if (profile?.accountHolderName) setAccountHolderName(profile.accountHolderName);
    setWithdrawOpen(true);
  };

  const handleSubmitWithdrawal = async (e: React.FormEvent) => {
    e.preventDefault();
    setDialogError(null);
    setStatusMessage(null);
    setErrorMessage(null);

    const parsed = withdrawAmountInput.trim()
      ? Math.round(Number(withdrawAmountInput) * 100)
      : primaryBalance.availableMinor;

    if (!Number.isFinite(parsed) || parsed < minimumPayoutMinor) {
      setDialogError(
        `Minimum withdrawal is ${formatMoney(minimumPayoutMinor, primaryCurrency)}.`,
      );
      return;
    }

    if (parsed > primaryBalance.availableMinor) {
      setDialogError(
        `Requested amount exceeds your available balance of ${formatMoney(primaryBalance.availableMinor, primaryCurrency)}.`,
      );
      return;
    }

    try {
      if (showNewMethodForm) {
        const needsEmail =
          method === 'paypal' || method === 'wise' || method === 'interac';
        if (!accountHolderName.trim()) {
          setDialogError('Enter the account holder name.');
          return;
        }
        if (needsEmail && !payoutEmail.trim()) {
          setDialogError(`Enter your ${method.replace('_', ' ')} email address.`);
          return;
        }
        if (!needsEmail && !accountNumber.trim()) {
          setDialogError('Enter your account number or IBAN.');
          return;
        }

        await saveProfileMutation.mutateAsync({
          method,
          country: country.trim().toUpperCase() || 'US',
          currency: primaryCurrency,
          accountHolderName: accountHolderName.trim(),
          payoutEmail: payoutEmail.trim() || undefined,
          bankName: bankName.trim() || undefined,
          accountNumber: accountNumber.trim() || undefined,
          routingCode: routingCode.trim() || undefined,
          swiftBic: swiftBic.trim() || undefined,
          payoutSchedule: 'on_demand',
        });
      }

      await requestPayoutMutation.mutateAsync({
        amountMinor: parsed,
        currency: primaryCurrency,
      });

      setWithdrawOpen(false);
      setWithdrawAmountInput('');
      setStatusMessage(
        `Withdrawal request for ${formatMoney(parsed, primaryCurrency)} submitted and your payout method has been saved for future withdrawals.`,
      );
    } catch (err) {
      setDialogError(
        extractErrorMessage(err, 'Unable to submit withdrawal request.'),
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
            <h3 className="text-sm font-semibold text-foreground">
              Tuition Wallet &amp; Withdrawals
            </h3>
            <p className="text-xs text-muted-foreground">
              Parent tuition is held in billing-period escrow until month end,
              then released to your Available balance.
            </p>
          </div>
        </div>

        <Button
          type="button"
          size="sm"
          onClick={openWithdrawDialog}
          className="h-8 gap-1.5 text-xs"
        >
          <ArrowUpRight className="size-3.5" />
          <span>Withdraw Funds</span>
        </Button>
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

      {/* Withdraw Funds Dialog */}
      <Dialog open={withdrawOpen} onOpenChange={setWithdrawOpen}>
        <DialogContent className="sm:max-w-lg max-h-[90dvh] overflow-y-auto bg-background text-foreground">
          <DialogHeader>
            <DialogTitle className="font-heading text-lg font-bold">
              Withdraw Funds
            </DialogTitle>
            <DialogDescription className="text-xs">
              Available balance:{' '}
              <strong className="text-foreground">
                {formatMoney(primaryBalance.availableMinor, primaryCurrency)}
              </strong>{' '}
              (minimum {formatMoney(minimumPayoutMinor, primaryCurrency)})
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={(e) => void handleSubmitWithdrawal(e)} className="space-y-4">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="withdraw-amount" className="text-xs font-medium">
                  Withdrawal Amount ({primaryCurrency})
                </Label>
                {primaryBalance.availableMinor > 0 ? (
                  <button
                    type="button"
                    onClick={() =>
                      setWithdrawAmountInput(
                        (primaryBalance.availableMinor / 100).toFixed(2),
                      )
                    }
                    className="text-[11px] font-medium text-primary hover:underline cursor-pointer"
                  >
                    Use max
                  </button>
                ) : null}
              </div>
              <Input
                id="withdraw-amount"
                type="number"
                min={minimumPayoutMinor / 100}
                step="0.01"
                value={withdrawAmountInput}
                onChange={(e) => setWithdrawAmountInput(e.target.value)}
                placeholder={(primaryBalance.availableMinor / 100).toFixed(2)}
                className="h-9 text-sm"
                required
              />
            </div>

            {hasSavedMethod ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-medium">Withdrawal Method</Label>
                  <button
                    type="button"
                    onClick={() => setUseDifferentMethod((prev) => !prev)}
                    className="text-[11px] font-medium text-primary hover:underline cursor-pointer"
                  >
                    {useDifferentMethod
                      ? 'Use saved method'
                      : 'Use a different method'}
                  </button>
                </div>

                {!useDifferentMethod && profile ? (
                  <div className="rounded-xl border border-primary/40 bg-primary/5 p-3.5 flex items-center gap-3 text-xs">
                    <div className="flex size-8 items-center justify-center rounded-lg bg-primary/15 text-primary shrink-0">
                      <Landmark className="size-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-foreground capitalize">
                        {profile.method.replace('_', ' ')} · {profile.accountHolderName}
                      </p>
                      <p className="text-muted-foreground truncate">
                        {profile.bankName
                          ? `${profile.bankName} ${profile.accountNumberMasked ?? ''}`
                          : profile.payoutEmail ?? profile.accountNumberMasked ?? ''}
                      </p>
                    </div>
                    <CheckCircle2 className="size-4 text-primary shrink-0" />
                  </div>
                ) : null}
              </div>
            ) : null}

            {showNewMethodForm ? (
              <div className="space-y-3 rounded-xl border border-border/70 bg-muted/20 p-3.5">
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">Select Method</Label>
                  <div className="flex flex-wrap gap-1.5">
                    {WITHDRAWAL_METHODS.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setMethod(opt.value)}
                        className={cn(
                          'rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                          method === opt.value
                            ? 'border-primary bg-primary/12 text-primary'
                            : 'border-border bg-background text-muted-foreground hover:text-foreground',
                        )}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label htmlFor="wd-holder" className="text-xs">
                      Account Holder Name
                    </Label>
                    <Input
                      id="wd-holder"
                      value={accountHolderName}
                      onChange={(e) => setAccountHolderName(e.target.value)}
                      placeholder="Full legal or academy name"
                      className="h-9 text-xs bg-background"
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="wd-country" className="text-xs">
                      Country Code
                    </Label>
                    <Input
                      id="wd-country"
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                      placeholder="US, CA, GB, NG..."
                      maxLength={2}
                      className="h-9 text-xs uppercase bg-background"
                      required
                    />
                  </div>
                </div>

                {method === 'paypal' || method === 'wise' || method === 'interac' ? (
                  <div className="space-y-1">
                    <Label htmlFor="wd-email" className="text-xs">
                      {method === 'paypal'
                        ? 'PayPal Email'
                        : method === 'wise'
                          ? 'Wise Account Email'
                          : 'Interac e-Transfer Email'}
                    </Label>
                    <Input
                      id="wd-email"
                      type="email"
                      value={payoutEmail}
                      onChange={(e) => setPayoutEmail(e.target.value)}
                      placeholder="finance@youracademy.com"
                      className="h-9 text-xs bg-background"
                      required
                    />
                  </div>
                ) : (
                  <>
                    <div className="space-y-1">
                      <Label htmlFor="wd-bank" className="text-xs">
                        {method === 'mobile_money'
                          ? 'Mobile Money Provider'
                          : 'Bank Name'}
                      </Label>
                      <Input
                        id="wd-bank"
                        value={bankName}
                        onChange={(e) => setBankName(e.target.value)}
                        placeholder={
                          method === 'mobile_money'
                            ? 'e.g. M-Pesa, MTN MoMo'
                            : 'e.g. Chase, TD, GTBank'
                        }
                        className="h-9 text-xs bg-background"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <Label htmlFor="wd-acct" className="text-xs">
                          {method === 'mobile_money'
                            ? 'Phone / Wallet Number'
                            : 'Account Number / IBAN'}
                        </Label>
                        <Input
                          id="wd-acct"
                          value={accountNumber}
                          onChange={(e) => setAccountNumber(e.target.value)}
                          placeholder="Account number"
                          className="h-9 text-xs bg-background"
                          required
                        />
                      </div>
                      <div className="space-y-1">
                        <Label htmlFor="wd-routing" className="text-xs">
                          Routing / Sort Code (Optional)
                        </Label>
                        <Input
                          id="wd-routing"
                          value={routingCode}
                          onChange={(e) => setRoutingCode(e.target.value)}
                          placeholder="Routing or transit code"
                          className="h-9 text-xs bg-background"
                        />
                      </div>
                    </div>
                    {method === 'bank_transfer' ? (
                      <div className="space-y-1">
                        <Label htmlFor="wd-swift" className="text-xs">
                          SWIFT / BIC (Optional for international wires)
                        </Label>
                        <Input
                          id="wd-swift"
                          value={swiftBic}
                          onChange={(e) => setSwiftBic(e.target.value)}
                          placeholder="SWIFT / BIC"
                          className="h-9 text-xs bg-background"
                        />
                      </div>
                    ) : null}
                  </>
                )}

                <p className="text-[11px] text-muted-foreground">
                  This withdrawal method will be saved securely so you can select
                  it in one click next time.
                </p>
              </div>
            ) : null}

            {dialogError ? (
              <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                <AlertCircle className="mt-0.5 size-3.5 shrink-0" />
                <span>{dialogError}</span>
              </div>
            ) : null}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setWithdrawOpen(false)}
                disabled={isSubmittingWithdrawal}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={
                  isSubmittingWithdrawal ||
                  primaryBalance.availableMinor < minimumPayoutMinor
                }
                className="gap-1.5"
              >
                {isSubmittingWithdrawal ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <ArrowUpRight className="size-3.5" />
                )}
                <span>Confirm Withdrawal</span>
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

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
