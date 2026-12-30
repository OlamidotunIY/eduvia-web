/**
 * Purpose: Pure display formatting and status-style helpers for ClassroomDetailPage.
 * Responsibilities: Formats dates, clock times, timezones, learner initials, and lesson status badge classes.
 * Non-responsibilities: Does not render JSX or perform API calls.
 * Collaborators: classroom-detail.page.tsx.
 */
export function getLessonStatusClass(status: string): string {
  const normalized = status.toLowerCase();
  if (normalized === "completed") {
    return "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400";
  }
  if (normalized === "scheduled") {
    return "border-sky-500/30 bg-sky-500/15 text-sky-700 dark:text-sky-400";
  }
  if (normalized === "cancelled" || normalized === "canceled") {
    return "border-destructive/40 bg-destructive/10 text-destructive";
  }
  return "border-muted-foreground/20 bg-muted text-muted-foreground";
}

export function formatLongDate(value: string): string {
  const date = new Date(value);
  const weekday = new Intl.DateTimeFormat("en-GB", { weekday: "long" }).format(
    date,
  );
  const rest = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
  return `${weekday}, ${rest}`;
}

export function formatShortDate(value: string): string {
  const date = new Date(value);
  const weekday = new Intl.DateTimeFormat("en-GB", { weekday: "short" }).format(
    date,
  );
  const rest = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
  return `${weekday}, ${rest}`;
}

export function formatFullWeekday(value: string): string {
  return new Intl.DateTimeFormat("en-GB", { weekday: "long" }).format(
    new Date(value),
  );
}

export function formatDayMonthYear(value: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}

export function formatDateTimeClock(value: string): string {
  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}

export function formatClockTime(value: string): string {
  const [hours, minutes] = value.split(":").map(Number);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return value;
  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(2024, 0, 1, hours, minutes));
}

export function formatTimezoneDisplay(timezone: string): string {
  if (timezone === "Africa/Lagos") return "Africa/Lagos (WAT)";
  try {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: timezone,
      timeZoneName: "short",
    }).formatToParts(new Date());
    const abbr = parts.find((part) => part.type === "timeZoneName")?.value;
    if (abbr && !abbr.startsWith("GMT") && !abbr.startsWith("UTC+")) {
      return `${timezone} (${abbr})`;
    }
  } catch {
    // Ignore invalid timezones
  }
  return timezone;
}

export function initials(
  learner: { firstName: string; lastName: string } | null,
): string {
  return learner
    ? `${learner.firstName[0] ?? ""}${learner.lastName[0] ?? ""}`
    : "L";
}
