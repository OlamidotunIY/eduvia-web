import { useEffect, useState } from "react";
import { Users, GraduationCap, Check } from "lucide-react";
import { Label } from "@/shared/ui/label";
import { Switch } from "@/shared/ui/switch";
import { Button } from "@/shared/ui/button";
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

export function FamilyPreferencesPanel() {
  const settingsQuery = useUserSettingsQuery();
  const updateSettings = useUpdateUserSettingsMutation();

  const [requireApproval, setRequireApproval] = useState(true);
  const [primaryCurriculum, setPrimaryCurriculum] = useState("cambridge");
  const [recordSessions, setRecordSessions] = useState(true);
  const [simplifiedLogin, setSimplifiedLogin] = useState(true);
  const [digestDay, setDigestDay] = useState("friday");
  const [savedSuccess, setSavedSuccess] = useState(false);

  useEffect(() => {
    const f = settingsQuery.data?.family as Record<string, unknown> | undefined;
    if (!f) return;
    if (typeof f.requireApproval === "boolean") setRequireApproval(f.requireApproval);
    if (typeof f.primaryCurriculum === "string") setPrimaryCurriculum(f.primaryCurriculum);
    if (typeof f.recordSessions === "boolean") setRecordSessions(f.recordSessions);
    if (typeof f.simplifiedLogin === "boolean") setSimplifiedLogin(f.simplifiedLogin);
    if (typeof f.digestDay === "string") setDigestDay(f.digestDay);
  }, [settingsQuery.data]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateSettings.mutateAsync({
      family: {
        requireApproval,
        primaryCurriculum,
        recordSessions,
        simplifiedLogin,
        digestDay,
      },
    });
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  return (
    <form onSubmit={handleSave} className="space-y-8 max-w-3xl">
      {/* Header */}
      <div className="border-b border-border/50 pb-5">
        <h2 className="font-heading text-xl font-bold tracking-tight text-foreground">
          Family & Children Preferences
        </h2>
        <p className="mt-1 text-xs sm:text-sm text-muted-foreground">
          Configure parental supervision rules, curriculum standards, and lesson recording permissions.
        </p>
      </div>

      {/* Parental Oversight & Safety */}
      <div className="space-y-4 pb-6 border-b border-border/40">
        <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
          <Users className="size-4 text-primary" />
          <span>Parental Oversight & Safety</span>
        </h3>

        <div className="divide-y divide-border/30">
          <div className="flex items-start justify-between gap-4 py-3">
            <div className="space-y-0.5">
              <span className="text-xs sm:text-sm font-medium text-foreground">
                Require Parent Approval for New Tutor Bookings
              </span>
              <p className="text-xs text-muted-foreground leading-relaxed">
                When enabled, sessions scheduled by students or recommended by tutors require your confirmation before billing.
              </p>
            </div>
            <Switch
              checked={requireApproval}
              onCheckedChange={setRequireApproval}
              aria-label="Toggle Booking Approval"
            />
          </div>

          <div className="flex items-start justify-between gap-4 py-3">
            <div className="space-y-0.5">
              <span className="text-xs sm:text-sm font-medium text-foreground">
                Automatic Lesson Recording & Playback
              </span>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Securely store video and board recordings of lessons for 90 days for child review and parental safety checks.
              </p>
            </div>
            <Switch
              checked={recordSessions}
              onCheckedChange={setRecordSessions}
              aria-label="Toggle Lesson Recording"
            />
          </div>

          <div className="flex items-start justify-between gap-4 py-3">
            <div className="space-y-0.5">
              <span className="text-xs sm:text-sm font-medium text-foreground">
                Child Login with Simplified Credentials
              </span>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Allow enrolled children to sign in to their student portal using their assigned student ID without requiring an email address.
              </p>
            </div>
            <Switch
              checked={simplifiedLogin}
              onCheckedChange={setSimplifiedLogin}
              aria-label="Toggle Simplified Login"
            />
          </div>
        </div>
      </div>

      {/* Curriculum Standard */}
      <div className="space-y-4 pb-6 border-b border-border/40">
        <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
          <GraduationCap className="size-4 text-primary" />
          <span>Curriculum Standards & Alignment</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="curriculum-select" className="text-xs font-medium text-muted-foreground">
              Default Curriculum Framework
            </Label>
            <Select value={primaryCurriculum} onValueChange={(v) => v && setPrimaryCurriculum(v)}>
              <SelectTrigger id="curriculum-select" className="h-9 w-full text-xs">
                <SelectValue placeholder="Select curriculum" />
              </SelectTrigger>
              <SelectContent>
                {(settingsQuery.data?.catalog?.curriculums ?? []).map((item) => (
                  <SelectItem key={item.value} value={item.value} className="text-xs">
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-[11px] text-muted-foreground">
              Applied automatically to topics, progress benchmarks, and assessment tests.
            </p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="digest-day" className="text-xs font-medium text-muted-foreground">
              Weekly Progress Report Delivery
            </Label>
            <Select value={digestDay} onValueChange={(v) => v && setDigestDay(v)}>
              <SelectTrigger id="digest-day" className="h-9 w-full text-xs">
                <SelectValue placeholder="Select day" />
              </SelectTrigger>
              <SelectContent>
                {(settingsQuery.data?.catalog?.digestDays ?? []).map((item) => (
                  <SelectItem key={item.value} value={item.value} className="text-xs">
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* Action Footer */}
      <div className="flex items-center justify-between pt-2">
        <div>
          {savedSuccess && (
            <span className="flex items-center gap-1.5 text-xs text-primary font-medium animate-in fade-in">
              <Check className="size-3.5" />
              Family preferences saved!
            </span>
          )}
        </div>
        <Button type="submit" size="sm" className="h-9 px-5 text-xs font-semibold">
          Save Preferences
        </Button>
      </div>
    </form>
  );
}
