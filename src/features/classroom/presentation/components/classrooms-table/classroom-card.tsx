import {
  ArrowRight,
  CalendarDays,
  CircleX,
  Pause,
  Trash2,
  UserPlus,
} from "lucide-react";
import { StackedAvatarGroup } from "@/shared/composites/avatar-group";
import type { Classroom, ClassroomStudent } from "@/shared/domain";
import { Avatar, AvatarFallback, AvatarImage } from "@/shared/ui/avatar";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/shared/ui/card";

interface ClassroomCardTeacher {
  name: string;
  imageUrl?: string | null;
}

interface ClassroomCardProps {
  classroom: Classroom;
  subjectName?: string;
  teacher?: ClassroomCardTeacher;
  enrolledStudents?: ClassroomStudent[];
  canUpdate: boolean;
  onOpen: (classroom: Classroom) => void;
  onManageStudents: (classroom: Classroom) => void;
  onPause: (classroom: Classroom) => void;
  onClose: (classroom: Classroom) => void;
  onDelete: (classroom: Classroom) => void;
}

function formatWeekday(dayOfWeek: number): string {
  return new Intl.DateTimeFormat("en-US", { weekday: "short" }).format(
    new Date(Date.UTC(2024, 0, dayOfWeek + 1)),
  );
}

function formatTime(value: string): string {
  const [hours, minutes] = value.split(":").map(Number);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return value;
  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(2024, 0, 1, hours, minutes));
}

function formatRecurrenceInterval(intervalWeeks: number): string {
  if (!intervalWeeks || intervalWeeks <= 1) return "Weekly";
  return `Every ${intervalWeeks} weeks`;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "TR";
  return parts
    .slice(0, 2)
    .map((part) => part[0] ?? "")
    .join("")
    .toUpperCase();
}

