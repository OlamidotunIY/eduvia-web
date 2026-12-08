import { CheckIcon, ShieldAlertIcon, XIcon } from "lucide-react";
import { cn } from "cn";
import type { AiInterruptItem } from "@/shared/domain";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";

interface HitlConfirmationCardProps {
  interrupt: AiInterruptItem;
  onDecision: (interruptId: string, decision: "approve" | "reject") => void;
}

const FRIENDLY_FIELD_LABELS: Record<string, string> = {
  name: "Name",
  title: "Title",
  subjectCode: "Subject Code",
  subjectName: "Subject",
  subjectId: "Subject",
  recurrenceStartTime: "Start Time",
  recurrenceTimezone: "Timezone",
  recurrenceEffectiveFrom: "Start Date",
  recurrenceEffectiveUntil: "End Date",
  classroomType: "Classroom Type",
  lessonDurationMins: "Lesson Duration",
  maxStudents: "Max Students",
  recurrenceDaysOfWeek: "Schedule Days",
  recurrenceIntervalWeeks: "Repeat Interval",
  effectiveStartDate: "Start Date",
  effectiveEndDate: "End Date",
  description: "Description",
  studentName: "Student",
  classroomName: "Classroom",
  scheduledAt: "Scheduled Time",
  startTime: "Start Time",
  endTime: "End Time",
  timezone: "Timezone",
  message: "Message",
  content: "Content",
};

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function formatToolLabel(name: string): string {
  return name.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatFieldLabel(key: string): string {
  if (FRIENDLY_FIELD_LABELS[key]) return FRIENDLY_FIELD_LABELS[key];
  return key
    .replace(/_/g, " ")
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatDayName(raw: string): string {
  const lower = raw.trim().toLowerCase();
  return lower.charAt(0).toUpperCase() + lower.slice(1);
}

function formatFieldValue(key: string, value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "boolean") return value ? "Yes" : "No";

  if (key === "lessonDurationMins" && typeof value === "number") {
    return `${value} minutes`;
  }
  if (key === "maxStudents" && typeof value === "number") {
    return value === 1 ? "1 student (1-on-1)" : `${value} students`;
  }
  if (key === "recurrenceIntervalWeeks" && typeof value === "number") {
    return value === 1 ? "Every week" : `Every ${value} weeks`;
  }
  if (key === "recurrenceDaysOfWeek" && Array.isArray(value)) {
    return value.map((item) => formatDayName(String(item))).join(", ");
  }
  if (key === "classroomType" && typeof value === "string") {
    return value
      .replace(/_/g, " ")
      .toLowerCase()
      .replace(/\b\w/g, (c) => c.toUpperCase());
  }
  if (Array.isArray(value)) {
    return value.map((item) => String(item)).join(", ");
  }
  if (typeof value === "object") {
    return JSON.stringify(value);
  }
  return String(value).trim();
}

function extractDisplayRows(
  args: Record<string, unknown>,
): Array<{ label: string; value: string }> {
  const hasSubjectName =
    typeof args.subjectName === "string" && args.subjectName.trim().length > 0;

  return Object.entries(args)
    .filter(([key, value]) => {
      if (value === null || value === undefined || value === "") return false;
      if (key === "subjectId" && hasSubjectName) return false;
      if (
        key.endsWith("Id") &&
        typeof value === "string" &&
        UUID_REGEX.test(value)
      ) {
        return false;
      }
      return true;
    })
    .map(([key, value]) => ({
      label: formatFieldLabel(key),
      value: formatFieldValue(key, value),
    }))
    .filter((row) => row.value.length > 0);
}

function getRiskBadgeClass(riskLevel?: string): string {
  switch (riskLevel?.toLowerCase()) {
    case "high":
      return "border-destructive/30 bg-destructive/10 text-destructive";
    case "medium":
      return "border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400";
    default:
      return "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400";
  }
}

export function HitlConfirmationCard({
  interrupt,
  onDecision,
}: HitlConfirmationCardProps) {
  // Immediately dismiss the approval card once the teacher clicks Approve or Deny.
  if (
    interrupt.decisionStatus === "submitting" ||
    interrupt.decisionStatus === "approved" ||
    interrupt.decisionStatus === "rejected"
  ) {
    return null;
  }

  const rows = extractDisplayRows(interrupt.arguments ?? {});

  return (
    <div className="my-2 overflow-hidden rounded-xl border border-border/80 bg-card/90 shadow-xs">
      <div className="flex items-center justify-between gap-3 border-b border-border/60 bg-muted/30 px-4 py-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <ShieldAlertIcon className="size-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="truncate text-sm font-semibold text-foreground">
                {formatToolLabel(interrupt.toolName)}
              </span>
              {interrupt.riskLevel && (
                <Badge
                  variant="outline"
                  className={cn(
                    "px-1.5 py-0 text-[10px] font-medium capitalize",
                    getRiskBadgeClass(interrupt.riskLevel),
                  )}
                >
                  {interrupt.riskLevel} risk
                </Badge>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              Review the details below before approving this action.
            </p>
          </div>
        </div>
      </div>

      {rows.length > 0 ? (
        <dl className="grid grid-cols-1 gap-x-6 gap-y-2.5 px-4 py-3.5 sm:grid-cols-2">
          {rows.map((row) => (
            <div key={row.label} className="min-w-0">
              <dt className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                {row.label}
              </dt>
              <dd className="mt-0.5 truncate text-sm font-medium text-foreground">
                {row.value}
              </dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="px-4 py-3 text-sm text-muted-foreground">
          {interrupt.humanSummary}
        </p>
      )}

      <div className="flex items-center justify-end gap-2 border-t border-border/60 bg-muted/20 px-4 py-2.5">
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="h-8 gap-1.5 px-3"
          onClick={() => onDecision(interrupt.interruptId, "reject")}
        >
          <XIcon className="size-3.5" />
          Deny
        </Button>
        <Button
          type="button"
          size="sm"
          className="h-8 gap-1.5 px-3.5"
          onClick={() => onDecision(interrupt.interruptId, "approve")}
        >
          <CheckIcon className="size-3.5" />
          Approve
        </Button>
      </div>
    </div>
  );
}
