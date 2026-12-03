import { AlertCircle, Check, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { useOrgSubscriptionPlansQuery } from '@/features/billing';
import { useOrganizationSubjectsQuery } from '@/features/subject';
import { sessionStore } from '@/shared/store';
import {
  useOrganizationPublicProfileQuery,
  useTeacherApplicationSettingsQuery,
} from '../../application';
import {
  GoLiveStep,
  IdentityCoverStep,
  StepIndicator,
  SubjectsTuitionStep,
  TeacherHiringStep,
  type ComplianceStep,
  type MarketplaceStepItem,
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

  const profileQuery = useOrganizationPublicProfileQuery(slug);
  const appSettingsQuery = useTeacherApplicationSettingsQuery(organizationId);
  const subjectsQuery = useOrganizationSubjectsQuery(organizationId);
  const plansQuery = useOrgSubscriptionPlansQuery(organizationId, true);

  const [manualStep, setManualStep] = useState<ComplianceStep | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!activeOrg || !organizationId) {
    return (
      <div className="rounded-xl border border-border bg-muted/20 p-6 text-sm text-muted-foreground">
        Select or create an organization to complete your marketplace listing
        compliance steps.
      </div>
    );
  }

  const profile = profileQuery.data;
  const settings = appSettingsQuery.data;
  const setupStatus = settings?.setupStatus;

  const marketplaceListed =
    settings?.marketplaceListed ?? profile?.marketplaceListed ?? false;
  const acceptingTeachers =
    settings?.acceptingTeachers ?? profile?.acceptingTeachers ?? false;
  const savedHiringSubjectIds = settings?.acceptingTeachersFor ?? [];

  const hasNameReady = setupStatus
    ? setupStatus.hasName
    : Boolean(activeOrg.name?.trim().length >= 2);
  const hasDescReady = setupStatus
    ? setupStatus.hasDescription
    : Boolean(profile?.description && profile.description.trim().length >= 20);
  const hasImageReady = setupStatus
    ? setupStatus.hasCoverImage
    : Boolean(profile?.coverImageUrl);
  const step1Complete = hasNameReady && hasDescReady && hasImageReady;

  const activePlansCount = setupStatus
    ? setupStatus.activePlansCount
    : (plansQuery.data ?? []).length;
  const step2Complete = activePlansCount >= 1;

  const readyForEnrollment =
    setupStatus?.readyForStudentEnrollment ?? (step1Complete && step2Complete);
  const step3Complete = readyForEnrollment && marketplaceListed;
  const optionalHiringUnlocked = step3Complete || acceptingTeachers;

  const effectiveStep: ComplianceStep = !step1Complete
    ? 1
    : !step2Complete
      ? manualStep === 1
        ? 1
        : 2
      : !optionalHiringUnlocked
        ? manualStep === 1 || manualStep === 2
          ? manualStep
          : 3
        : (manualStep ?? (acceptingTeachers ? 4 : 3));

  const visibleSteps: MarketplaceStepItem[] = [
    {
      step: 1,
      label: 'Identity & Cover',
      complete: step1Complete,
      optional: false,
    },
    ...(step1Complete
      ? [
          {
            step: 2 as const,
            label: 'Subjects & Tuition',
            complete: step2Complete,
            optional: false,
          },
        ]
      : []),
    ...(step1Complete && step2Complete
      ? [
          {
            step: 3 as const,
            label: 'Enrollment & Go Live',
            complete: step3Complete,
            optional: false,
          },
        ]
      : []),
    ...(optionalHiringUnlocked
      ? [
          {
            step: 4 as const,
            label: 'Teacher Hiring',
            complete: acceptingTeachers,
            optional: true,
          },
        ]
      : []),
  ];

  const handleStatusChange = (status: string | null, error: string | null) => {
    setStatusMessage(status);
    setErrorMessage(error);
  };

  const isLoading =
    appSettingsQuery.isLoading ||
    profileQuery.isLoading ||
    subjectsQuery.isLoading ||
    plansQuery.isLoading;

  return (
    <div className="space-y-6 w-full">
      {statusMessage && (
        <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs font-medium text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
          <Check className="size-4 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}
      {errorMessage && (
        <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-xs font-medium text-destructive flex items-start gap-2">
          <AlertCircle className="size-4 shrink-0 mt-0.5" />
          <span>{errorMessage}</span>
        </div>
      )}

      {isLoading ? (
        <div className="flex items-center gap-2 py-8 text-xs text-muted-foreground">
          <Loader2 className="size-4 animate-spin text-primary" />
          <span>Checking compliance requirements…</span>
        </div>
      ) : (
        <>
          <StepIndicator
            visibleSteps={visibleSteps}
            effectiveStep={effectiveStep}
            onSelectStep={(step) => {
              handleStatusChange(null, null);
              setManualStep(step);
            }}
          />

          {effectiveStep === 1 && (
            <IdentityCoverStep
              organizationId={organizationId}
              slug={slug}
              activeOrgName={activeOrg.name}
              profile={profile}
              step1Complete={step1Complete}
              canUpdateProfile={canUpdateProfile}
              onStatusChange={handleStatusChange}
              onComplete={() => setManualStep(2)}
              onNextStep={() => setManualStep(2)}
            />
          )}

          {effectiveStep === 2 && (
            <SubjectsTuitionStep
              organizationId={organizationId}
              activePlansCount={activePlansCount}
              step2Complete={step2Complete}
              onStatusChange={handleStatusChange}
              onBack={() => setManualStep(1)}
              onContinue={() => setManualStep(3)}
            />
          )}

          {effectiveStep === 3 && (
            <GoLiveStep
              organizationId={organizationId}
              slug={slug}
              activeOrgName={activeOrg.name}
              marketplaceListed={marketplaceListed}
              step3Complete={step3Complete}
              canManageMarketplace={canManageMarketplace}
              onStatusChange={handleStatusChange}
              onBack={() => setManualStep(2)}
              onOpenTeacherHiring={() => setManualStep(4)}
            />
          )}

          {effectiveStep === 4 && optionalHiringUnlocked && (
            <TeacherHiringStep
              organizationId={organizationId}
              slug={slug}
              acceptingTeachers={acceptingTeachers}
              savedHiringSubjectIds={savedHiringSubjectIds}
              canManageMarketplace={canManageMarketplace}
              onStatusChange={handleStatusChange}
              onBack={() => setManualStep(3)}
            />
          )}
        </>
      )}
    </div>
  );
}