/** Borderless card view for a classroom showing subject, duration, teacher, schedule, learners, and capacity. */
export function ClassroomCard({
  classroom,
  subjectName,
  teacher,
  enrolledStudents,
  canUpdate,
  onOpen,
  onManageStudents,
  onPause,
  onClose,
  onDelete,
}: ClassroomCardProps) {
  const normalizedStatus = classroom.status.toLowerCase();
  const statusClassName =
    normalizedStatus === "active"
      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
      : normalizedStatus === "paused"
        ? "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400"
        : "border-muted-foreground/20 bg-muted text-muted-foreground";

  const days = classroom.recurrence.daysOfWeek.map(formatWeekday).join(", ");
  const scheduleSummary = `${days} · ${formatTime(classroom.recurrence.startTime)}`;
  const cadenceLabel = formatRecurrenceInterval(
    classroom.recurrence.intervalWeeks,
  );
  const teacherName =
    teacher?.name ??
    (classroom.primaryTeacherId ? "Assigned teacher" : "No teacher assigned");

  const studentAvatars = (enrolledStudents ?? []).map((student) => ({
    id: student.studentId || student.id,
    name: student.getDisplayName(),
    imageUrl: student.learner?.image ?? null,
  }));

  return (
    <Card
      size="sm"
      role="button"
      tabIndex={0}
      onClick={() => onOpen(classroom)}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onOpen(classroom);
        }
      }}
      className="h-full justify-between gap-4 border-0 bg-card/80 shadow-none ring-0 transition-colors hover:bg-card cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
    >
      <CardHeader className="gap-1.5">
        <div className="min-w-0">
          <CardTitle className="truncate text-sm font-semibold text-foreground">
            {classroom.name}
          </CardTitle>
          <CardDescription className="mt-1 flex flex-wrap items-center gap-1.5 text-xs">
            <span className="truncate font-medium text-foreground/80">
              {subjectName ?? "Subject unavailable"}
            </span>
            <span className="text-muted-foreground/60">·</span>
            <span className="shrink-0 text-muted-foreground">
              {classroom.lessonDurationMins} min
            </span>
          </CardDescription>
        </div>
        <CardAction>
          <Badge
            variant="outline"
            className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium capitalize ${statusClassName}`}
          >
            {normalizedStatus}
          </Badge>
        </CardAction>
      </CardHeader>

      <CardContent className="gap-3 text-xs">
        {/* Assigned Teacher */}
        <div className="flex items-center justify-between gap-2 rounded-lg bg-muted/35 px-3 py-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <Avatar size="sm" className="shrink-0">
              {teacher?.imageUrl ? (
                <AvatarImage src={teacher.imageUrl} alt={teacherName} />
              ) : null}
              <AvatarFallback className="text-[10px] font-semibold">
                {classroom.primaryTeacherId ? getInitials(teacherName) : "—"}
              </AvatarFallback>
            </Avatar>
            <span className="truncate font-medium text-foreground">
              {teacherName}
            </span>
          </div>
          <span className="shrink-0 text-[11px] text-muted-foreground">
            Teacher
          </span>
        </div>

        {/* Schedule */}
        <div className="flex items-start gap-2 text-muted-foreground">
          <CalendarDays className="mt-0.5 size-3.5 shrink-0 text-primary/80" />
          <div className="min-w-0">
            <p className="truncate font-medium text-foreground">
              {scheduleSummary}
            </p>
            <p className="text-[11px] text-muted-foreground">
              {cadenceLabel}
              {classroom.recurrence.timezone
                ? ` · ${classroom.recurrence.timezone}`
                : ""}
            </p>
          </div>
        </div>

        {/* Enrolled Learners + Capacity */}
        <div className="flex items-center justify-between gap-2 pt-0.5">
          <StackedAvatarGroup
            items={studentAvatars}
            max={3}
            size="sm"
            emptyLabel="No enrolled learners"
          />
          <Badge
            variant="secondary"
            className="shrink-0 rounded-md bg-muted/70 px-2 py-0.5 text-[11px] font-normal text-muted-foreground"
          >
            {classroom.maxStudents
              ? `Cap: ${classroom.maxStudents}`
              : "Open cap"}
          </Badge>
        </div>
      </CardContent>

      <CardFooter
        className="justify-between border-t border-border/50 pt-3"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => onOpen(classroom)}
          className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline cursor-pointer"
        >
          <span>Open</span>
          <ArrowRight className="size-3 transition-transform group-hover/card:translate-x-0.5" />
        </button>

        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            className="size-7 text-muted-foreground hover:text-foreground"
            disabled={!canUpdate || normalizedStatus === "closed"}
            title={
              normalizedStatus === "closed"
                ? "Classroom is closed"
                : "Manage learners"
            }
            aria-label="Manage learners"
            onClick={() => onManageStudents(classroom)}
          >
            <UserPlus className="size-4" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            className="size-7 text-muted-foreground hover:text-foreground"
            disabled={!canUpdate || normalizedStatus !== "active"}
            title={
              normalizedStatus === "active"
                ? "Pause classroom"
                : "Classroom cannot be paused"
            }
            aria-label={
              normalizedStatus === "active"
                ? "Pause classroom"
                : "Classroom cannot be paused"
            }
            onClick={() => onPause(classroom)}
          >
            <Pause className="size-4" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            className="size-7 text-amber-600 hover:bg-amber-500/10 hover:text-amber-600 dark:text-amber-400"
            disabled={!canUpdate || normalizedStatus === "closed"}
            title={
              normalizedStatus === "closed"
                ? "Classroom is already closed"
                : "Close classroom"
            }
            aria-label={
              normalizedStatus === "closed"
                ? "Classroom is already closed"
                : "Close classroom"
            }
            onClick={() => onClose(classroom)}
          >
            <CircleX className="size-4" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            className="size-7 text-destructive hover:bg-destructive/10 hover:text-destructive"
            disabled={!canUpdate || normalizedStatus !== "closed"}
            title={
              normalizedStatus === "closed"
                ? "Delete classroom"
                : "Close classroom first before deleting"
            }
            aria-label={
              normalizedStatus === "closed"
                ? "Delete classroom"
                : "Close classroom first before deleting"
            }
            onClick={() => onDelete(classroom)}
          >
            <Trash2 className="size-4" />
          </Button>
        </div>
      </CardFooter>
    </Card>
  );
}
