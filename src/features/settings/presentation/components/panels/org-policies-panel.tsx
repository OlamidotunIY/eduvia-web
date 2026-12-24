import { useState } from "react";
import { useForm } from "@tanstack/react-form";
import { Check, Loader2, ShieldCheck } from "lucide-react";
import { sessionStore } from "@/shared/store";
import {
  ReadOnlyPermissionBanner,
  useFeature,
} from "@/shared/composites/rbac";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { Switch } from "@/shared/ui/switch";
import { useOrgPolicyQuery } from "../../../application/queries/use-org-policy.query";
import { useUpdateOrgPolicyMutation } from "../../../application/mutations/use-update-org-policy.mutation";

export function OrgPoliciesPanel() {
  const orgId = sessionStore((s) => s.currentUser?.activeOrganization?.id);
  const access = useFeature("org.policies");
  const canEdit = access.canManage;

  const policyQuery = useOrgPolicyQuery(orgId, access.canView);
  const updateMutation = useUpdateOrgPolicyMutation(orgId);
  const [savedSuccess, setSavedSuccess] = useState(false);

  const policy = policyQuery.data;

  const form = useForm({
    defaultValues: {
      minimumBookingNoticeHours: policy?.minimumBookingNoticeHours ?? 24,
      cancellationWindowHours: policy?.cancellationWindowHours ?? 48,
      noShowWaitMinutes: policy?.noShowWaitMinutes ?? 15,
      autoRescheduleOnNoShow: policy?.autoRescheduleOnNoShow ?? true,
      lessonPlanRequired: policy?.lessonPlanRequired ?? false,
      reportRequiredWithinHours: policy?.reportRequiredWithinHours ?? 24,
    },
    onSubmit: async ({ value }) => {
      if (!canEdit) return;
      await updateMutation.mutateAsync({
        minimumBookingNoticeHours: Number(value.minimumBookingNoticeHours),
        cancellationWindowHours: Number(value.cancellationWindowHours),
        noShowWaitMinutes: Number(value.noShowWaitMinutes),
        autoRescheduleOnNoShow: value.autoRescheduleOnNoShow,
        lessonPlanRequired: value.lessonPlanRequired,
        reportRequiredWithinHours: Number(value.reportRequiredWithinHours),
      });
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    },
  });

  if (policyQuery.isLoading) {
    return (
      <div className="flex items-center gap-2 py-12 text-xs text-muted-foreground">
        <Loader2 className="size-4 animate-spin text-primary" />
        <span>Loading organization policies…</span>
      </div>
    );
  }

  return (
    <form
      key={`${orgId}-${policy?.minimumBookingNoticeHours}-${policy?.cancellationWindowHours}-${policy?.noShowWaitMinutes}-${policy?.autoRescheduleOnNoShow}-${policy?.lessonPlanRequired}-${policy?.reportRequiredWithinHours}`}
      onSubmit={(e) => {
        e.preventDefault();
        e.stopPropagation();
        void form.handleSubmit();
      }}
      className="space-y-8 w-full"
    >
      <div className="border-b border-border/50 pb-5">
        <h2 className="font-heading text-xl font-bold tracking-tight text-foreground">
          Policies
        </h2>
        <p className="mt-1 text-xs sm:text-sm text-muted-foreground">
          Manage organization-wide booking notice, cancellation windows, no-show handling, lesson plan requirements, and report SLAs.
        </p>
      </div>

      {access.isReadOnly ? (
        <ReadOnlyPermissionBanner featureLabel="Organization Policies" />
      ) : null}

      <div className="space-y-4 pb-6 border-b border-border/40">
        <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
          <ShieldCheck className="size-4 text-primary" />
          <span>Booking, Attendance &amp; Reporting Rules</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <form.Field name="minimumBookingNoticeHours">
            {(field) => (
              <div className="space-y-1.5">
                <Label htmlFor="min-booking-notice" className="text-xs font-medium text-muted-foreground">
                  Minimum Booking Notice (Hours)
                </Label>
                <Input
                  id="min-booking-notice"
                  type="number"
                  min={0}
                  max={168}
                  disabled={!canEdit}
                  value={field.state.value}
                  onChange={(e) => field.handleChange(Number(e.target.value))}
                  className="h-9 text-xs"
                />
              </div>
            )}
          </form.Field>

          <form.Field name="cancellationWindowHours">
            {(field) => (
              <div className="space-y-1.5">
                <Label htmlFor="cancellation-window" className="text-xs font-medium text-muted-foreground">
                  Cancellation Window (Hours)
                </Label>
                <Input
                  id="cancellation-window"
                  type="number"
                  min={0}
                  max={336}
                  disabled={!canEdit}
                  value={field.state.value}
                  onChange={(e) => field.handleChange(Number(e.target.value))}
                  className="h-9 text-xs"
                />
              </div>
            )}
          </form.Field>

          <form.Field name="noShowWaitMinutes">
            {(field) => (
              <div className="space-y-1.5">
                <Label htmlFor="no-show-wait" className="text-xs font-medium text-muted-foreground">
                  No-Show Wait Time (Minutes)
                </Label>
                <Input
                  id="no-show-wait"
                  type="number"
                  min={0}
                  max={120}
                  disabled={!canEdit}
                  value={field.state.value}
                  onChange={(e) => field.handleChange(Number(e.target.value))}
                  className="h-9 text-xs"
                />
              </div>
            )}
          </form.Field>

          <form.Field name="reportRequiredWithinHours">
            {(field) => (
              <div className="space-y-1.5">
                <Label htmlFor="report-sla" className="text-xs font-medium text-muted-foreground">
                  Report Required Within (Hours)
                </Label>
                <Input
                  id="report-sla"
                  type="number"
                  min={1}
                  max={168}
                  disabled={!canEdit}
                  value={field.state.value}
                  onChange={(e) => field.handleChange(Number(e.target.value))}
                  className="h-9 text-xs"
                />
              </div>
            )}
          </form.Field>
        </div>

        <div className="divide-y divide-border/30 pt-2">
          <form.Field name="autoRescheduleOnNoShow">
            {(field) => (
              <div className="flex items-start justify-between gap-4 py-3">
                <div className="space-y-0.5">
                  <span className="text-xs sm:text-sm font-medium text-foreground">
                    Auto-Reschedule on No-Show
                  </span>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Automatically offer or queue a replacement session when a no-show occurs.
                  </p>
                </div>
                <Switch
                  disabled={!canEdit}
                  checked={field.state.value}
                  onCheckedChange={(checked) => field.handleChange(checked)}
                  aria-label="Auto-Reschedule on No-Show"
                />
              </div>
            )}
          </form.Field>

          <form.Field name="lessonPlanRequired">
            {(field) => (
              <div className="flex items-start justify-between gap-4 py-3">
                <div className="space-y-0.5">
                  <span className="text-xs sm:text-sm font-medium text-foreground">
                    Lesson Plan Required
                  </span>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Require educators to attach a lesson plan before starting a live classroom session.
                  </p>
                </div>
                <Switch
                  disabled={!canEdit}
                  checked={field.state.value}
                  onCheckedChange={(checked) => field.handleChange(checked)}
                  aria-label="Lesson Plan Required"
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
              Organization policies updated!
            </span>
          )}
        </div>
        <Button
          type="submit"
          size="sm"
          disabled={!canEdit || updateMutation.isPending}
          className="h-9 px-5 text-xs font-semibold"
        >
          {updateMutation.isPending ? "Saving..." : "Save Policies"}
        </Button>
      </div>
    </form>
  );
}
