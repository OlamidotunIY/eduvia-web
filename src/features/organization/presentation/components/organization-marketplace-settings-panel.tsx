import { AlertCircle, Check, Loader2, ShieldAlert } from 'lucide-react';
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  useConnectStatusQuery,
  useOrgSubscriptionPlansQuery,
} from '@/features/billing';
import { sessionStore } from '@/shared/store';
import { stripRichTextToPlainText } from '@/shared/ui/rich-text-editor';
import {
  useOrganizationPublicProfileQuery,
  useTeacherApplicationSettingsQuery,
} from '../../application';
import {
  FacultyRecruitmentStep,
  IdentityStep,
  MarketplaceStepBreadcrumbs,
  PayoutsComplianceStep,
  TuitionEnrollmentStep,
  type MarketplaceSettingsStep,
} from './marketplace-settings';

export function OrganizationMarketplaceSettingsPanel() {
  const currentUser = sessionStore((state) => state.currentUser);
  const activeOrg = currentUser?.activeOrganization;
  const organizationId = activeOrg?.id;
  const slug = activeOrg?.slug;
  const permissions = activeOrg?.permissions ?? [];

  const canUpdateProfile = permissions.includes('organization:update');
  const canManageMarketplace =
    permissions.includes('organization:marketplace:manage') ||
    permissions.includes('applications:review');

  const [searchParams, setSearchParams] = useSearchParams();
  const profileQuery = useOrganizationPublicProfileQuery(slug);
  const appSettingsQuery = useTeacherApplicationSettingsQuery(organizationId);
  const connectQuery = useConnectStatusQuery(organizationId);
  const plansQuery = useOrgSubscriptionPlansQuery(organizationId, false);

  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!activeOrg || !organizationId) {
    return (
      <div className="flex flex-1 min-h-full items-center justify-center">
        <div className="rounded-2xl bg-secondary/50 p-6 text-sm text-muted-foreground">
          Select or create an organization to configure your marketplace
          settings.
        </div>
      </div>
    );
  }

  const isLoading = appSettingsQuery.isLoading || profileQuery.isLoading;

  if (isLoading) {
    return (
      <div className="flex flex-1 min-h-full w-full items-center justify-center">
        <div className="flex flex-col items-center gap-2.5 text-sm text-muted-foreground">
          <Loader2 className="size-6 animate-spin text-primary" />
          <span>Loading marketplace settings…</span>
        </div>
      </div>
    );
  }

  const profile = profileQuery.data;
  const settings = appSettingsQuery.data;
  const setupStatus = settings?.setupStatus;

  const acceptingTeachers =
    settings?.acceptingTeachers ?? profile?.acceptingTeachers ?? false;
  const marketplaceListed =
    settings?.marketplaceListed ?? profile?.marketplaceListed ?? false;
  const savedHiringSubjectIds = settings?.acceptingTeachersFor ?? [];

  // Step 1: Identity (6 required fields)
  const hasNameReady = setupStatus
    ? setupStatus.hasName
    : Boolean((profile?.name ?? activeOrg.name ?? '').trim().length >= 2);
  const hasCountriesReady = Boolean(
    (profile?.supportedCountries?.length ?? 0) > 0,
  );
  const hasDescReady =
    stripRichTextToPlainText(profile?.description ?? '').length >= 20;
  const hasImageReady = setupStatus
    ? setupStatus.hasCoverImage
    : Boolean(profile?.coverImageUrl);
  const hasEmailReady = Boolean(profile?.publicContactEmail?.trim());
  const hasFaqsReady = (profile?.marketplaceFaqs?.length ?? 0) >= 1;

  const identityDoneCount = [
    hasNameReady,
    hasCountriesReady,
    hasDescReady,
    hasImageReady,
    hasEmailReady,
    hasFaqsReady,
  ].filter(Boolean).length;
  const identityComplete = identityDoneCount === 6;

  // Step 2: Payouts & Compliance (1 required field)
  const payoutsVerified = Boolean(
    connectQuery.data?.chargesEnabled && connectQuery.data?.payoutsEnabled,
  );
  const payoutsDoneCount = payoutsVerified ? 1 : 0;
  const payoutsComplete = payoutsVerified;

  // Step 3: Tuition & Enrollment (2 required items)
  const hasActivePlan = (plansQuery.data ?? []).some((p) => p.isActive);
  const tuitionDoneCount =
    (hasActivePlan ? 1 : 0) + (marketplaceListed ? 1 : 0);
  const tuitionComplete = hasActivePlan && marketplaceListed;

  // Step 4: Faculty Recruitment (2 required items)
  const recruitmentDoneCount =
    (acceptingTeachers ? 1 : 0) + (savedHiringSubjectIds.length > 0 ? 1 : 0);
  const recruitmentComplete =
    acceptingTeachers && savedHiringSubjectIds.length > 0;

  // Strict sequential unlocking
  const payoutsUnlocked = identityComplete;
  const tuitionUnlocked = identityComplete && payoutsComplete;
  const recruitmentUnlocked =
    identityComplete && payoutsComplete && tuitionComplete;

  const requestedStep = searchParams.get('step');
  let activeStep: MarketplaceSettingsStep = 'identity';
  if (requestedStep === 'recruitment' && recruitmentUnlocked) {
    activeStep = 'recruitment';
  } else if (requestedStep === 'tuition' && tuitionUnlocked) {
    activeStep = 'tuition';
  } else if (requestedStep === 'payouts' && payoutsUnlocked) {
    activeStep = 'payouts';
  }

  const canEditCurrentStep =
    activeStep === 'identity' ? canUpdateProfile : canManageMarketplace;

  const handleStatusChange = (status: string | null, error: string | null) => {
    setStatusMessage(status);
    setErrorMessage(error);
  };

  return (
    <div className="flex flex-1 min-h-full flex-col space-y-6 w-full">
      <MarketplaceStepBreadcrumbs
        activeStep={activeStep}
        identityComplete={identityComplete}
        identityProgress={`${identityDoneCount} of 6`}
        payoutsComplete={payoutsComplete}
        payoutsProgress={`${payoutsDoneCount} of 1`}
        tuitionComplete={tuitionComplete}
        tuitionProgress={`${tuitionDoneCount} of 2`}
        recruitmentComplete={recruitmentComplete}
        recruitmentProgress={`${recruitmentDoneCount} of 2`}
      />

      {!canEditCurrentStep ? (
        <div className="rounded-xl bg-secondary/60 px-4 py-3 text-xs font-medium text-muted-foreground flex items-center gap-2">
          <ShieldAlert className="size-4 shrink-0 text-amber-500" />
          <span>
            You have view-only access to this section. Only organization members
            with the required management permission can edit these settings.
          </span>
        </div>
      ) : null}

      {statusMessage ? (
        <div className="rounded-xl bg-emerald-500/12 px-4 py-3 text-xs font-medium text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
          <Check className="size-4 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      ) : null}

      {errorMessage ? (
        <div className="rounded-xl bg-destructive/12 px-4 py-3 text-xs font-medium text-destructive flex items-start gap-2">
          <AlertCircle className="size-4 shrink-0 mt-0.5" />
          <span>{errorMessage}</span>
        </div>
      ) : null}

      {activeStep === 'identity' ? (
        <IdentityStep
          organizationId={organizationId}
          slug={slug}
          activeOrgName={activeOrg.name}
          profile={profile}
          canUpdateProfile={canUpdateProfile}
          onStatusChange={handleStatusChange}
          onNextStep={() => setSearchParams({ step: 'payouts' })}
        />
      ) : activeStep === 'payouts' ? (
        <PayoutsComplianceStep
          organizationId={organizationId}
          payoutsVerified={payoutsVerified}
          canManageMarketplace={canManageMarketplace}
          onNextStep={() => setSearchParams({ step: 'tuition' })}
        />
      ) : activeStep === 'tuition' ? (
        <TuitionEnrollmentStep
          organizationId={organizationId}
          marketplaceListed={marketplaceListed}
          identityComplete={identityComplete}
          payoutsVerified={payoutsVerified}
          canManageMarketplace={canManageMarketplace}
          onStatusChange={handleStatusChange}
          onNextStep={() => setSearchParams({ step: 'recruitment' })}
        />
      ) : (
        <FacultyRecruitmentStep
          organizationId={organizationId}
          slug={slug}
          acceptingTeachers={acceptingTeachers}
          savedHiringSubjectIds={savedHiringSubjectIds}
          canManageMarketplace={canManageMarketplace}
          onStatusChange={handleStatusChange}
        />
      )}
    </div>
  );
}
