import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Clock,
} from "lucide-react";
import type { OrgStudentProgressItem } from "@/shared/domain";
import { Avatar, AvatarFallback, AvatarImage } from "@/shared/ui/avatar";
import { Badge } from "@/shared/ui/badge";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/shared/ui/card";
import { MasteryTierBadge } from "./student-progress-badges";
import { getMasteryBarColor } from "./student-progress-utils";

interface StudentProgressCardProps {
  student: OrgStudentProgressItem;
  onOpenProfile: (studentId: string) => void;
}

function formatLastLesson(dateStr: string | null | undefined): string {
  if (!dateStr) return "No lessons yet";
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return "—";
  return parsed.toLocaleDateString([], {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

/** Borderless learner progress card showing mastery bar, topic progress, attendance, and avg score. */
export function StudentProgressCard({
  student,
  onOpenProfile,
}: StudentProgressCardProps) {
  const { summary } = student;
  const initials =
    `${student.firstName?.[0] ?? ""}${student.lastName?.[0] ?? ""}`.toUpperCase() ||
    "ST";
  const mastery = summary.overallMasteryLevel;
  const avgScore = summary.averageScorePercent;
  const avgScoreColor =
    avgScore === null || avgScore === undefined
      ? "text-muted-foreground"
      : avgScore >= 80
        ? "text-emerald-500"
        : avgScore >= 65
          ? "text-foreground"
          : "text-amber-500";

  return (
    <Card
      size="sm"
      variant="borderless"
      role="button"
      tabIndex={0}
      onClick={() => onOpenProfile(student.studentId)}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onOpenProfile(student.studentId);
        }
      }}
      className="h-full justify-between gap-4 transition-colors hover:bg-muted/75 dark:hover:bg-card/65 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
    >
      <CardHeader className="gap-2">
        <div className="flex min-w-0 items-center gap-3">
          <Avatar className="size-9 shrink-0">
            {student.image ? (
              <AvatarImage src={student.image} alt={student.firstName} />
            ) : null}
            <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
              {initials}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <CardTitle className="truncate text-sm font-semibold text-foreground">
                {student.firstName} {student.lastName}
              </CardTitle>
              {student.gradeLevel ? (
                <Badge
                  variant="secondary"
                  className="h-4 shrink-0 px-1.5 py-0 text-[10px] font-normal"
                >
                  {student.gradeLevel}
                </Badge>
              ) : null}
            </div>
            <CardDescription className="truncate text-xs">
              {student.email}
            </CardDescription>
          </div>
        </div>
        <CardAction>
          <MasteryTierBadge tier={summary.masteryTier} />
        </CardAction>
      </CardHeader>

      <CardContent className="gap-3.5 text-xs">
        {student.classrooms.length > 0 ? (
          <div className="flex flex-wrap items-center gap-1.5">
            {student.classrooms.slice(0, 2).map((classroom) => (
              <Badge
                key={classroom.id}
                variant="secondary"
                className="max-w-36 truncate rounded-md bg-muted px-2 py-0.5 text-[10px] font-normal text-muted-foreground"
                title={classroom.name}
              >
                {classroom.name}
              </Badge>
            ))}
            {student.classrooms.length > 2 ? (
              <Badge
                variant="secondary"
                className="px-1.5 py-0 text-[10px] font-normal"
              >
                +{student.classrooms.length - 2}
              </Badge>
            ) : null}
          </div>
        ) : (
          <p className="text-[11px] italic text-muted-foreground">
            Not enrolled in a classroom
          </p>
        )}

        {/* Prominent Mastery Progress Bar */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">Overall mastery</span>
            <span className="font-bold text-foreground">
              {mastery !== null && mastery !== undefined ? `${mastery}%` : "—"}
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-muted/60">
            <div
              className={`h-full rounded-full transition-all duration-300 ${getMasteryBarColor(
                summary.masteryTier,
              )}`}
              style={{
                width: `${Math.min(100, Math.max(0, mastery ?? 0))}%`,
              }}
            />
          </div>
        </div>

        {/* Metrics Strip */}
        <div className="grid grid-cols-3 gap-2 rounded-lg bg-background/60 p-2.5 text-[11px] dark:bg-background/45">
          <div className="space-y-0.5">
            <p className="text-muted-foreground">Topics</p>
            <p className="flex items-center gap-1 font-medium text-foreground">
              <CheckCircle2 className="size-3 text-emerald-500" />
              {summary.masteredTopicsCount}
            </p>
            <p className="flex items-center gap-1 text-[10px] text-muted-foreground">
              <Clock className="size-2.5 text-blue-400" />
              {summary.inProgressTopicsCount} active
            </p>
          </div>

          <div className="space-y-0.5">
            <p className="text-muted-foreground">Lessons</p>
            <p className="font-medium text-foreground">
              {summary.totalLessonsAttended} attended
            </p>
            {summary.totalLessonsMissed > 0 ? (
              <p className="flex items-center gap-1 text-[10px] text-amber-500 dark:text-amber-400">
                <AlertCircle className="size-2.5" />
                {summary.totalLessonsMissed} missed
              </p>
            ) : (
              <p className="text-[10px] text-muted-foreground">0 missed</p>
            )}
          </div>

          <div className="space-y-0.5">
            <p className="text-muted-foreground">Avg score</p>
            <p className={`text-sm font-bold ${avgScoreColor}`}>
              {avgScore !== null && avgScore !== undefined
                ? `${avgScore}%`
                : "—"}
            </p>
          </div>
        </div>
      </CardContent>

      <CardFooter className="justify-between border-t border-border/50 pt-3">
        <span className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <Calendar className="size-3 shrink-0" />
          <span>{formatLastLesson(summary.lastLessonAt)}</span>
        </span>

        <span className="inline-flex items-center gap-1 text-xs font-medium text-primary">
          <span>Profile</span>
          <ChevronRight className="size-3.5 transition-transform group-hover/card:translate-x-0.5" />
        </span>
      </CardFooter>
    </Card>
  );
}
