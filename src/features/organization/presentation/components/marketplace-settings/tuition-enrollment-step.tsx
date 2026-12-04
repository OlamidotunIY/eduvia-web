import { ArrowLeft, ArrowRight, Loader2, Lock } from 'lucide-react';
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
      <div className="flex items-center gap-2 py-10 text-xs text-muted-foreground">
        <Loader2 className="size-4 animate-spin text-primary" />
        <span>Loading tuition plans…</span>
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
    <div className="space-y-6 pb-8">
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

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border/40">
        <Link
          to="?step=payouts"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="size-3.5" />
          <span>Back to Payouts &amp; Compliance</span>
        </Link>

        <Button
          type="button"
          size="sm"
          disabled={!(hasActivePlan && marketplaceListed)}
          title={
            hasActivePlan && marketplaceListed
              ? undefined
              : 'Configure at least 1 active tuition plan and publish your Marketplace listing to unlock Faculty Recruitment'
          }
          className="h-9 text-xs gap-1.5"
          onClick={onNextStep}
        >
          {!(hasActivePlan && marketplaceListed) ? (
            <Lock className="size-3.5" />
          ) : null}
          <span>Continue to Faculty Recruitment</span>
          <ArrowRight className="size-3.5" />
        </Button>
      </div>
    </div>
  );
}
