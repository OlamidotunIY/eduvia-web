import {
  ArrowRight,
  CalendarDays,
  CircleX,
  Clock3,
  Pause,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";
import { StackedAvatarGroup } from "@/shared/composites/avatar-group";
import type { Classroom, ClassroomStudent } from "@/shared/domain";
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

interface ClassroomCardProps {
  classroom: Classroom;
  subjectName?: string;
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

/** Domain-tailored card view for a classroom matching table fields and quick actions. */
export function ClassroomCard({
  classroom,
  subjectName,
  enrolledStudents,
  canUpdate,
  onOpen,
  onManageStudents,
  onPause,
  onClose,
  onDelete,
}: ClassroomCardProps) {
  const enrolledCount = enrolledStudents?.length;
  const studentAvatars = (enrolledStudents ?? []).map((student) => ({
    id: student.studentId || student.id,
    name: student.getDisplayName(),
    imageUrl: student.learner?.image ?? null,
  }));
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
  const learnersLabel =
    enrolledCount !== undefined && classroom.maxStudents
      ? `${enrolledCount} / ${classroom.maxStudents} learners`
      : enrolledCount !== undefined
        ? `${enrolledCount} enrolled · Not capped`
        : classroom.maxStudents
          ? `${classroom.maxStudents} learners max`
          : "Not capped";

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
          <CardDescription className="mt-0.5 text-[11px]">
            {classroom.primaryTeacherId === ""
              ? "No teacher assigned"
              : "Teacher-led classroom"}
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
        <div className="col-span-2 pt-1.5">
          <Badge
            variant="secondary"
            className="rounded-md bg-muted px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground"
          >
            {subjectName ?? "Subject unavailable"}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="gap-2.5 text-xs">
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

        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <Clock3 className="size-3.5 shrink-0 text-muted-foreground/80" />
            <span>{classroom.lessonDurationMins} min</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Users className="size-3.5 shrink-0 text-muted-foreground/80" />
            <span>{learnersLabel}</span>
          </span>
        </div>

        <div className="flex items-center justify-between gap-2 pt-1">
          <StackedAvatarGroup
            items={studentAvatars}
            max={3}
            size="sm"
            emptyLabel="No enrolled learners yet"
          />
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
