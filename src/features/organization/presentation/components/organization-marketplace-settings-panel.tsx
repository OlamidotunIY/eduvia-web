import { AlertCircle, Check, Loader2, ShieldAlert } from 'lucide-react';
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { sessionStore } from '@/shared/store';
import {
  useOrganizationPublicProfileQuery,
  useTeacherApplicationSettingsQuery,
} from '../../application';
import {
  FacultyRecruitmentStep,
  IdentityStep,
  MarketplaceStepBreadcrumbs,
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
  const savedHiringSubjectIds = settings?.acceptingTeachersFor ?? [];

  const hasNameReady = setupStatus
    ? setupStatus.hasName
    : Boolean((profile?.name ?? activeOrg.name ?? '').trim().length >= 2);
  const hasDescReady = setupStatus
    ? setupStatus.hasDescription
    : Boolean(profile?.description && profile.description.trim().length >= 20);
  const hasImageReady = setupStatus
    ? setupStatus.hasCoverImage
    : Boolean(profile?.coverImageUrl);
  const identityComplete = hasNameReady && hasDescReady && hasImageReady;

  const requestedStep = searchParams.get('step');
  const activeStep: MarketplaceSettingsStep =
    requestedStep === 'recruitment' && identityComplete
      ? 'recruitment'
      : 'identity';

  const canEditCurrentStep =
    activeStep === 'identity' ? canUpdateProfile : canManageMarketplace;

  const handleStatusChange = (status: string | null, error: string | null) => {
    setStatusMessage(status);
    setErrorMessage(error);
  };

  return (
    <div className="flex flex-1 flex-col space-y-6 w-full">
      <MarketplaceStepBreadcrumbs
        activeStep={activeStep}
        identityComplete={identityComplete}
        recruitmentComplete={acceptingTeachers}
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
