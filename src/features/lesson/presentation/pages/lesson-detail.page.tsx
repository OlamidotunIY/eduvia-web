/**
 * Purpose: Thin LessonDetailPage composition shell backed by useLessonDetailController.
 * Responsibilities: Renders loading/unavailable states, header bar, status alerts, plan/board/context layout, and lifecycle dialogs.
 * Non-responsibilities: Does not own API queries, WebSocket subscriptions, or mutation logic.
 * Collaborators: useLessonDetailController, LessonHeaderBar, LessonPlanSection, LessonBoardContentsSection, LessonContextRail.
 */
import { AlertTriangle, ArrowLeft, XCircle } from "lucide-react";
import { useParams } from "react-router-dom";
import { ScheduleLessonDialog } from "@/features/classroom/presentation/components/classroom-action-dialogs";
import {
  AssignCoverTeacherDialog,
  CancelLessonDialog,
  ConfirmLessonActionDialog,
} from "@/features/classroom/presentation/components/lesson-lifecycle-dialogs";
import { APP_ROUTES } from "@/shared/constant/routes.constants";
import { Alert, AlertDescription, AlertTitle } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/skeleton";
import {
  getLessonActionErrorMessage,
  useLessonDetailController,
} from "../../application/use-lesson-detail-controller";
import {
  LessonBoardContentsSection,
  LessonContextRail,
  LessonHeaderBar,
  LessonPlanSection,
} from "../components";

