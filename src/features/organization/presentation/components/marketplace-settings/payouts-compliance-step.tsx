import {
  ArrowLeft,
  Building2,
  Check,
  CheckCircle2,
  Landmark,
  Loader2,
  Wallet,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  useOrgPayoutProfileQuery,
  useUpsertOrgPayoutProfileMutation,
  type OrgPayoutMethod,
  type OrgPayoutProfile,
  type OrgPayoutSchedule,
} from '@/features/billing';
import { extractErrorMessage } from '@/shared/lib/errors';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/ui/select';

interface PayoutsComplianceStepProps {
  organizationId: string;
  canManageMarketplace: boolean;
  onStatusChange: (status: string | null, error: string | null) => void;
}

const PAYOUT_METHOD_OPTIONS: Array<{
  value: OrgPayoutMethod;
  label: string;
  hint: string;
}> = [
  {
    value: 'bank_transfer',
    label: 'Bank Transfer (EFT / ACH / IBAN / NUBAN)',
    hint: 'Direct deposit into your organization bank account',
  },
  {
    value: 'wise',
    label: 'Wise (TransferWise)',
    hint: 'Fast low-fee international payouts via email',
  },
  {
    value: 'interac',
    label: 'Interac e-Transfer (Canada)',
    hint: 'Instant Canadian CAD transfer via email',
  },
  {
    value: 'paypal',
    label: 'PayPal',
    hint: 'Receive payouts directly to your PayPal email',
  },
  {
    value: 'mobile_money',
    label: 'Mobile Money',
    hint: 'Receive local payouts via registered mobile wallet',
  },
];

const CURRENCY_OPTIONS = ['USD', 'CAD', 'GBP', 'EUR', 'NGN', 'GHS', 'KES', 'AUD'];

const COUNTRY_OPTIONS: Array<{ code: string; name: string }> = [
  { code: 'CA', name: 'Canada' },
  { code: 'US', name: 'United States' },
  { code: 'GB', name: 'United Kingdom' },
  { code: 'NG', name: 'Nigeria' },
  { code: 'GH', name: 'Ghana' },
  { code: 'KE', name: 'Kenya' },
  { code: 'ZA', name: 'South Africa' },
  { code: 'AU', name: 'Australia' },
  { code: 'IE', name: 'Ireland' },
  { code: 'DE', name: 'Germany' },
  { code: 'FR', name: 'France' },
  { code: 'IN', name: 'India' },
];

export function PayoutsComplianceStep({
  organizationId,
  canManageMarketplace,
  onStatusChange,
}: PayoutsComplianceStepProps) {
  const profileQuery = useOrgPayoutProfileQuery(organizationId);

  if (profileQuery.isLoading) {
    return (
      <div className="flex flex-1 min-h-full w-full items-center justify-center">
        <div className="flex flex-col items-center gap-2.5 text-sm text-muted-foreground">
          <Loader2 className="size-6 animate-spin text-primary" />
          <span>Loading payout details…</span>
        </div>
      </div>
    );
  }

  const profile = profileQuery.data;
  const formKey = `${organizationId}:${profile?.updatedAt ?? 'new'}:${profile?.method ?? 'bank'}`;

  return (
    <PayoutsProfileForm
      key={formKey}
      organizationId={organizationId}
      profile={profile}
      canManageMarketplace={canManageMarketplace}
      onStatusChange={onStatusChange}
    />
  );
}

interface PayoutsProfileFormProps {
  organizationId: string;
  profile?: OrgPayoutProfile;
  canManageMarketplace: boolean;
  onStatusChange: (status: string | null, error: string | null) => void;
}

