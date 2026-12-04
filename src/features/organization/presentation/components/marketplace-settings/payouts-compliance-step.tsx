import { ArrowLeft, ArrowRight, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useConnectStatusQuery } from '@/features/billing';
import { Button } from '@/shared/ui/button';
import { PayoutAccountStatusCard } from './payout-account-status-card';
import { PayoutVerificationFormCard } from './payout-verification-form-card';

interface PayoutsComplianceStepProps {
  organizationId: string;
  payoutsVerified: boolean;
  canManageMarketplace: boolean;
  onNextStep: () => void;
}

export function PayoutsComplianceStep({
  organizationId,
  payoutsVerified,
  canManageMarketplace,
  onNextStep,
}: PayoutsComplianceStepProps) {
  const connectQuery = useConnectStatusQuery(organizationId);
  const [isVerifying, setIsVerifying] = useState(false);

  if (connectQuery.isLoading) {
    return (
      <div className="flex flex-1 min-h-full w-full items-center justify-center">
        <div className="flex flex-col items-center gap-2.5 text-sm text-muted-foreground">
          <Loader2 className="size-6 animate-spin text-primary" />
          <span>Checking payout verification status…</span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col justify-between gap-8 pb-6">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 items-start">
        <PayoutAccountStatusCard
          organizationId={organizationId}
          canManage={canManageMarketplace}
          isVerifying={isVerifying}
          onStartVerification={() => setIsVerifying(true)}
        />

        <PayoutVerificationFormCard
          organizationId={organizationId}
          isVerified={payoutsVerified}
          isVerifying={isVerifying}
          onVerificationExit={() => setIsVerifying(false)}
        />
      </div>

      <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-4">
        <Button
          type="button"
          variant="outline"
          render={<Link to="?step=identity" />}
          className="gap-2"
        >
          <ArrowLeft className="size-4" />
          <span>Back to Identity</span>
        </Button>

        <Button
          type="button"
          disabled={!payoutsVerified}
          title={
            payoutsVerified
              ? undefined
              : 'Complete payout verification to continue to Tuition & Enrollment'
          }
          className="gap-2"
          onClick={onNextStep}
        >
          <span>Continue to Tuition &amp; Enrollment</span>
          <ArrowRight className="size-4" />
        </Button>
      </div>
    </div>
  );
}
