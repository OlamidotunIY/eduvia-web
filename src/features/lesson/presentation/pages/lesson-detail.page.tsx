import { AlertTriangle, ArrowLeft, XCircle } from "lucide-react";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { joinLessonRoom, useBoardByLessonQuery } from "@/features/board";
import {
  useAssignCoverTeacherMutation,
  useCancelLessonMutation,
  useClassroomDetailQuery,
  useClassroomStudentsQuery,
  useCompleteLessonMutation,
  useLessonQuery,
  useMarkStudentNoShowMutation,
  useMarkTeacherNoShowMutation,
  useOrganizationSubjectsQuery,
  useRescheduleLessonMutation,
  useStartLessonMutation,
} from "@/features/classroom/application";
import { ScheduleLessonDialog } from "@/features/classroom/presentation/components/classroom-action-dialogs";
import {
  AssignCoverTeacherDialog,
  CancelLessonDialog,
  ConfirmLessonActionDialog,
} from "@/features/classroom/presentation/components/lesson-lifecycle-dialogs";
import { isLessonLiveNow } from "@/features/classroom/presentation/utils/lesson-schedule.utils";
import { useOrganizationMembersQuery } from "@/features/organization";
import { lessonWsConnection, useScopedWsConnection } from "@/shared/api";
import { APP_ROUTES } from "@/shared/constant/routes.constants";
import { sessionStore } from "@/shared/store";
import { Alert, AlertDescription, AlertTitle } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/skeleton";
import {
  LessonBoardContentsSection,
  LessonContextRail,
  LessonHeaderBar,
  LessonPlanSection,
  type LessonConfirmKind,
} from "../components";

function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

function getMemberDisplayName(member: {
  fullName?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  email?: string | null;
  userId: string;
}): string {
  const combined =
    member.fullName?.trim() ||
    [member.firstName, member.lastName].filter(Boolean).join(" ").trim();
  return combined || member.email || member.userId;
}

