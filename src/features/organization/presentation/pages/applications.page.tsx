import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { ApproveApplicationDto } from '@/shared/api/generated';
import type { TeacherApplicationRecord } from '@/shared/domain';
import { extractErrorMessage } from '@/shared/lib/errors';
import { sessionStore } from '@/shared/store';
import { Alert, AlertDescription } from '@/shared/ui/alert';
import {
  useApproveApplicationMutation,
  useRejectApplicationMutation,
  useTeacherApplicationSettingsQuery,
  useTeacherApplicationsQuery,
  useUpdateApplicationSettingsMutation,
} from '../../application';
import {
  ApplicationReviewDrawer,
  ApplicationsHeaderBar,
  ApplicationsKpiGrid,
  ApplicationsTable,
  ApproveApplicationDialog,
  RejectApplicationDialog,
  getApplicationUserDisplay,
  type ApplicationTab,
} from '../components';

export function ApplicationsPage() {
  const currentUser = sessionStore((state) => state.currentUser);
  const organizationId = currentUser?.activeOrganization?.id;
  const slug = currentUser?.activeOrganization?.slug;
  const permissions = currentUser?.activeOrganization?.permissions ?? [];

  const canReview =
    permissions.length === 0 || permissions.includes('applications:review');

  const applicationsQuery = useTeacherApplicationsQuery(organizationId);
  const settingsQuery = useTeacherApplicationSettingsQuery(organizationId);
  const approveMutation = useApproveApplicationMutation(organizationId);
  const rejectMutation = useRejectApplicationMutation(organizationId);
  const updateSettingsMutation = useUpdateApplicationSettingsMutation(
    organizationId,
    slug,
  );

  const [activeTab, setActiveTab] = useState<ApplicationTab>('pending_review');
  const [reviewTarget, setReviewTarget] =
    useState<TeacherApplicationRecord | null>(null);
  const [approveTarget, setApproveTarget] =
    useState<TeacherApplicationRecord | null>(null);
  const [rejectTarget, setRejectTarget] =
    useState<TeacherApplicationRecord | null>(null);
  const [feedbackBanner, setFeedbackBanner] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const applications = useMemo(
    () => applicationsQuery.data ?? [],
    [applicationsQuery.data],
  );

  const counts = useMemo(
    () => ({
      total: applications.length,
      pending: applications.filter((a) => a.isPending()).length,
      approved: applications.filter((a) => a.isApproved()).length,
      declined: applications.filter((a) => a.isRejected()).length,
    }),
    [applications],
  );

  const tabApplications = useMemo(() => {
    switch (activeTab) {
      case 'pending_review':
        return applications.filter((a) => a.isPending());
      case 'approved':
        return applications.filter((a) => a.isApproved());
      case 'declined':
        return applications.filter((a) => a.isRejected());
      case 'all':
      default:
        return applications;
    }
  }, [applications, activeTab]);

  const acceptingTeachers = settingsQuery.data?.acceptingTeachers ?? false;
  const marketplaceListed = settingsQuery.data?.marketplaceListed ?? false;
  const readyForEnrollment =
    settingsQuery.data?.isReadyForEnrollment ?? false;
  const readyForHiring = settingsQuery.data?.isReadyForHiring ?? false;

  const handleToggleMarketplaceListed = () => {
    setFeedbackBanner(null);
    updateSettingsMutation.mutate(
      { marketplaceListed: !marketplaceListed },
      {
        onSuccess: (updated) => {
          setFeedbackBanner({
            type: 'success',
            message: updated.marketplaceListed
              ? 'Your academy is now publicly listed on the Eduvia Marketplace.'
              : 'Your academy has been hidden from the public Eduvia Marketplace.',
          });
        },
        onError: (err) => {
          setFeedbackBanner({
            type: 'error',
            message: extractErrorMessage(
              err,
              'Complete your Marketplace Setup first before publishing.',
            ),
          });
        },
      },
    );
  };

  const handleToggleAccepting = () => {
    setFeedbackBanner(null);
    updateSettingsMutation.mutate(
      { acceptingTeachers: !acceptingTeachers },
      {
        onSuccess: (updated) => {
          setFeedbackBanner({
            type: 'success',
            message: updated.acceptingTeachers
              ? 'Teacher applications are now open for your organization.'
              : 'Teacher applications have been paused.',
          });
        },
        onError: (err) => {
          setFeedbackBanner({
            type: 'error',
            message: extractErrorMessage(
              err,
              'Complete Marketplace Setup and choose hiring subjects first.',
            ),
          });
        },
      },
    );
  };

  const handleApproveConfirm = (input: ApproveApplicationDto) => {
    if (!approveTarget) return;
    const applicant = getApplicationUserDisplay(
      approveTarget.applicant,
      approveTarget.applicantUserId,
    );
    approveMutation.mutate(
      {
        applicationId: approveTarget.id,
        input,
      },
      {
        onSuccess: () => {
          setApproveTarget(null);
          setReviewTarget(null);
          setFeedbackBanner({
            type: 'success',
            message: `${applicant.name} has been approved and added to your organization.`,
          });
        },
      },
    );
  };

  const handleRejectConfirm = (reason?: string) => {
    if (!rejectTarget) return;
    const applicant = getApplicationUserDisplay(
      rejectTarget.applicant,
      rejectTarget.applicantUserId,
    );
    rejectMutation.mutate(
      {
        applicationId: rejectTarget.id,
        input: reason ? { reason } : {},
      },
      {
        onSuccess: () => {
          setRejectTarget(null);
          setReviewTarget(null);
          setFeedbackBanner({
            type: 'success',
            message: `${applicant.name}'s application has been declined.`,
          });
        },
      },
    );
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-6 w-full">
      <ApplicationsHeaderBar
        isSettingsLoading={settingsQuery.isLoading}
        isApplicationsFetching={applicationsQuery.isFetching}
        isUpdatingSettings={updateSettingsMutation.isPending}
        canReview={canReview}
        marketplaceListed={marketplaceListed}
        acceptingTeachers={acceptingTeachers}
        readyForEnrollment={readyForEnrollment}
        readyForHiring={readyForHiring}
        onToggleMarketplaceListed={handleToggleMarketplaceListed}
        onToggleAccepting={handleToggleAccepting}
        onRefresh={() => {
          void applicationsQuery.refetch();
          void settingsQuery.refetch();
        }}
      />

      {feedbackBanner && (
        <Alert
          variant={feedbackBanner.type === 'error' ? 'destructive' : 'default'}
          className={
            feedbackBanner.type === 'success'
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-500'
              : undefined
          }
        >
          {feedbackBanner.type === 'success' ? (
            <CheckCircle2 className="size-4" />
          ) : (
            <AlertCircle className="size-4" />
          )}
          <AlertDescription className="text-xs flex items-center justify-between gap-4">
            <span>{feedbackBanner.message}</span>
            <button
              type="button"
              onClick={() => setFeedbackBanner(null)}
              className="text-xs underline opacity-80 hover:opacity-100"
            >
              Dismiss
            </button>
          </AlertDescription>
        </Alert>
      )}

      <ApplicationsKpiGrid
        counts={counts}
        isLoading={applicationsQuery.isLoading}
        activeTab={activeTab}
        onTabChange={setActiveTab}
      />

      <ApplicationsTable
        applications={tabApplications}
        isLoading={applicationsQuery.isLoading}
        isReloading={applicationsQuery.isFetching && !applicationsQuery.isLoading}
        onReload={() => void applicationsQuery.refetch()}
        canReview={canReview}
        onReview={(application) => setReviewTarget(application)}
        onApprove={(application) => {
          approveMutation.reset();
          setApproveTarget(application);
        }}
        onReject={(application) => {
          rejectMutation.reset();
          setRejectTarget(application);
        }}
        emptyHeading={
          activeTab === 'pending_review'
            ? 'No pending applications'
            : 'No teacher applications yet'
        }
        emptyDescription={
          activeTab === 'pending_review'
            ? 'You are all caught up. New teacher applications will appear here for review.'
            : 'When educators apply through the marketplace, their applications will appear here.'
        }
      />

      <ApplicationReviewDrawer
        open={Boolean(reviewTarget)}
        onOpenChange={(open) => !open && setReviewTarget(null)}
        application={reviewTarget}
        canReview={canReview}
        onApprove={(application) => {
          approveMutation.reset();
          setApproveTarget(application);
        }}
        onReject={(application) => {
          rejectMutation.reset();
          setRejectTarget(application);
        }}
      />

      <ApproveApplicationDialog
        key={`approve-${approveTarget?.id ?? 'none'}`}
        open={Boolean(approveTarget)}
        onOpenChange={(open) => !open && setApproveTarget(null)}
        organizationId={organizationId}
        application={approveTarget}
        isSubmitting={approveMutation.isPending}
        errorMessage={
          approveMutation.error
            ? extractErrorMessage(
                approveMutation.error,
                'Could not approve application.',
              )
            : null
        }
        onConfirm={handleApproveConfirm}
      />

      <RejectApplicationDialog
        key={`reject-${rejectTarget?.id ?? 'none'}`}
        open={Boolean(rejectTarget)}
        onOpenChange={(open) => !open && setRejectTarget(null)}
        application={rejectTarget}
        isSubmitting={rejectMutation.isPending}
        errorMessage={
          rejectMutation.error
            ? extractErrorMessage(
                rejectMutation.error,
                'Could not decline application.',
              )
            : null
        }
        onConfirm={handleRejectConfirm}
      />
    </div>
  );
}
