import { useState } from "react";
import { useForm } from "@tanstack/react-form";
import { CalendarCheck2, Check } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { Switch } from "@/shared/ui/switch";
import { Textarea } from "@/shared/ui/textarea";
import {
  useUpdateUserSettingsMutation,
  useUserSettingsQuery,
} from "../../../application/use-user-settings";

export function TeacherBookingPolicyPanel() {
  const settingsQuery = useUserSettingsQuery();
  const updateSettings = useUpdateUserSettingsMutation();
  const [savedSuccess, setSavedSuccess] = useState(false);

  const teaching = settingsQuery.data?.teaching;
  const policy = teaching?.bookingPolicy;

  const form = useForm({
    defaultValues: {
      maxLessonsPerDay: policy?.maxLessonsPerDay ?? 6,
      maxAdvanceBookingDays: policy?.maxAdvanceBookingDays ?? 30,
      personalBufferMins: policy?.personalBufferMins ?? 0,
      requireManualConfirmation: policy?.requireManualConfirmation ?? false,
      bookingInstructions: policy?.bookingInstructions ?? "",
    },
    onSubmit: async ({ value }) => {
      await updateSettings.mutateAsync({
        teaching: {
          ...(teaching ?? {}),
          bookingPolicy: {
            maxLessonsPerDay: Number(value.maxLessonsPerDay) || 1,
            maxAdvanceBookingDays: Number(value.maxAdvanceBookingDays) || 7,
            personalBufferMins: Math.max(0, Number(value.personalBufferMins) || 0),
            requireManualConfirmation: value.requireManualConfirmation,
            bookingInstructions: value.bookingInstructions.trim(),
          },
        },
      });
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    },
  });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        e.stopPropagation();
        void form.handleSubmit();
      }}
      className="space-y-8 w-full"
    >
      <div className="border-b border-border/50 pb-5">
        <h2 className="font-heading text-xl font-bold tracking-tight text-foreground">
          Booking Policy
        </h2>
        <p className="mt-1 text-xs sm:text-sm text-muted-foreground">
          Set your personal teaching workload limits, prep buffer, and booking confirmation preferences alongside your organization’s policies.
        </p>
      </div>

      <div className="space-y-4 pb-6 border-b border-border/40">
        <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
          <CalendarCheck2 className="size-4 text-primary" />
          <span>Personal Booking Rules</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <form.Field name="maxLessonsPerDay">
            {(field) => (
              <div className="space-y-1.5">
                <Label htmlFor="max-lessons-day" className="text-xs font-medium text-muted-foreground">
                  Max Lessons / Day
                </Label>
                <Input
                  id="max-lessons-day"
                  type="number"
                  min={1}
                  max={20}
                  value={field.state.value}
                  onChange={(e) => field.handleChange(Number(e.target.value))}
                  className="h-9 text-xs"
                />
              </div>
            )}
          </form.Field>

          <form.Field name="maxAdvanceBookingDays">
            {(field) => (
              <div className="space-y-1.5">
                <Label htmlFor="max-advance-days" className="text-xs font-medium text-muted-foreground">
                  Max Advance Window (Days)
                </Label>
                <Input
                  id="max-advance-days"
                  type="number"
                  min={1}
                  max={365}
                  value={field.state.value}
                  onChange={(e) => field.handleChange(Number(e.target.value))}
                  className="h-9 text-xs"
                />
              </div>
            )}
          </form.Field>

          <form.Field name="personalBufferMins">
            {(field) => (
              <div className="space-y-1.5">
                <Label htmlFor="personal-buffer-mins" className="text-xs font-medium text-muted-foreground">
                  Extra Prep Buffer (Mins)
                </Label>
                <Input
                  id="personal-buffer-mins"
                  type="number"
                  min={0}
                  max={60}
                  value={field.state.value}
                  onChange={(e) => field.handleChange(Number(e.target.value))}
                  className="h-9 text-xs"
                />
              </div>
            )}
          </form.Field>
        </div>

        <form.Field name="requireManualConfirmation">
          {(field) => (
            <div className="flex items-start justify-between gap-4 pt-3">
              <div className="space-y-0.5">
                <span className="text-xs sm:text-sm font-medium text-foreground">
                  Require Manual Booking Confirmation
                </span>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Hold new student lesson bookings for your personal approval before adding them to your calendar.
                </p>
              </div>
              <Switch
                checked={field.state.value}
                onCheckedChange={(checked) => field.handleChange(checked)}
                aria-label="Require Manual Booking Confirmation"
              />
            </div>
          )}
        </form.Field>

        <form.Field name="bookingInstructions">
          {(field) => (
            <div className="space-y-1.5 pt-2">
              <Label htmlFor="booking-instructions" className="text-xs font-medium text-muted-foreground">
                Pre-Lesson Note for Students &amp; Parents
              </Label>
              <Textarea
                id="booking-instructions"
                rows={3}
                value={field.state.value}
                onChange={(e) => field.handleChange(e.target.value)}
                placeholder="Optional preparation notes or booking expectations shown to learners..."
                className="text-xs resize-none"
              />
            </div>
          )}
        </form.Field>
      </div>

      <div className="flex items-center justify-between pt-2">
        <div>
          {savedSuccess && (
            <span className="flex items-center gap-1.5 text-xs text-primary font-medium animate-in fade-in">
              <Check className="size-3.5" />
              Booking policy saved!
            </span>
          )}
        </div>
        <Button
          type="submit"
          size="sm"
          disabled={updateSettings.isPending}
          className="h-9 px-5 text-xs font-semibold"
        >
          {updateSettings.isPending ? "Saving..." : "Save Booking Policy"}
        </Button>
      </div>
    </form>
  );
}
