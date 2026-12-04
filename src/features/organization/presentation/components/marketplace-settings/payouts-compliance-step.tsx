import { ArrowLeft, ArrowRight, Lock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { OrgConnectOnboardingStep } from '@/features/billing';
import { Button } from '@/shared/ui/button';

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
  return (
    <div className="space-y-6 pb-8">
      <OrgConnectOnboardingStep
        organizationId={organizationId}
        canManage={canManageMarketplace}
      />

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border/40">
        <Link
          to="?step=identity"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="size-3.5" />
          <span>Back to Identity</span>
        </Link>

        <Button
          type="button"
          size="sm"
          disabled={!payoutsVerified}
          title={
            payoutsVerified
              ? undefined
              : 'Complete Stripe Connect KYC & payout verification to unlock Tuition & Enrollment'
          }
          className="h-9 text-xs gap-1.5"
          onClick={onNextStep}
        >
          {!payoutsVerified ? <Lock className="size-3.5" /> : null}
          <span>Continue to Tuition &amp; Enrollment</span>
          <ArrowRight className="size-3.5" />
        </Button>
      </div>
    </div>
  );
}
