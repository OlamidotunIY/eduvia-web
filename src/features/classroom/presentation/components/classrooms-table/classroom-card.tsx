import {
  CalendarDays,
  CircleX,
  ExternalLink,
  MoreVertical,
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
  CardHeader,
  CardTitle,
} from "@/shared/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";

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

/** Borderless classroom card with inline status badge, top-right actions menu, plain teacher row, and learners/capacity. */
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
  const isClosed = normalizedStatus === "closed";
  const isActive = normalizedStatus === "active";
  const statusClassName = isActive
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
      variant="borderless"
      role="button"
      tabIndex={0}
      onClick={() => onOpen(classroom)}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onOpen(classroom);
        }
      }}
      className="h-full justify-between gap-4 transition-colors hover:bg-muted/75 dark:hover:bg-card/65 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
    >
      <CardHeader className="gap-1">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <CardTitle className="truncate text-sm font-semibold text-foreground">
              {classroom.name}
            </CardTitle>
            <Badge
              variant="outline"
              className={`shrink-0 rounded-full px-2 py-0 text-[11px] font-medium capitalize ${statusClassName}`}
            >
              {normalizedStatus}
            </Badge>
          </div>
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
          <div onClick={(event) => event.stopPropagation()}>
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    className="size-7 text-muted-foreground hover:text-foreground"
                    aria-label="Classroom actions"
                  />
                }
              >
                <MoreVertical className="size-4" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-44">
                <DropdownMenuItem onClick={() => onOpen(classroom)}>
                  <ExternalLink className="size-3.5" />
                  Open classroom
                </DropdownMenuItem>

                {canUpdate && !isClosed ? (
                  <>
                    <DropdownMenuItem
                      onClick={() => onManageStudents(classroom)}
                    >
                      <UserPlus className="size-3.5" />
                      Enroll learners
                    </DropdownMenuItem>
                    {isActive ? (
                      <DropdownMenuItem onClick={() => onPause(classroom)}>
                        <Pause className="size-3.5" />
                        Pause classroom
                      </DropdownMenuItem>
                    ) : null}
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      className="text-amber-600 focus:text-amber-600 dark:text-amber-400"
                      onClick={() => onClose(classroom)}
                    >
                      <CircleX className="size-3.5" />
                      Close classroom
                    </DropdownMenuItem>
                  </>
                ) : null}

                {canUpdate && isClosed ? (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      className="text-destructive focus:text-destructive"
                      onClick={() => onDelete(classroom)}
                    >
                      <Trash2 className="size-3.5" />
                      Delete classroom
                    </DropdownMenuItem>
                  </>
                ) : null}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </CardAction>
      </CardHeader>

      <CardContent className="gap-3 text-xs">
        {/* Assigned Teacher */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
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
          <Badge
            variant="secondary"
            className="shrink-0 rounded-md bg-background/60 px-2 py-0.5 text-[10px] font-medium text-muted-foreground dark:bg-background/45"
          >
            Teacher
          </Badge>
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
            className="shrink-0 rounded-md bg-background/60 px-2 py-0.5 text-[11px] font-normal text-muted-foreground dark:bg-background/45"
          >
            {classroom.maxStudents
              ? `Cap: ${classroom.maxStudents}`
              : "Open cap"}
          </Badge>
        </div>
      </CardContent>
    </Card>
  );
}
