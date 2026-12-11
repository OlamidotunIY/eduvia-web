import {
  Calendar,
  ChevronRight,
  Eye,
  Lock,
  Maximize2,
  MessageSquare,
  Sparkles,
  Star,
} from "lucide-react";
import type { OrgReportItem } from "@/shared/domain";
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
import {
  ReportAttendanceBadge,
  ReportStatusBadge,
} from "./report-badges";

interface LessonReportCardProps {
  report: OrgReportItem;
  onSelect: (reportId: string) => void;
  onOpenWorkspace: (reportId: string) => void;
}

function getInitials(name: string, fallback: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return fallback;
  return parts
    .slice(0, 2)
    .map((part) => part[0] ?? "")
    .join("")
    .toUpperCase();
}

function formatLessonDate(value: string): { date: string; time: string } {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return { date: "—", time: "" };
  }
  return {
    date: parsed.toLocaleDateString([], {
      month: "short",
      day: "numeric",
      year: "numeric",
    }),
    time: parsed.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    }),
  };
}

/** Borderless review-feed card for a lesson report highlighting status, attendance, teacher, and quick review action. */
export function LessonReportCard({
  report,
  onSelect,
  onOpenWorkspace,
}: LessonReportCardProps) {
  const needsAction = ["draft", "ai_draft", "teacher_reviewing"].includes(
    report.status,
  );
  const formatted = formatLessonDate(
    report.lessonScheduledAt ?? report.createdAt,
  );

  return (
    <Card
      size="sm"
      variant="borderless"
      role="button"
      tabIndex={0}
      onClick={() => onSelect(report.id)}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onSelect(report.id);
        }
      }}
      className="h-full justify-between gap-4 transition-colors hover:bg-muted/75 dark:hover:bg-card/65 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
    >
      <CardHeader className="gap-2">
        <div className="flex min-w-0 items-center gap-3">
          <Avatar className="size-9 shrink-0">
            {report.studentAvatar ? (
              <AvatarImage src={report.studentAvatar} alt={report.studentName} />
            ) : null}
            <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
              {getInitials(report.studentName, "ST")}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <CardTitle className="truncate text-sm font-semibold text-foreground">
              {report.studentName}
            </CardTitle>
            <CardDescription className="truncate text-xs">
              {report.studentEmail}
            </CardDescription>
          </div>
        </div>
        <CardAction className="flex flex-col items-end gap-1.5">
          <ReportStatusBadge status={report.status} />
          <ReportAttendanceBadge status={report.attendanceStatus} />
        </CardAction>
      </CardHeader>

      <CardContent className="gap-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
            <span className="truncate font-medium text-foreground">
              {report.classroomName}
            </span>
            <Badge
              variant="secondary"
              className="rounded-md bg-muted px-2 py-0.5 text-[10px] font-normal text-muted-foreground"
            >
              {report.subjectName}
            </Badge>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1 text-[11px] text-muted-foreground">
            <Calendar className="size-3" />
            {formatted.date}
            {formatted.time ? ` · ${formatted.time}` : ""}
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Avatar className="size-6 shrink-0">
              {report.teacherAvatar ? (
                <AvatarImage
                  src={report.teacherAvatar}
                  alt={report.teacherName}
                />
              ) : null}
              <AvatarFallback className="bg-muted text-[10px] font-medium">
                {getInitials(report.teacherName, "TR")}
              </AvatarFallback>
            </Avatar>
            <span className="truncate text-xs text-muted-foreground">
              {report.teacherName}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {report.hasAiSummary ? (
              <Badge
                variant="secondary"
                className="gap-1 bg-primary/10 px-2 py-0.5 text-[10px] font-medium text-primary"
              >
                <Sparkles className="size-3" />
                {report.isAiApproved ? "AI approved" : "AI summary ready"}
              </Badge>
            ) : null}
            {report.parentCanView ? (
              <Badge
                variant="outline"
                className="gap-1 border-emerald-500/20 bg-emerald-500/5 px-2 py-0.5 text-[10px] font-normal text-emerald-500"
              >
                <Eye className="size-3" />
                Shared
              </Badge>
            ) : (
              <Badge
                variant="outline"
                className="gap-1 border-border/70 bg-muted/40 px-2 py-0.5 text-[10px] font-normal text-muted-foreground"
              >
                <Lock className="size-3" />
                Staff only
              </Badge>
            )}
          </div>
        </div>
      </CardContent>

      <CardFooter
        className="justify-between border-t border-border/50 pt-3"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 text-xs">
          {report.overallRating ? (
            <span className="inline-flex items-center gap-1 font-semibold text-amber-500">
              <Star className="size-3 fill-amber-500 text-amber-500" />
              {report.overallRating}
            </span>
          ) : null}
          {report.scorePercent !== null && report.scorePercent !== undefined ? (
            <Badge variant="secondary" className="px-1.5 py-0 text-[10px]">
              {report.scorePercent}%
            </Badge>
          ) : null}
          {report.commentsCount > 0 ? (
            <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
              <MessageSquare className="size-3" />
              {report.commentsCount}{" "}
              {report.commentsCount === 1 ? "note" : "notes"}
            </span>
          ) : null}
        </div>

        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon-sm"
            className="size-8 text-muted-foreground hover:text-foreground"
            title="Open full workspace"
            aria-label="Open full workspace"
            onClick={() => onOpenWorkspace(report.id)}
          >
            <Maximize2 className="size-3.5" />
          </Button>
          <Button
            variant={needsAction ? "secondary" : "ghost"}
            size="sm"
            className="h-8 gap-1 text-xs"
            onClick={() => onSelect(report.id)}
          >
            <span>{needsAction ? "Review" : "View"}</span>
            <ChevronRight className="size-3.5" />
          </Button>
        </div>
      </CardFooter>
    </Card>
  );
}
