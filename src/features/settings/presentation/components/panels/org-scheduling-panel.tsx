import { useState } from "react";
import { useForm } from "@tanstack/react-form";
import { Check, Clock, Loader2, Sparkles } from "lucide-react";
import { sessionStore } from "@/shared/store";
import {
  ReadOnlyPermissionBanner,
  useFeature,
} from "@/shared/composites/rbac";
import { Button } from "@/shared/ui/button";
import { Label } from "@/shared/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { Switch } from "@/shared/ui/switch";
import { useOrgSettingsQuery } from "../../../application/queries/use-org-settings.query";
import { useUpdateOrgSettingsMutation } from "../../../application/mutations/use-update-org-settings.mutation";

export function OrgSchedulingPanel() {
  const orgId = sessionStore((s) => s.currentUser?.activeOrganization?.id);
  const access = useFeature("org.schedulingAutomation");
  const canEdit = access.canManage;

  const settingsQuery = useOrgSettingsQuery(orgId, access.canView);
  const updateMutation = useUpdateOrgSettingsMutation(orgId);
  const [savedSuccess, setSavedSuccess] = useState(false);

  const data = settingsQuery.data;
  const durations = data?.catalog?.lessonDurations ?? [
    { value: "30", label: "30 minutes" },
    { value: "45", label: "45 minutes" },
    { value: "60", label: "1 hour (60 mins)" },
    { value: "90", label: "1.5 hours (90 mins)" },
    { value: "120", label: "2 hours (120 mins)" },
  ];
  const buffers = data?.catalog?.bufferTimes ?? [
    { value: "0", label: "No buffer" },
    { value: "5", label: "5 minutes" },
    { value: "10", label: "10 minutes" },
    { value: "15", label: "15 minutes" },
    { value: "30", label: "30 minutes" },
  ];

  const form = useForm({
    defaultValues: {
      defaultLessonDurationMins: String(data?.defaultLessonDurationMins ?? 60),
      lessonBufferMins: String(data?.lessonBufferMins ?? 10),
      aiLessonNoteDrafting: data?.aiLessonNoteDrafting ?? true,
      autoRecordLiveLessons: data?.autoRecordLiveLessons ?? false,
      instantStudentBooking: data?.instantStudentBooking ?? false,
    },
    onSubmit: async ({ value }) => {
      if (!canEdit) return;
      await updateMutation.mutateAsync({
        defaultLessonDurationMins: Number(value.defaultLessonDurationMins),
        lessonBufferMins: Number(value.lessonBufferMins),
        aiLessonNoteDrafting: value.aiLessonNoteDrafting,
        autoRecordLiveLessons: value.autoRecordLiveLessons,
        instantStudentBooking: value.instantStudentBooking,
      });
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    },
  });

  if (settingsQuery.isLoading) {
    return (
      <div className="flex items-center gap-2 py-12 text-xs text-muted-foreground">
        <Loader2 className="size-4 animate-spin text-primary" />
        <span>Loading organization scheduling &amp; automation settings…</span>
      </div>
    );
  }

  return (
    <form
      key={`${orgId}-${data?.defaultLessonDurationMins}-${data?.lessonBufferMins}-${data?.aiLessonNoteDrafting}-${data?.autoRecordLiveLessons}-${data?.instantStudentBooking}`}
      onSubmit={(e) => {
        e.preventDefault();
        e.stopPropagation();
        void form.handleSubmit();
      }}
      className="space-y-8 w-full"
    >
      <div className="border-b border-border/50 pb-5">
        <h2 className="font-heading text-xl font-bold tracking-tight text-foreground">
          Scheduling &amp; Automation
        </h2>
        <p className="mt-1 text-xs sm:text-sm text-muted-foreground">
          Configure organization-wide default lesson durations, session buffers, and classroom booking automations.
        </p>
      </div>

      {access.isReadOnly ? (
        <ReadOnlyPermissionBanner featureLabel="Scheduling & Automation" />
      ) : null}

      <div className="space-y-4 pb-6 border-b border-border/40">
        <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
          <Clock className="size-4 text-primary" />
          <span>Scheduling Defaults</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <form.Field name="defaultLessonDurationMins">
            {(field) => (
              <div className="space-y-1.5">
                <Label htmlFor="org-duration" className="text-xs font-medium text-muted-foreground">
                  Default Lesson Duration
                </Label>
                <Select
                  disabled={!canEdit}
                  value={field.state.value}
                  onValueChange={(v) => v && field.handleChange(v)}
                >
                  <SelectTrigger id="org-duration" className="h-9 w-full text-xs">
                    <SelectValue placeholder="Select duration" />
                  </SelectTrigger>
                  <SelectContent>
                    {durations.map((item) => (
                      <SelectItem key={item.value} value={item.value} className="text-xs">
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </form.Field>

          <form.Field name="lessonBufferMins">
            {(field) => (
              <div className="space-y-1.5">
                <Label htmlFor="org-buffer" className="text-xs font-medium text-muted-foreground">
                  Buffer Between Lessons
                </Label>
                <Select
                  disabled={!canEdit}
                  value={field.state.value}
                  onValueChange={(v) => v && field.handleChange(v)}
                >
                  <SelectTrigger id="org-buffer" className="h-9 w-full text-xs">
                    <SelectValue placeholder="Select buffer" />
                  </SelectTrigger>
                  <SelectContent>
                    {buffers.map((item) => (
                      <SelectItem key={item.value} value={item.value} className="text-xs">
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </form.Field>
        </div>
      </div>

      <div className="space-y-4 pb-6 border-b border-border/40">
        <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
          <Sparkles className="size-4 text-primary" />
          <span>Classroom &amp; Booking Automation</span>
        </h3>

        <div className="divide-y divide-border/30">
          <form.Field name="aiLessonNoteDrafting">
            {(field) => (
              <div className="flex items-start justify-between gap-4 py-3">
                <div className="space-y-0.5">
                  <span className="text-xs sm:text-sm font-medium text-foreground">
                    AI Lesson Note Drafting
                  </span>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Automatically draft structured lesson summaries and progress remarks after sessions finish.
                  </p>
                </div>
                <Switch
                  disabled={!canEdit}
                  checked={field.state.value}
                  onCheckedChange={(checked) => field.handleChange(checked)}
                  aria-label="AI Lesson Note Drafting"
                />
              </div>
            )}
          </form.Field>

          <form.Field name="autoRecordLiveLessons">
            {(field) => (
              <div className="flex items-start justify-between gap-4 py-3">
                <div className="space-y-0.5">
                  <span className="text-xs sm:text-sm font-medium text-foreground">
                    Auto-Record Live Lessons
                  </span>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Record classroom sessions automatically for learner review and quality oversight.
                  </p>
                </div>
                <Switch
                  disabled={!canEdit}
                  checked={field.state.value}
                  onCheckedChange={(checked) => field.handleChange(checked)}
                  aria-label="Auto-Record Live Lessons"
                />
              </div>
            )}
          </form.Field>

          <form.Field name="instantStudentBooking">
            {(field) => (
              <div className="flex items-start justify-between gap-4 py-3">
                <div className="space-y-0.5">
                  <span className="text-xs sm:text-sm font-medium text-foreground">
                    Instant Student Booking
                  </span>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Allow parents and enrolled learners to confirm open slots immediately without manual approval.
                  </p>
                </div>
                <Switch
                  disabled={!canEdit}
                  checked={field.state.value}
                  onCheckedChange={(checked) => field.handleChange(checked)}
                  aria-label="Instant Student Booking"
                />
              </div>
            )}
          </form.Field>
        </div>
      </div>

      <div className="flex items-center justify-between pt-2">
        <div>
          {savedSuccess && (
            <span className="flex items-center gap-1.5 text-xs text-primary font-medium animate-in fade-in">
              <Check className="size-3.5" />
              Organization scheduling settings saved!
            </span>
          )}
        </div>
        <Button
          type="submit"
          size="sm"
          disabled={!canEdit || updateMutation.isPending}
          className="h-9 px-5 text-xs font-semibold"
        >
          {updateMutation.isPending ? "Saving..." : "Save Settings"}
        </Button>
      </div>
    </form>
  );
}
