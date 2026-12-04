import { ArrowLeft, ArrowRight, Loader2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useOrgSubscriptionPlansQuery } from '@/features/billing';
import { useOrganizationSubjectsQuery } from '@/features/subject';
import { Button } from '@/shared/ui/button';
import { DefaultTuitionPlanCard } from './default-tuition-plan-card';
import { MarketplaceListingStatusCard } from './marketplace-listing-status-card';
import { SubjectTuitionOverridesCard } from './subject-tuition-overrides-card';

interface TuitionEnrollmentStepProps {
  organizationId: string;
  marketplaceListed: boolean;
  identityComplete: boolean;
  payoutsVerified: boolean;
  canManageMarketplace: boolean;
  onStatusChange: (status: string | null, error: string | null) => void;
  onNextStep: () => void;
}

export function TuitionEnrollmentStep({
  organizationId,
  marketplaceListed,
  identityComplete,
  payoutsVerified,
  canManageMarketplace,
  onStatusChange,
  onNextStep,
}: TuitionEnrollmentStepProps) {
  const plansQuery = useOrgSubscriptionPlansQuery(organizationId, false);
  const subjectsQuery = useOrganizationSubjectsQuery(organizationId);

  if (plansQuery.isLoading) {
    return (
      <div className="flex flex-1 min-h-full w-full items-center justify-center">
        <div className="flex flex-col items-center gap-2.5 text-sm text-muted-foreground">
          <Loader2 className="size-6 animate-spin text-primary" />
          <span>Loading tuition plans…</span>
        </div>
      </div>
    );
  }

  const allPlans = plansQuery.data ?? [];
  const defaultPlan =
    allPlans.find((p) => p.appliesToAllSubjects && p.isActive) ??
    allPlans.find((p) => p.appliesToAllSubjects) ??
    null;
  const overridePlans = allPlans.filter((p) => !p.appliesToAllSubjects);
  const hasActivePlan = allPlans.some((p) => p.isActive);

  const subjects = (subjectsQuery.data ?? []).map((s) => ({
    id: s.id,
    name: s.name,
  }));

  return (
    <div className="flex flex-1 flex-col justify-between gap-8 pb-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
        <div className="space-y-5">
          <DefaultTuitionPlanCard
            organizationId={organizationId}
            defaultPlan={defaultPlan}
            canEdit={canManageMarketplace}
            onStatusChange={onStatusChange}
          />
          <MarketplaceListingStatusCard
            organizationId={organizationId}
            marketplaceListed={marketplaceListed}
            identityComplete={identityComplete}
            payoutsVerified={payoutsVerified}
            hasActivePlan={hasActivePlan}
            canEdit={canManageMarketplace}
            onStatusChange={onStatusChange}
          />
        </div>

        <SubjectTuitionOverridesCard
          organizationId={organizationId}
          overridePlans={overridePlans}
          subjects={subjects}
          canEdit={canManageMarketplace}
          onStatusChange={onStatusChange}
        />
      </div>

      <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-4">
        <Button
          type="button"
          variant="outline"
          render={<Link to="?step=payouts" />}
          className="gap-2"
        >
          <ArrowLeft className="size-4" />
          <span>Back to Payouts &amp; Compliance</span>
        </Button>

        <Button
          type="button"
          disabled={!(hasActivePlan && marketplaceListed)}
          title={
            hasActivePlan && marketplaceListed
              ? undefined
              : 'Configure at least 1 active tuition plan and publish your Marketplace listing to continue'
          }
          className="gap-2"
          onClick={onNextStep}
        >
          <span>Continue to Faculty Recruitment</span>
          <ArrowRight className="size-4" />
        </Button>
      </div>
    </div>
  );
}
