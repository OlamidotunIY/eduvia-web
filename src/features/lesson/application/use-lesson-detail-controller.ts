/**
 * Purpose: Controller hook encapsulating data queries, WebSocket sync, lifecycle mutations, and derived permissions for LessonDetailPage.
 * Responsibilities: Loads lesson, board, classroom, subjects, students, and members; subscribes to /lesson WS updates; builds confirm dialog configs and action handlers.
 * Non-responsibilities: Does not render JSX.
 * Collaborators: LessonDetailPage, useBoardByLessonQuery, classroom application hooks, useOrganizationMembersQuery.
 */
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useNavigate } from "react-router-dom";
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
import { isLessonLiveNow } from "@/features/classroom/presentation/utils/lesson-schedule.utils";
import { useOrganizationMembersQuery } from "@/features/organization";
import { lessonWsConnection, useScopedWsConnection } from "@/shared/api";
import { sessionStore } from "@/shared/store";
import type { LessonConfirmKind } from "../presentation/components";

export function getLessonActionErrorMessage(
  error: unknown,
  fallback: string,
): string {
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

export function useLessonDetailController(lessonId: string | undefined) {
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

  const orgRole = currentUser?.activeOrganization?.role?.toLowerCase() ?? "";
  const isStudent = userType === "student" || orgRole === "student";
  const isAssignedTeacher =
    Boolean(currentUserId) &&
    Boolean(lesson) &&
    (lesson?.teacherId === currentUserId ||
      lesson?.coverTeacherId === currentUserId);
  const canManageLessons = permissions.includes("lessons:manage");
  const canLeadLesson =
    !isStudent &&
    (canManageLessons || isAssignedTeacher || orgRole === "teacher");
  const canOpenReports =
    !isStudent &&
    (permissions.includes("reports:read") ||
      permissions.includes("reports:create"));

  const statusUpper = lesson?.status.toUpperCase() ?? "";
  const isLive = lesson ? isLessonLiveNow(lesson) : false;
  const isScheduled = lesson
    ? lesson.isScheduled() || (lesson.isLive() && !isLive)
    : false;
  const isEnded = lesson
    ? lesson.isEnded() || statusUpper === "NOT_HELD"
    : false;
  const isCancelled = lesson ? lesson.isCancelled() : false;
  const isNoShow =
    statusUpper === "STUDENT_NO_SHOW" || statusUpper === "TEACHER_NO_SHOW";

  const teacherName = lesson
    ? (memberNameByUserId.get(lesson.teacherId) ??
      (lesson.teacherId === currentUserId ? "You" : "Assigned teacher"))
    : "Assigned teacher";
  const coverTeacherName = lesson?.coverTeacherId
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
        if (!lesson) return;
        setActionFeedback(null);
        try {
          await startLesson.mutateAsync(lesson.id);
          setActionFeedback({ tone: "success", message: "Lesson started." });
          setConfirmKind(null);
        } catch (error) {
          setActionFeedback({
            tone: "error",
            message: getLessonActionErrorMessage(
              error,
              "Could not start lesson.",
            ),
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
        if (!lesson) return;
        setActionFeedback(null);
        try {
          await completeLesson.mutateAsync(lesson.id);
          setActionFeedback({ tone: "success", message: "Lesson completed." });
          setConfirmKind(null);
        } catch (error) {
          setActionFeedback({
            tone: "error",
            message: getLessonActionErrorMessage(
              error,
              "Could not complete lesson.",
            ),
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
        if (!lesson) return;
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
            message: getLessonActionErrorMessage(
              error,
              "Could not mark student no-show.",
            ),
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
        if (!lesson) return;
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
            message: getLessonActionErrorMessage(
              error,
              "Could not mark teacher no-show.",
            ),
          });
        }
      },
    },
  };

  return {
    navigate,
    lessonQuery,
    lesson,
    boardQuery,
    board,
    classroom,
    subjectName,
    eligibleCoverTeachers,
    isLessonSocketConnected,
    isStudent,
    canManageLessons,
    canLeadLesson,
    canOpenReports,
    statusUpper,
    isLive,
    isScheduled,
    isEnded,
    isCancelled,
    isNoShow,
    teacherName,
    coverTeacherName,
    activeStudents,
    visibleSections,
    visibleQuestions,
    confirmKind,
    setConfirmKind,
    activeConfirm: confirmKind ? confirmDialogConfig[confirmKind] : null,
    cancelOpen,
    setCancelOpen,
    coverOpen,
    setCoverOpen,
    rescheduleOpen,
    setRescheduleOpen,
    actionFeedback,
    setActionFeedback,
    cancelLesson,
    assignCoverTeacher,
    rescheduleLesson,
  };
}
