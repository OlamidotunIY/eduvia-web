import { AlertCircle, Check, Loader2 } from 'lucide-react';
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

  const canManageMarketplace =
    permissions.length === 0 ||
    permissions.includes('organization:marketplace:manage') ||
    permissions.includes('applications:review');
  const canUpdateProfile =
    permissions.length === 0 || permissions.includes('organization:update');

  const [searchParams, setSearchParams] = useSearchParams();
  const profileQuery = useOrganizationPublicProfileQuery(slug);
  const appSettingsQuery = useTeacherApplicationSettingsQuery(organizationId);

  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!activeOrg || !organizationId) {
    return (
      <div className="rounded-2xl bg-secondary/50 p-6 text-sm text-muted-foreground">
        Select or create an organization to configure your marketplace settings.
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

  const handleStatusChange = (status: string | null, error: string | null) => {
    setStatusMessage(status);
    setErrorMessage(error);
  };

  const isLoading = appSettingsQuery.isLoading || profileQuery.isLoading;

  return (
    <div className="space-y-6 w-full">
      <div className="flex flex-col gap-3">
        <div>
          <h1 className="font-heading text-2xl font-semibold tracking-tight text-foreground">
            Marketplace Settings
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage your organization&apos;s public identity and faculty
            recruitment preferences.
          </p>
        </div>

        <MarketplaceStepBreadcrumbs
          activeStep={activeStep}
          identityComplete={identityComplete}
          recruitmentComplete={acceptingTeachers}
        />
      </div>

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

      {isLoading ? (
        <div className="flex items-center gap-2 py-8 text-xs text-muted-foreground">
          <Loader2 className="size-4 animate-spin text-primary" />
          <span>Loading marketplace settings…</span>
        </div>
      ) : activeStep === 'identity' ? (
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
