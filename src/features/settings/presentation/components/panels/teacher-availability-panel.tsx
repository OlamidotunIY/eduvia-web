import { useEffect, useState } from "react";
import { CalendarClock, Check, Loader2 } from "lucide-react";
import { sessionStore } from "@/shared/store";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Switch } from "@/shared/ui/switch";
import { useTeacherAvailabilityQuery } from "../../../application/queries/use-teacher-availability.query";
import { useSetTeacherAvailabilityMutation } from "../../../application/mutations/use-set-teacher-availability.mutation";

const WEEK_DAYS = [
  { dayOfWeek: 1, label: "Monday" },
  { dayOfWeek: 2, label: "Tuesday" },
  { dayOfWeek: 3, label: "Wednesday" },
  { dayOfWeek: 4, label: "Thursday" },
  { dayOfWeek: 5, label: "Friday" },
  { dayOfWeek: 6, label: "Saturday" },
  { dayOfWeek: 0, label: "Sunday" },
];

interface DayRowState {
  enabled: boolean;
  startTime: string;
  endTime: string;
}

export function TeacherAvailabilityPanel() {
  const currentUser = sessionStore((s) => s.currentUser);
  const orgId = currentUser?.activeOrganization?.id;
  const teacherId = currentUser?.user.id;
  const timezone = currentUser?.user.timezone ?? "UTC";

  const availabilityQuery = useTeacherAvailabilityQuery(orgId, teacherId);
  const saveMutation = useSetTeacherAvailabilityMutation(orgId, teacherId);
  const [savedSuccess, setSavedSuccess] = useState(false);

  const [days, setDays] = useState<Record<number, DayRowState>>(() =>
    Object.fromEntries(
      WEEK_DAYS.map((d) => [
        d.dayOfWeek,
        {
          enabled: d.dayOfWeek >= 1 && d.dayOfWeek <= 5,
          startTime: "09:00",
          endTime: "17:00",
        },
      ]),
    ),
  );

  useEffect(() => {
    const slots = availabilityQuery.data?.slots;
    if (!slots) return;
    const byDay = new Map<number, { startTime: string; endTime: string }>();
    for (const slot of slots) {
      if (!byDay.has(slot.dayOfWeek)) {
        byDay.set(slot.dayOfWeek, {
          startTime: slot.startTime,
          endTime: slot.endTime,
        });
      }
    }
    setDays(
      Object.fromEntries(
        WEEK_DAYS.map((d) => {
          const match = byDay.get(d.dayOfWeek);
          return [
            d.dayOfWeek,
            {
              enabled: Boolean(match),
              startTime: match?.startTime ?? "09:00",
              endTime: match?.endTime ?? "17:00",
            },
          ];
        }),
      ),
    );
  }, [availabilityQuery.data]);

  const handleSave = async () => {
    const slots = WEEK_DAYS.filter((d) => days[d.dayOfWeek]?.enabled).map(
      (d) => ({
        dayOfWeek: d.dayOfWeek,
        startTime: days[d.dayOfWeek].startTime,
        endTime: days[d.dayOfWeek].endTime,
        timezone,
      }),
    );
    await saveMutation.mutateAsync({ slots });
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  return (
    <div className="space-y-8 w-full">
      <div className="border-b border-border/50 pb-5">
        <h2 className="font-heading text-xl font-bold tracking-tight text-foreground">
          My Availability
        </h2>
        <p className="mt-1 text-xs sm:text-sm text-muted-foreground">
          Define your recurring weekly teaching hours ({timezone}).
        </p>
      </div>

      {!orgId ? (
        <p className="text-xs text-muted-foreground">
          Join or select an active organization to configure your weekly teaching availability.
        </p>
      ) : availabilityQuery.isLoading ? (
        <div className="flex items-center gap-2 py-8 text-xs text-muted-foreground">
          <Loader2 className="size-4 animate-spin text-primary" />
          <span>Loading your teaching schedule…</span>
        </div>
      ) : (
        <>
          <div className="space-y-3 pb-6 border-b border-border/40">
            <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
              <CalendarClock className="size-4 text-primary" />
              <span>Weekly Teaching Hours</span>
            </h3>
            <div className="divide-y divide-border/30 rounded-xl border border-border/60 bg-card/40">
              {WEEK_DAYS.map((day) => {
                const row = days[day.dayOfWeek];
                return (
                  <div
                    key={day.dayOfWeek}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                  >
                    <div className="flex items-center gap-3 min-w-[140px]">
                      <Switch
                        checked={row.enabled}
                        onCheckedChange={(checked) =>
                          setDays((prev) => ({
                            ...prev,
                            [day.dayOfWeek]: { ...prev[day.dayOfWeek], enabled: checked },
                          }))
                        }
                        aria-label={`Toggle ${day.label}`}
                      />
                      <span className="text-xs sm:text-sm font-medium text-foreground">
                        {day.label}
                      </span>
                    </div>
                    {row.enabled ? (
                      <div className="flex items-center gap-2">
                        <Input
                          type="time"
                          value={row.startTime}
                          onChange={(e) =>
                            setDays((prev) => ({
                              ...prev,
                              [day.dayOfWeek]: {
                                ...prev[day.dayOfWeek],
                                startTime: e.target.value,
                              },
                            }))
                          }
                          className="h-8 w-28 text-xs"
                        />
                        <span className="text-xs text-muted-foreground">to</span>
                        <Input
                          type="time"
                          value={row.endTime}
                          onChange={(e) =>
                            setDays((prev) => ({
                              ...prev,
                              [day.dayOfWeek]: {
                                ...prev[day.dayOfWeek],
                                endTime: e.target.value,
                              },
                            }))
                          }
                          className="h-8 w-28 text-xs"
                        />
                      </div>
                    ) : (
                      <span className="text-xs text-muted-foreground">Unavailable</span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <div>
              {savedSuccess && (
                <span className="flex items-center gap-1.5 text-xs text-primary font-medium animate-in fade-in">
                  <Check className="size-3.5" />
                  Availability updated!
                </span>
              )}
            </div>
            <Button
              type="button"
              size="sm"
              disabled={saveMutation.isPending}
              onClick={() => void handleSave()}
              className="h-9 px-5 text-xs font-semibold"
            >
              {saveMutation.isPending ? "Saving..." : "Save Availability"}
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