export function LessonDetailPage() {
  const { lessonId } = useParams<{ lessonId: string }>();
  const navigate = useNavigate();
  const currentUser = sessionStore((state) => state.currentUser);
  const organizationId = currentUser?.activeOrganization?.id;
  const permissions = currentUser?.activeOrganization?.permissions ?? [];
  const currentUserId = currentUser?.user.id;
  const userType = currentUser?.user.userType;

  const [confirmKind, setConfirmKind] = useState<LessonConfirmKind>(null);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [coverOpen, setCoverOpen] = useState(false);
  const [rescheduleOpen, setRescheduleOpen] = useState(false);
  const [actionFeedback, setActionFeedback] = useState<{
    tone: "success" | "error";
    message: string;
  } | null>(null);

  const lessonQuery = useLessonQuery(organizationId, lessonId);
  const lesson = lessonQuery.data;

  const boardQuery = useBoardByLessonQuery(lessonId);
  const board = boardQuery.data;

  const classroomQuery = useClassroomDetailQuery(
    organizationId,
    lesson?.classroomId,
  );
  const classroom = classroomQuery.data;

  const subjectsQuery = useOrganizationSubjectsQuery(organizationId);
  const studentsQuery = useClassroomStudentsQuery(
    organizationId,
    lesson?.classroomId,
  );
  const membersQuery = useOrganizationMembersQuery(organizationId);

  useScopedWsConnection(lessonWsConnection, "/lesson", Boolean(lessonId));

  useEffect(() => {
    if (!lessonId) return;
    return joinLessonRoom(lessonId);
  }, [lessonId]);

  const isLessonSocketConnected = useSyncExternalStore(
    lessonWsConnection.subscribeStatus,
    lessonWsConnection.isConnected,
  );

  const startLesson = useStartLessonMutation(
    organizationId,
    lessonId,
    lesson?.classroomId,
  );
  const completeLesson = useCompleteLessonMutation(
    organizationId,
    lessonId,
    lesson?.classroomId,
  );
  const cancelLesson = useCancelLessonMutation(
    organizationId,
    lessonId,
    lesson?.classroomId,
  );
  const markStudentNoShow = useMarkStudentNoShowMutation(
    organizationId,
    lessonId,
    lesson?.classroomId,
  );
  const markTeacherNoShow = useMarkTeacherNoShowMutation(
    organizationId,
    lessonId,
    lesson?.classroomId,
  );
  const assignCoverTeacher = useAssignCoverTeacherMutation(
    organizationId,
    lessonId,
    lesson?.classroomId,
  );
  const rescheduleLesson = useRescheduleLessonMutation(
    organizationId,
    lesson?.classroomId ?? "",
  );

  const memberNameByUserId = useMemo(() => {
    const map = new Map<string, string>();
    for (const member of membersQuery.data ?? []) {
      map.set(member.userId, getMemberDisplayName(member));
    }
    return map;
  }, [membersQuery.data]);

  const eligibleCoverTeachers = useMemo(() => {
    return (membersQuery.data ?? [])
      .filter((member) => {
        if (member.status !== "active") return false;
        const role = member.role.toLowerCase();
        return role !== "student" && role !== "parent" && role !== "learner";
      })
      .map((member) => ({
        id: member.userId,
        name: getMemberDisplayName(member),
      }));
  }, [membersQuery.data]);

  const subjectName = classroom?.subjectId
    ? (subjectsQuery.data?.find((item) => item.id === classroom.subjectId)
        ?.name ?? null)
    : null;

  if (lessonQuery.isPending) {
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
            onClick={() => navigate(APP_ROUTES.CALENDAR)}
          >
            <ArrowLeft className="size-4" /> Back to calendar
          </Button>
          <Button
            variant="ghost"
            onClick={() => navigate(APP_ROUTES.CLASSROOMS)}
          >
            Go to classrooms
          </Button>
        </div>
      </section>
    );
  }

  const orgRole = currentUser?.activeOrganization?.role?.toLowerCase() ?? "";
  const isStudent = userType === "student" || orgRole === "student";
  const isAssignedTeacher =
    Boolean(currentUserId) &&
    (lesson.teacherId === currentUserId ||
      lesson.coverTeacherId === currentUserId);
  const canManageLessons = permissions.includes("lessons:manage");
  const canLeadLesson =
    !isStudent &&
    (canManageLessons || isAssignedTeacher || orgRole === "teacher");
  const canOpenReports =
    !isStudent &&
    (permissions.includes("reports:read") ||
      permissions.includes("reports:create"));

  const statusUpper = lesson.status.toUpperCase();
  const isLive = isLessonLiveNow(lesson);
  const isScheduled = lesson.isScheduled() || (lesson.isLive() && !isLive);
  const isEnded = lesson.isEnded() || statusUpper === "NOT_HELD";
  const isCancelled = lesson.isCancelled();
  const isNoShow =
    statusUpper === "STUDENT_NO_SHOW" || statusUpper === "TEACHER_NO_SHOW";

  const teacherName =
    memberNameByUserId.get(lesson.teacherId) ??
    (lesson.teacherId === currentUserId ? "You" : "Assigned teacher");
  const coverTeacherName = lesson.coverTeacherId
    ? (memberNameByUserId.get(lesson.coverTeacherId) ?? "Cover teacher")
    : null;
  const activeStudents = (studentsQuery.data ?? []).filter((item) =>
    item.isEnrolled(),
  );

  const visibleSections = (board?.sections ?? []).filter(
    (section) => !isStudent || !section.isTeacherOnly,
  );
  const visibleQuestions = board?.questions ?? [];

  const confirmDialogConfig: Record<
    Exclude<LessonConfirmKind, null>,
    {
      title: string;
      description: string;
      confirmLabel: string;
      confirmVariant: "default" | "destructive";
      isSubmitting: boolean;
      onConfirm: () => Promise<void>;
    }
  > = {
    start: {
      title: "Start lesson now?",
      description:
        "Starting this lesson marks the session Live for enrolled learners and opens collaborative board teaching.",
      confirmLabel: "Start lesson",
      confirmVariant: "default",
      isSubmitting: startLesson.isPending,
      onConfirm: async () => {
        setActionFeedback(null);
        try {
          await startLesson.mutateAsync(lesson.id);
          setActionFeedback({ tone: "success", message: "Lesson started." });
          setConfirmKind(null);
        } catch (error) {
          setActionFeedback({
            tone: "error",
            message: getErrorMessage(error, "Could not start lesson."),
          });
        }
      },
    },
    complete: {
      title: "Complete this lesson?",
      description:
        "Completing the session marks it ended and preserves the board for student review.",
      confirmLabel: "Complete lesson",
      confirmVariant: "default",
      isSubmitting: completeLesson.isPending,
      onConfirm: async () => {
        setActionFeedback(null);
        try {
          await completeLesson.mutateAsync(lesson.id);
          setActionFeedback({ tone: "success", message: "Lesson completed." });
          setConfirmKind(null);
        } catch (error) {
          setActionFeedback({
            tone: "error",
            message: getErrorMessage(error, "Could not complete lesson."),
          });
        }
      },
    },
    "student-no-show": {
      title: "Record student no-show?",
      description:
        "This marks the lesson as ended due to student absence for attendance tracking.",
      confirmLabel: "Mark student no-show",
      confirmVariant: "destructive",
      isSubmitting: markStudentNoShow.isPending,
      onConfirm: async () => {
        setActionFeedback(null);
        try {
          await markStudentNoShow.mutateAsync(lesson.id);
          setActionFeedback({
            tone: "success",
            message: "Student no-show recorded.",
          });
          setConfirmKind(null);
        } catch (error) {
          setActionFeedback({
            tone: "error",
            message: getErrorMessage(error, "Could not mark student no-show."),
          });
        }
      },
    },
    "teacher-no-show": {
      title: "Record teacher no-show?",
      description:
        "This marks the lesson as ended due to teacher absence for attendance tracking.",
      confirmLabel: "Mark teacher no-show",
      confirmVariant: "destructive",
      isSubmitting: markTeacherNoShow.isPending,
      onConfirm: async () => {
        setActionFeedback(null);
        try {
          await markTeacherNoShow.mutateAsync(lesson.id);
          setActionFeedback({
            tone: "success",
            message: "Teacher no-show recorded.",
          });
          setConfirmKind(null);
        } catch (error) {
          setActionFeedback({
            tone: "error",
            message: getErrorMessage(error, "Could not mark teacher no-show."),
          });
        }
      },
    },
  };

  const activeConfirm = confirmKind ? confirmDialogConfig[confirmKind] : null;

  return (
    <section className="flex min-h-0 w-full flex-1 flex-col gap-6 pb-8">
      <LessonHeaderBar
        lesson={lesson}
        classroomName={classroom?.name}
        subjectName={subjectName}
        coverTeacherName={coverTeacherName}
        isLive={isLive}
        isScheduled={isScheduled}
        isEnded={isEnded}
        isLessonSocketConnected={isLessonSocketConnected}
        canLeadLesson={canLeadLesson}
        canManageLessons={canManageLessons}
        canOpenReports={canOpenReports}
        onConfirmAction={(kind) => setConfirmKind(kind)}
        onOpenReschedule={() => setRescheduleOpen(true)}
        onOpenCoverTeacher={() => setCoverOpen(true)}
        onOpenCancel={() => setCancelOpen(true)}
      />

      {actionFeedback ? (
        <Alert
          variant={actionFeedback.tone === "error" ? "destructive" : "default"}
        >
          <AlertTitle>
            {actionFeedback.tone === "error" ? "Action failed" : "Updated"}
          </AlertTitle>
          <AlertDescription>{actionFeedback.message}</AlertDescription>
        </Alert>
      ) : null}

      {isCancelled && lesson.cancelledReason ? (
        <Alert variant="destructive">
          <XCircle className="size-4" />
          <AlertTitle>Lesson cancelled</AlertTitle>
          <AlertDescription>{lesson.cancelledReason}</AlertDescription>
        </Alert>
      ) : null}

      {isNoShow ? (
        <Alert>
          <AlertTriangle className="size-4" />
          <AlertTitle>
            {statusUpper === "STUDENT_NO_SHOW"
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
            plan={board?.plan}
            isLoading={boardQuery.isPending}
            isStudent={isStudent}
          />
          <hr className="border-border/70" />
          <LessonBoardContentsSection
            lessonId={lesson.id}
            questions={visibleQuestions}
            sections={visibleSections}
          />
        </div>

        <LessonContextRail
          lesson={lesson}
          boardMode={board?.mode}
          boardLocked={board?.isLocked}
          teacherName={teacherName}
          coverTeacherName={coverTeacherName}
          activeStudents={activeStudents}
        />
      </div>

      {activeConfirm ? (
        <ConfirmLessonActionDialog
          open={Boolean(confirmKind)}
          onOpenChange={(open) => {
            if (!open) setConfirmKind(null);
          }}
          title={activeConfirm.title}
          description={activeConfirm.description}
          confirmLabel={activeConfirm.confirmLabel}
          confirmVariant={activeConfirm.confirmVariant}
          isSubmitting={activeConfirm.isSubmitting}
          onConfirm={activeConfirm.onConfirm}
        />
      ) : null}

      <CancelLessonDialog
        open={cancelOpen}
        onOpenChange={setCancelOpen}
        isSubmitting={cancelLesson.isPending}
        onConfirm={async (reason) => {
          setActionFeedback(null);
          try {
            await cancelLesson.mutateAsync({ lessonId: lesson.id, reason });
            setActionFeedback({ tone: "success", message: "Lesson cancelled." });
            setCancelOpen(false);
          } catch (error) {
            setActionFeedback({
              tone: "error",
              message: getErrorMessage(error, "Could not cancel lesson."),
            });
          }
        }}
      />

      <AssignCoverTeacherDialog
        open={coverOpen}
        onOpenChange={setCoverOpen}
        teachers={eligibleCoverTeachers}
        currentCoverTeacherId={lesson.coverTeacherId}
        isSubmitting={assignCoverTeacher.isPending}
        onConfirm={async (teacherId) => {
          setActionFeedback(null);
          try {
            await assignCoverTeacher.mutateAsync(teacherId);
            setActionFeedback({
              tone: "success",
              message: "Cover teacher assigned.",
            });
            setCoverOpen(false);
          } catch (error) {
            setActionFeedback({
              tone: "error",
              message: getErrorMessage(
                error,
                "Could not assign cover teacher.",
              ),
            });
          }
        }}
      />

      <ScheduleLessonDialog
        open={rescheduleOpen}
        onOpenChange={setRescheduleOpen}
        mode="reschedule"
        initialLesson={lesson}
        isSubmitting={rescheduleLesson.isPending}
        onSubmit={async (values) => {
          setActionFeedback(null);
          try {
            await rescheduleLesson.mutateAsync({
              lessonId: lesson.id,
              scheduledAt: values.scheduledAt,
              durationMins: values.durationMins,
            });
            await lessonQuery.refetch();
            setActionFeedback({
              tone: "success",
              message: "Lesson rescheduled.",
            });
            setRescheduleOpen(false);
          } catch (error) {
            setActionFeedback({
              tone: "error",
              message: getErrorMessage(error, "Could not reschedule lesson."),
            });
          }
        }}
      />
    </section>
  );
}
