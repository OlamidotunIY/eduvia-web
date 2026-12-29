/**
 * Purpose: Date/time formatting and active-window helpers for lessons across Web views.
 * Responsibilities: Formats lesson dates/time ranges in the user's locale and evaluates whether a lesson is truly live now.
 * Non-responsibilities: Performs no server calls or state mutations.
 * Collaborators: LessonHeaderBar, LessonDetailPage, ClassroomDetailPage, Dashboard views.
 */
export const DEFAULT_EARLY_START_GRACE_MINS = 15;

export function formatLessonScheduleDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString(undefined, {
    weekday: "long",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function formatLessonScheduleTimeRange(
  iso: string,
  durationMins: number,
): string {
  const start = new Date(iso);
  if (Number.isNaN(start.getTime())) return "";
  const end = new Date(start.getTime() + durationMins * 60 * 1000);
  const fmt = (d: Date) =>
    d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  return `${fmt(start)} – ${fmt(end)}`;
}

export function isLessonLiveNow(
  lesson: { status: string; scheduledAt: string; durationMins: number },
  now: Date = new Date(),
  earlyGraceMins: number = DEFAULT_EARLY_START_GRACE_MINS,
): boolean {
  if (lesson.status.toUpperCase() !== "LIVE") return false;
  const startMs = new Date(lesson.scheduledAt).getTime() - earlyGraceMins * 60_000;
  const endMs =
    new Date(lesson.scheduledAt).getTime() + (lesson.durationMins || 60) * 60_000;
  const nowMs = now.getTime();
  return Number.isFinite(startMs) && nowMs >= startMs && nowMs < endMs;
}