export function LessonDetailPage() {
  const { lessonId } = useParams<{ lessonId: string }>();
  const ctrl = useLessonDetailController(lessonId);

  if (ctrl.lessonQuery.isPending) {
    return (
      <section className="flex min-h-0 w-full flex-1 flex-col gap-6">
        <div className="space-y-3 border-b border-border pb-5">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-9 w-72" />
          <Skeleton className="h-5 w-80" />
        </div>
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-8">
            <Skeleton className="h-40 w-full rounded-xl" />
            <Skeleton className="h-40 w-full rounded-xl" />
          </div>
          <div className="space-y-4 lg:col-span-4">
            <Skeleton className="h-32 w-full rounded-xl" />
            <Skeleton className="h-48 w-full rounded-xl" />
          </div>
        </div>
      </section>
    );
  }

  const lesson = ctrl.lesson;
  if (!lesson) {
    return (
      <section className="mx-auto flex w-full max-w-xl flex-1 flex-col items-start py-16">
        <p className="text-sm font-medium text-primary">Lesson</p>
        <h1 className="mt-2 font-sans text-3xl font-semibold tracking-tight">
          Lesson unavailable
        </h1>
        <p className="mt-3 text-sm text-muted-foreground">
          This lesson could not be loaded or you may no longer have access to
          view it.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button
            variant="outline"
            onClick={() => ctrl.navigate(APP_ROUTES.CALENDAR)}
          >
            <ArrowLeft className="size-4" /> Back to calendar
          </Button>
          <Button
            variant="ghost"
            onClick={() => ctrl.navigate(APP_ROUTES.CLASSROOMS)}
          >
            Go to classrooms
          </Button>
        </div>
      </section>
    );
  }

  return (
    <section className="flex min-h-0 w-full flex-1 flex-col gap-6 pb-8">
      <LessonHeaderBar
        lesson={lesson}
        classroomName={ctrl.classroom?.name}
        subjectName={ctrl.subjectName}
        coverTeacherName={ctrl.coverTeacherName}
        isLive={ctrl.isLive}
        isScheduled={ctrl.isScheduled}
        isEnded={ctrl.isEnded}
        isLessonSocketConnected={ctrl.isLessonSocketConnected}
        canLeadLesson={ctrl.canLeadLesson}
        canManageLessons={ctrl.canManageLessons}
        canOpenReports={ctrl.canOpenReports}
        onConfirmAction={(kind) => ctrl.setConfirmKind(kind)}
        onOpenReschedule={() => ctrl.setRescheduleOpen(true)}
        onOpenCoverTeacher={() => ctrl.setCoverOpen(true)}
        onOpenCancel={() => ctrl.setCancelOpen(true)}
      />

      {ctrl.actionFeedback ? (
        <Alert
          variant={
            ctrl.actionFeedback.tone === "error" ? "destructive" : "default"
          }
        >
          <AlertTitle>
            {ctrl.actionFeedback.tone === "error" ? "Action failed" : "Updated"}
          </AlertTitle>
          <AlertDescription>{ctrl.actionFeedback.message}</AlertDescription>
        </Alert>
      ) : null}

      {ctrl.isCancelled && lesson.cancelledReason ? (
        <Alert variant="destructive">
          <XCircle className="size-4" />
          <AlertTitle>Lesson cancelled</AlertTitle>
          <AlertDescription>{lesson.cancelledReason}</AlertDescription>
        </Alert>
      ) : null}

      {ctrl.isNoShow ? (
        <Alert>
          <AlertTriangle className="size-4" />
          <AlertTitle>
            {ctrl.statusUpper === "STUDENT_NO_SHOW"
              ? "Student no-show recorded"
              : "Teacher no-show recorded"}
          </AlertTitle>
          <AlertDescription>
            This session ended without regular completion and stays archived for
            attendance review.
          </AlertDescription>
        </Alert>
      ) : null}

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-8 lg:col-span-8">
          <LessonPlanSection
            lessonId={lesson.id}
            plan={ctrl.board?.plan}
            isLoading={ctrl.boardQuery.isPending}
            isStudent={ctrl.isStudent}
          />
          <hr className="border-border/70" />
          <LessonBoardContentsSection
            lessonId={lesson.id}
            questions={ctrl.visibleQuestions}
            sections={ctrl.visibleSections}
          />
        </div>

        <LessonContextRail
          lesson={lesson}
          boardMode={ctrl.board?.mode}
          boardLocked={ctrl.board?.isLocked}
          teacherName={ctrl.teacherName}
          coverTeacherName={ctrl.coverTeacherName}
          activeStudents={ctrl.activeStudents}
        />
      </div>

      {ctrl.activeConfirm ? (
        <ConfirmLessonActionDialog
          open={Boolean(ctrl.confirmKind)}
          onOpenChange={(open) => {
            if (!open) ctrl.setConfirmKind(null);
          }}
          title={ctrl.activeConfirm.title}
          description={ctrl.activeConfirm.description}
          confirmLabel={ctrl.activeConfirm.confirmLabel}
          confirmVariant={ctrl.activeConfirm.confirmVariant}
          isSubmitting={ctrl.activeConfirm.isSubmitting}
          onConfirm={ctrl.activeConfirm.onConfirm}
        />
      ) : null}

      <CancelLessonDialog
        open={ctrl.cancelOpen}
        onOpenChange={ctrl.setCancelOpen}
        isSubmitting={ctrl.cancelLesson.isPending}
        onConfirm={async (reason) => {
          ctrl.setActionFeedback(null);
          try {
            await ctrl.cancelLesson.mutateAsync({ lessonId: lesson.id, reason });
            ctrl.setActionFeedback({
              tone: "success",
              message: "Lesson cancelled.",
            });
            ctrl.setCancelOpen(false);
          } catch (error) {
            ctrl.setActionFeedback({
              tone: "error",
              message: getLessonActionErrorMessage(
                error,
                "Could not cancel lesson.",
              ),
            });
          }
        }}
      />

      <AssignCoverTeacherDialog
        open={ctrl.coverOpen}
        onOpenChange={ctrl.setCoverOpen}
        teachers={ctrl.eligibleCoverTeachers}
        currentCoverTeacherId={lesson.coverTeacherId}
        isSubmitting={ctrl.assignCoverTeacher.isPending}
        onConfirm={async (teacherId) => {
          ctrl.setActionFeedback(null);
          try {
            await ctrl.assignCoverTeacher.mutateAsync(teacherId);
            ctrl.setActionFeedback({
              tone: "success",
              message: "Cover teacher assigned.",
            });
            ctrl.setCoverOpen(false);
          } catch (error) {
            ctrl.setActionFeedback({
              tone: "error",
              message: getLessonActionErrorMessage(
                error,
                "Could not assign cover teacher.",
              ),
            });
          }
        }}
      />

      <ScheduleLessonDialog
        open={ctrl.rescheduleOpen}
        onOpenChange={ctrl.setRescheduleOpen}
        mode="reschedule"
        initialLesson={lesson}
        isSubmitting={ctrl.rescheduleLesson.isPending}
        onSubmit={async (values) => {
          ctrl.setActionFeedback(null);
          try {
            await ctrl.rescheduleLesson.mutateAsync({
              lessonId: lesson.id,
              scheduledAt: values.scheduledAt,
              durationMins: values.durationMins,
            });
            await ctrl.lessonQuery.refetch();
            ctrl.setActionFeedback({
              tone: "success",
              message: "Lesson rescheduled.",
            });
            ctrl.setRescheduleOpen(false);
          } catch (error) {
            ctrl.setActionFeedback({
              tone: "error",
              message: getLessonActionErrorMessage(
                error,
                "Could not reschedule lesson.",
              ),
            });
          }
        }}
      />
    </section>
  );
}
