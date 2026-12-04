import {
  ArrowLeft,
  ArrowUpRight,
  CheckCircle2,
  FileText,
  MoreHorizontal,
  PenTool,
  Play,
  RotateCcw,
  UserCheck,
  UserX,
  Video,
  XCircle,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { LessonStatusBadge } from "@/features/classroom/presentation/components/lesson-status-badge";
import {
  formatLessonScheduleDate,
  formatLessonScheduleTimeRange,
} from "@/features/classroom/presentation/utils/lesson-schedule.utils";
import {
  APP_ROUTES,
  classroomRoute,
  lessonBoardRoute,
} from "@/shared/constant/routes.constants";
import type { ClassroomLesson } from "@/shared/domain";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";

export type LessonConfirmKind =
  | "start"
  | "complete"
  | "student-no-show"
  | "teacher-no-show"
  | null;

interface LessonHeaderBarProps {
  lesson: ClassroomLesson;
  classroomName?: string | null;
  subjectName?: string | null;
  coverTeacherName?: string | null;
  isLive: boolean;
  isScheduled: boolean;
  isEnded: boolean;
  isLessonSocketConnected: boolean;
  canLeadLesson: boolean;
  canManageLessons: boolean;
  canOpenReports: boolean;
  onConfirmAction: (kind: Exclude<LessonConfirmKind, null>) => void;
  onOpenReschedule: () => void;
  onOpenCoverTeacher: () => void;
  onOpenCancel: () => void;
}

export function LessonHeaderBar({
  lesson,
  classroomName,
  subjectName,
  coverTeacherName,
  isLive,
  isScheduled,
  isEnded,
  isLessonSocketConnected,
  canLeadLesson,
  canManageLessons,
  canOpenReports,
  onConfirmAction,
  onOpenReschedule,
  onOpenCoverTeacher,
  onOpenCancel,
}: LessonHeaderBarProps) {
  const navigate = useNavigate();

  const boardCtaLabel = isLive
    ? "Open Live Board"
    : isEnded
      ? "Review Board & Work"
      : "Open Learning Board";

  const hasSecondaryActions =
    (isScheduled && canManageLessons) ||
    (isEnded && canOpenReports) ||
    ((isScheduled || isLive) && canLeadLesson);

  return (
    <header className="flex flex-col gap-5 border-b border-border/70 pb-6 md:flex-row md:items-end md:justify-between">
      <div className="min-w-0 space-y-2.5">
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <Link
            to={
              lesson.classroomId
                ? classroomRoute(lesson.classroomId)
                : APP_ROUTES.CALENDAR
            }
            className="inline-flex items-center gap-1 transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" />
            <span>{classroomName ?? "Back to calendar"}</span>
          </Link>
          {subjectName ? (
            <>
              <span>/</span>
              <span>{subjectName}</span>
            </>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="font-heading text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            {lesson.title || classroomName || "Lesson Session"}
          </h1>
          <LessonStatusBadge status={lesson.status} />
          {isLessonSocketConnected ? (
            <Badge
              variant="outline"
              className="gap-1.5 border-emerald-500/30 bg-emerald-500/10 text-[11px] font-medium text-emerald-600 dark:text-emerald-400"
            >
              <span className="size-1.5 rounded-full bg-emerald-500" />
              Live sync
            </Badge>
          ) : null}
        </div>

        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
          <span className="font-medium text-foreground">
            {formatLessonScheduleDate(lesson.scheduledAt)}
          </span>
          <span>·</span>
          <span>
            {formatLessonScheduleTimeRange(
              lesson.scheduledAt,
              lesson.durationMins,
            )}
          </span>
          <span className="text-muted-foreground/80">
            ({lesson.durationMins} min)
          </span>
        </p>
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-2.5">
        <Button
          type="button"
          size="lg"
          className="gap-2 transition-transform duration-150 active:scale-[0.97]"
          onClick={() => navigate(lessonBoardRoute(lesson.id))}
        >
          <PenTool className="size-4" />
          {boardCtaLabel}
        </Button>

        {lesson.meetLink ? (
          <Button
            type="button"
            variant="outline"
            size="lg"
            className="gap-2 transition-transform duration-150 active:scale-[0.97]"
            onClick={() =>
              window.open(lesson.meetLink!, "_blank", "noopener,noreferrer")
            }
          >
            <Video className="size-4" />
            Join Call
            <ArrowUpRight className="size-3.5 text-muted-foreground" />
          </Button>
        ) : null}

        {isScheduled && canLeadLesson ? (
          <Button
            type="button"
            variant="outline"
            size="lg"
            className="gap-2 transition-transform duration-150 active:scale-[0.97]"
            onClick={() => onConfirmAction("start")}
          >
            <Play className="size-4" />
            Start Lesson
          </Button>
        ) : null}

        {isLive && canLeadLesson ? (
          <Button
            type="button"
            variant="outline"
            size="lg"
            className="gap-2 transition-transform duration-150 active:scale-[0.97]"
            onClick={() => onConfirmAction("complete")}
          >
            <CheckCircle2 className="size-4" />
            Complete Lesson
          </Button>
        ) : null}

        {hasSecondaryActions ? (
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="size-10 transition-transform duration-150 active:scale-[0.97]"
                  aria-label="More lesson actions"
                />
              }
            >
              <MoreHorizontal className="size-4" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52">
              {isScheduled && canManageLessons ? (
                <>
                  <DropdownMenuItem onClick={onOpenReschedule}>
                    <RotateCcw className="size-4" />
                    Reschedule lesson
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={onOpenCoverTeacher}>
                    <UserCheck className="size-4" />
                    {coverTeacherName
                      ? "Change cover teacher"
                      : "Assign cover teacher"}
                  </DropdownMenuItem>
                </>
              ) : null}

              {isEnded && canOpenReports ? (
                <DropdownMenuItem
                  onClick={() => navigate(APP_ROUTES.LESSON_REPORTS)}
                >
                  <FileText className="size-4" />
                  Lesson reports
                </DropdownMenuItem>
              ) : null}

              {(isScheduled || isLive) && canLeadLesson ? (
                <>
                  {isScheduled && canManageLessons ? (
                    <DropdownMenuSeparator />
                  ) : null}
                  <DropdownMenuItem
                    variant="destructive"
                    onClick={() => onConfirmAction("student-no-show")}
                  >
                    <UserX className="size-4" />
                    Student no-show
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    variant="destructive"
                    onClick={() => onConfirmAction("teacher-no-show")}
                  >
                    <UserX className="size-4" />
                    Teacher no-show
                  </DropdownMenuItem>
                </>
              ) : null}

              {isScheduled && canManageLessons ? (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    variant="destructive"
                    onClick={onOpenCancel}
                  >
                    <XCircle className="size-4" />
                    Cancel lesson
                  </DropdownMenuItem>
                </>
              ) : null}
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}
      </div>
    </header>
  );
}
