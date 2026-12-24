import { useState } from "react";
import { useForm } from "@tanstack/react-form";
import { Check, Landmark } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import {
  useUpdateUserSettingsMutation,
  useUserSettingsQuery,
} from "../../../application/use-user-settings";

export function TeacherPayoutsPanel() {
  const settingsQuery = useUserSettingsQuery();
  const updateSettings = useUpdateUserSettingsMutation();
  const [savedSuccess, setSavedSuccess] = useState(false);

  const teaching = settingsQuery.data?.teaching;
  const payoutSchedules = settingsQuery.data?.catalog?.payoutSchedules ?? [
    { value: "daily", label: "Daily Instant Payouts" },
    { value: "weekly", label: "Weekly (Every Friday)" },
    { value: "biweekly", label: "Bi-weekly (1st & 15th)" },
    { value: "monthly", label: "Monthly (End of month)" },
  ];

  const form = useForm({
    defaultValues: {
      payoutSchedule: teaching?.payoutSchedule ?? "weekly",
      bankAccount: teaching?.bankAccount ?? "",
    },
    onSubmit: async ({ value }) => {
      await updateSettings.mutateAsync({
        teaching: {
          ...(teaching ?? {}),
          payoutSchedule: value.payoutSchedule,
          bankAccount: value.bankAccount.trim() || null,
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
          Payouts
        </h2>
        <p className="mt-1 text-xs sm:text-sm text-muted-foreground">
          Configure your personal educator settlement frequency and payout destination reference.
        </p>
      </div>

      <div className="space-y-4 pb-6 border-b border-border/40">
        <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
          <Landmark className="size-4 text-primary" />
          <span>Educator Payout Preferences</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <form.Field name="payoutSchedule">
            {(field) => (
              <div className="space-y-1.5">
                <Label
                  htmlFor="teacher-payout-schedule"
                  className="text-xs font-medium text-muted-foreground"
                >
                  Payout Cadence
                </Label>
                <Select
                  value={field.state.value}
                  onValueChange={(v) => v && field.handleChange(v)}
                >
                  <SelectTrigger
                    id="teacher-payout-schedule"
                    className="h-9 w-full text-xs"
                  >
                    <SelectValue placeholder="Select cadence" />
                  </SelectTrigger>
                  <SelectContent>
                    {payoutSchedules.map((item) => (
                      <SelectItem
                        key={item.value}
                        value={item.value}
                        className="text-xs"
                      >
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </form.Field>

          <form.Field name="bankAccount">
            {(field) => (
              <div className="space-y-1.5">
                <Label
                  htmlFor="teacher-payout-destination"
                  className="text-xs font-medium text-muted-foreground"
                >
                  Payout Destination Reference
                </Label>
                <Input
                  id="teacher-payout-destination"
                  value={field.state.value}
                  onChange={(e) => field.handleChange(e.target.value)}
                  placeholder="Bank / IBAN / payout reference"
                  className="h-9 text-xs"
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
              Payout preferences saved!
            </span>
          )}
        </div>
        <Button
          type="submit"
          size="sm"
          disabled={updateSettings.isPending}
          className="h-9 px-5 text-xs font-semibold"
        >
          {updateSettings.isPending ? "Saving..." : "Save Payout Settings"}
        </Button>
      </div>
    </form>
  );
}