function PayoutsProfileForm({
  organizationId,
  profile,
  canManageMarketplace,
  onStatusChange,
}: PayoutsProfileFormProps) {
  const saveMutation = useUpsertOrgPayoutProfileMutation(organizationId);

  const [method, setMethod] = useState<OrgPayoutMethod>(
    profile?.method ?? 'bank_transfer',
  );
  const [country, setCountry] = useState(profile?.country || 'CA');
  const [currency, setCurrency] = useState(profile?.currency || 'CAD');
  const [accountHolderName, setAccountHolderName] = useState(
    profile?.accountHolderName || '',
  );
  const [payoutEmail, setPayoutEmail] = useState(profile?.payoutEmail || '');
  const [bankName, setBankName] = useState(profile?.bankName || '');
  const [accountNumber, setAccountNumber] = useState('');
  const [routingCode, setRoutingCode] = useState('');
  const [swiftBic, setSwiftBic] = useState('');
  const [payoutSchedule, setPayoutSchedule] = useState<OrgPayoutSchedule>(
    profile?.payoutSchedule || 'on_demand',
  );

  const isBank = method === 'bank_transfer';
  const isEmailMethod =
    method === 'paypal' || method === 'wise' || method === 'interac';

  const handleSave = async () => {
    onStatusChange(null, null);

    if (!accountHolderName.trim()) {
      onStatusChange(null, 'Account holder name is required.');
      return;
    }
    if (isEmailMethod && !payoutEmail.trim()) {
      onStatusChange(
        null,
        'Enter the email address for your payout account.',
      );
      return;
    }
    if (
      isBank &&
      (!bankName.trim() || (!accountNumber.trim() && !profile?.accountNumberMasked))
    ) {
      onStatusChange(
        null,
        'Enter your bank name and account number / IBAN.',
      );
      return;
    }

    try {
      await saveMutation.mutateAsync({
        method,
        country,
        currency,
        accountHolderName: accountHolderName.trim(),
        payoutEmail: payoutEmail.trim() || undefined,
        bankName: bankName.trim() || undefined,
        accountNumber: accountNumber.trim() || undefined,
        routingCode: routingCode.trim() || undefined,
        swiftBic: swiftBic.trim() || undefined,
        payoutSchedule,
      });
      setAccountNumber('');
      setRoutingCode('');
      setSwiftBic('');
      onStatusChange('Payout details saved.', null);
    } catch (err) {
      onStatusChange(
        null,
        extractErrorMessage(err, 'Failed to save payout details.'),
      );
    }
  };

  return (
    <div className="flex flex-1 flex-col justify-between gap-8 pb-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
        {/* Left Column: Method & Schedule */}
        <div className="space-y-5">
          <div className="rounded-2xl bg-secondary/55 dark:bg-secondary/35 p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Wallet className="size-4 text-primary" />
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Payout Method <span className="text-destructive">*</span>
                </span>
              </div>
              {profile?.isConfigured ? (
                <Badge className="gap-1 bg-emerald-600/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30 text-[10px]">
                  <CheckCircle2 className="size-3" />
                  Saved
                </Badge>
              ) : (
                <Badge variant="outline" className="text-[10px]">
                  Optional to publish
                </Badge>
              )}
            </div>

            <div className="space-y-3">
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground">
                  How should Eduvia send your payouts?
                </Label>
                <Select
                  value={method}
                  disabled={!canManageMarketplace}
                  onValueChange={(val) => setMethod(val as OrgPayoutMethod)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PAYOUT_METHOD_OPTIONS.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground">
                    Payout Country
                  </Label>
                  <Select
                    value={country}
                    disabled={!canManageMarketplace}
                    onValueChange={setCountry}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {COUNTRY_OPTIONS.map((c) => (
                        <SelectItem key={c.code} value={c.code}>
                          {c.name} ({c.code})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground">
                    Preferred Currency
                  </Label>
                  <Select
                    value={currency}
                    disabled={!canManageMarketplace}
                    onValueChange={setCurrency}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CURRENCY_OPTIONS.map((cur) => (
                        <SelectItem key={cur} value={cur}>
                          {cur}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-secondary/55 dark:bg-secondary/35 p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Building2 className="size-4 text-primary" />
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Payout Schedule
              </span>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">
                Release Timing
              </Label>
              <Select
                value={payoutSchedule}
                disabled={!canManageMarketplace}
                onValueChange={(val) =>
                  setPayoutSchedule(val as OrgPayoutSchedule)
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="on_demand">
                    On-Demand (Withdraw anytime after month-end release)
                  </SelectItem>
                  <SelectItem value="monthly">
                    Monthly Batch (Processed at month end)
                  </SelectItem>
                </SelectContent>
              </Select>
              <p className="text-[11px] text-muted-foreground pt-1">
                Tuition is held in escrow until the billing month completes,
                then released to your Available balance (minimum withdrawal $
                {((profile?.minimumPayoutMinor ?? 2500) / 100).toFixed(2)}).
              </p>
            </div>
          </div>
        </div>

        {/* Right Column: Destination Account */}
        <div className="rounded-2xl bg-secondary/55 dark:bg-secondary/35 p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Landmark className="size-4 text-primary" />
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Destination Account <span className="text-destructive">*</span>
            </span>
          </div>

          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">
                Account Holder / Legal Name
              </Label>
              <Input
                value={accountHolderName}
                disabled={!canManageMarketplace}
                onChange={(e) => setAccountHolderName(e.target.value)}
                placeholder="Organization or account holder name"
              />
            </div>

            {isEmailMethod ? (
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground">
                  Payout Email Address
                </Label>
                <Input
                  type="email"
                  value={payoutEmail}
                  disabled={!canManageMarketplace}
                  onChange={(e) => setPayoutEmail(e.target.value)}
                  placeholder="payouts@organization.com"
                />
              </div>
            ) : null}

            {isBank ? (
              <>
                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground">
                    Bank Name
                  </Label>
                  <Input
                    value={bankName}
                    disabled={!canManageMarketplace}
                    onChange={(e) => setBankName(e.target.value)}
                    placeholder="e.g. Royal Bank of Canada, GTBank, Chase"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs text-muted-foreground">
                      Account Number / IBAN / NUBAN
                    </Label>
                    {profile?.accountNumberMasked ? (
                      <span className="text-[11px] font-mono text-muted-foreground">
                        Saved: {profile.accountNumberMasked}
                      </span>
                    ) : null}
                  </div>
                  <Input
                    value={accountNumber}
                    disabled={!canManageMarketplace}
                    onChange={(e) => setAccountNumber(e.target.value)}
                    placeholder={
                      profile?.accountNumberMasked
                        ? 'Leave blank to keep saved account number'
                        : 'Enter account number or IBAN'
                    }
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs text-muted-foreground">
                      Routing / Transit / Sort Code
                    </Label>
                    <Input
                      value={routingCode}
                      disabled={!canManageMarketplace}
                      onChange={(e) => setRoutingCode(e.target.value)}
                      placeholder={
                        profile?.routingCodeMasked
                          ? `Saved: ${profile.routingCodeMasked}`
                          : 'Optional for IBAN/NUBAN'
                      }
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs text-muted-foreground">
                      SWIFT / BIC (Optional)
                    </Label>
                    <Input
                      value={swiftBic}
                      disabled={!canManageMarketplace}
                      onChange={(e) => setSwiftBic(e.target.value)}
                      placeholder="For international wire"
                    />
                  </div>
                </div>
              </>
            ) : null}

            {method === 'mobile_money' ? (
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground">
                  Mobile Wallet Number / Provider
                </Label>
                <Input
                  value={accountNumber}
                  disabled={!canManageMarketplace}
                  onChange={(e) => setAccountNumber(e.target.value)}
                  placeholder="e.g. +234 800 000 0000 (OPay / M-Pesa)"
                />
              </div>
            ) : null}
          </div>

          {canManageMarketplace ? (
            <div className="flex justify-end pt-2">
              <Button
                type="button"
                size="sm"
                onClick={() => void handleSave()}
                disabled={saveMutation.isPending}
                className="gap-1.5"
              >
                {saveMutation.isPending ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <Check className="size-3.5" />
                )}
                <span>Save</span>
              </Button>
            </div>
          ) : null}
        </div>
      </div>

      <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-4">
        <Button
          type="button"
          variant="outline"
          render={<Link to="?step=recruitment" />}
          className="gap-2"
        >
          <ArrowLeft className="size-4" />
          <span>Back to Faculty Recruitment</span>
        </Button>

        {canManageMarketplace ? (
          <Button
            type="button"
            onClick={() => void handleSave()}
            disabled={saveMutation.isPending}
            className="gap-2"
          >
            {saveMutation.isPending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Check className="size-4" />
            )}
            <span>Save Payout Details</span>
          </Button>
        ) : null}
      </div>
    </div>
  );
}
