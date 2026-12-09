import { useMemo, useState } from "react";
import {
  Check,
  Copy,
  Link2,
  Loader2,
  Mail,
  Plus,
  Send,
  Sparkles,
  UserPlus,
  X,
} from "lucide-react";
import { Button } from "@/shared/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { Textarea } from "@/shared/ui/textarea";
import { toast } from "@/shared/ui/toast";
import { sessionStore } from "@/shared/store";
import {
  useClassroomsQuery,
  useCreateClassroomMutation,
  useOrganizationSubjectsQuery,
} from "@/features/classroom";
import {
  useCreateParentInvitationMutation,
  useOrgTuitionPlansQuery,
} from "../../application/use-parent-invitations";
import {
  formatMinorPrice,
  type CreateParentInvitationResponse,
  type ParentInvitationBillingInterval,
  type ParentInvitationPricingMode,
} from "../../domain/parent-invitation.types";

const WEEKDAYS = [
  { value: 0, label: "Sun" },
  { value: 1, label: "Mon" },
  { value: 2, label: "Tue" },
  { value: 3, label: "Wed" },
  { value: 4, label: "Thu" },
  { value: 5, label: "Fri" },
  { value: 6, label: "Sat" },
];

const CURRENCIES = ["USD", "CAD", "GBP", "EUR", "NGN"];

const BILLING_INTERVAL_LABELS: Record<ParentInvitationBillingInterval, string> =
  {
    monthly: "Monthly",
    quarterly: "Quarterly",
    annually: "Annually",
  };

const FORMAT_LABELS: Record<string, string> = {
  one_on_one: "1-on-1 Private",
  group: "Group Class",
};

export interface InviteParentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  organizationId: string;
  defaultClassroomId?: string;
}

export function InviteParentDialog({
  open,
  onOpenChange,
  organizationId,
  defaultClassroomId,
}: InviteParentDialogProps) {
  const currentUser = sessionStore((s) => s.currentUser?.user);
  const classroomsQuery = useClassroomsQuery(organizationId);
  const subjectsQuery = useOrganizationSubjectsQuery(organizationId);
  const plansQuery = useOrgTuitionPlansQuery(organizationId);
  const createClassroom = useCreateClassroomMutation(organizationId);
  const createInvitation = useCreateParentInvitationMutation(organizationId);

  const activeClassrooms = useMemo(
    () =>
      (classroomsQuery.data ?? []).filter(
        (c) => (c.status ?? "active") === "active",
      ),
    [classroomsQuery.data],
  );
  const subjects = useMemo(
    () => subjectsQuery.data ?? [],
    [subjectsQuery.data],
  );
  const plans = useMemo(() => plansQuery.data ?? [], [plansQuery.data]);

  // Parent details
  const [inviteeEmail, setInviteeEmail] = useState("");
  const [inviteeName, setInviteeName] = useState("");
  const [classroomId, setClassroomId] = useState(defaultClassroomId ?? "");

  // Inline create classroom state
  const [showNewClassroom, setShowNewClassroom] = useState(false);
  const [newClassName, setNewClassName] = useState("");
  const [newClassSubjectId, setNewClassSubjectId] = useState("");
  const [newClassDuration, setNewClassDuration] = useState("60");
  const [newClassMaxStudents, setNewClassMaxStudents] = useState("1");
  const [newClassDays, setNewClassDays] = useState<number[]>([2, 4]);
  const [newClassStartTime, setNewClassStartTime] = useState("16:00");

  // Pricing fields
  const [pricingMode, setPricingMode] =
    useState<ParentInvitationPricingMode>("custom_price");
  const [planId, setPlanId] = useState("");
  const [customAmountMajor, setCustomAmountMajor] = useState("150");
  const [currency, setCurrency] = useState("USD");
  const [billingInterval, setBillingInterval] =
    useState<ParentInvitationBillingInterval>("monthly");
  const [lessonsPerWeek, setLessonsPerWeek] = useState("2");
  const [selectedFormat, setSelectedFormat] = useState("one_on_one");
  const [expiresInDays, setExpiresInDays] = useState("7");
  const [personalNote, setPersonalNote] = useState("");

  // Result state
  const [sentResult, setSentResult] =
    useState<CreateParentInvitationResponse | null>(null);
  const [copied, setCopied] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const effectiveClassroomId =
    classroomId || defaultClassroomId || activeClassrooms[0]?.id || "";
  const effectiveNewClassSubjectId = newClassSubjectId || subjects[0]?.id || "";
  const effectivePlanId = planId || plans[0]?.id || "";

  const selectedClassroom = activeClassrooms.find(
    (c) => c.id === effectiveClassroomId,
  );
  const selectedNewSubject = subjects.find(
    (s) => s.id === effectiveNewClassSubjectId,
  );
  const selectedPlan = plans.find((p) => p.id === effectivePlanId);

  const resetForAnother = () => {
    setSentResult(null);
    setCopied(false);
    setErrorMessage(null);
    setInviteeEmail("");
    setInviteeName("");
    setPersonalNote("");
  };

  const handleClose = (nextOpen: boolean) => {
    if (!nextOpen) {
      resetForAnother();
      setShowNewClassroom(false);
    }
    onOpenChange(nextOpen);
  };

  const toggleNewClassDay = (day: number) => {
    setNewClassDays((prev) =>
      prev.includes(day)
        ? prev.length > 1
          ? prev.filter((d) => d !== day)
          : prev
        : [...prev, day].sort((a, b) => a - b),
    );
  };

  const handleCreateInlineClassroom = async () => {
    setErrorMessage(null);
    if (!newClassName.trim() || !effectiveNewClassSubjectId) {
      setErrorMessage("Please enter a classroom name and select a subject.");
      return;
    }

    const timezone =
      currentUser?.timezone ||
      Intl.DateTimeFormat().resolvedOptions().timeZone ||
      "UTC";

    try {
      const createdName = newClassName.trim();
      await createClassroom.mutateAsync({
        name: createdName,
        subjectId: effectiveNewClassSubjectId,
        primaryTeacherId: currentUser?.id,
        lessonDurationMins: Number(newClassDuration) || 60,
        maxStudents: Math.max(1, Number(newClassMaxStudents) || 1),
        recurrenceDayOfWeek: newClassDays[0] ?? 1,
        recurrenceDaysOfWeek: newClassDays,
        recurrenceStartTime: newClassStartTime,
        recurrenceTimezone: timezone,
        recurrenceIntervalWeeks: 1,
        recurrenceEffectiveFrom: new Date().toISOString().slice(0, 10),
      });
      const refreshed = await classroomsQuery.refetch();
      const matched = (refreshed.data ?? []).find(
        (c) => c.name.trim().toLowerCase() === createdName.toLowerCase(),
      );
      if (matched) {
        setClassroomId(matched.id);
      }
      setLessonsPerWeek(String(newClassDays.length));
      setSelectedFormat(
        Number(newClassMaxStudents) === 1 ? "one_on_one" : "group",
      );
      setShowNewClassroom(false);
      setNewClassName("");
      toast.add({
        title: "Classroom created",
        description: `"${createdName}" is ready and selected for this invitation.`,
        type: "success",
      });
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to create classroom.";
      setErrorMessage(msg);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!inviteeEmail.trim()) {
      setErrorMessage("Please enter the parent's email address.");
      return;
    }
    if (!effectiveClassroomId) {
      setErrorMessage(
        "Please select an existing classroom or create a new one.",
      );
      return;
    }
    if (pricingMode === "existing_plan" && !effectivePlanId) {
      setErrorMessage("Please select an active tuition plan.");
      return;
    }

    const minorAmount =
      pricingMode === "custom_price"
        ? Math.round((Number(customAmountMajor) || 0) * 100)
        : 0;
    if (pricingMode === "custom_price" && minorAmount < 50) {
      setErrorMessage(
        "Custom price must be at least 0.50. Choose 'Free / Billed Offline' for $0 enrollments.",
      );
      return;
    }

    try {
      const result = await createInvitation.mutateAsync({
        inviteeEmail: inviteeEmail.trim().toLowerCase(),
        inviteeName: inviteeName.trim() || undefined,
        classroomId: effectiveClassroomId,
        pricingMode,
        planId: pricingMode === "existing_plan" ? effectivePlanId : undefined,
        priceAmount: pricingMode === "custom_price" ? minorAmount : undefined,
        currency: pricingMode === "custom_price" ? currency : undefined,
        billingInterval:
          pricingMode !== "existing_plan" ? billingInterval : undefined,
        lessonsPerWeek: Math.max(1, Number(lessonsPerWeek) || 2),
        selectedFormat,
        expiresInDays: Math.max(1, Number(expiresInDays) || 7),
        personalNote: personalNote.trim() || undefined,
      });
      setSentResult(result);
      toast.add({
        title: "Parent invitation created",
        description: result.emailSent
          ? `Invitation email sent to ${result.invitation.inviteeEmail}.`
          : "Invitation link created — copy and share it directly with the parent.",
        type: "success",
      });
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Could not send parent invitation.";
      setErrorMessage(msg);
    }
  };

  const handleCopyLink = async () => {
    if (!sentResult?.inviteUrl) return;
    try {
      await navigator.clipboard.writeText(sentResult.inviteUrl);
      setCopied(true);
      toast.add({
        title: "Invite link copied",
        description: "Share this link directly with the parent.",
        type: "success",
      });
      setTimeout(() => setCopied(false), 2500);
    } catch {
      toast.add({
        title: "Copy failed",
        description: "Select and copy the link manually.",
        type: "error",
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UserPlus className="size-5 text-primary" />
            Invite Parent to Enroll
          </DialogTitle>
          <DialogDescription>
            Send a direct enrollment offer with pre-set classroom placement and
            tuition terms (1 child per invite).
          </DialogDescription>
        </DialogHeader>

        {sentResult ? (
          <div className="space-y-5 py-2">
            <div className="flex items-start gap-3 rounded-lg bg-emerald-500/10 px-4 py-3 text-emerald-700 dark:text-emerald-300">
              <Check className="mt-0.5 size-4 shrink-0" />
              <div className="space-y-0.5">
                <p className="text-sm font-semibold">
                  Invitation ready for {sentResult.invitation.inviteeEmail}
                </p>
                <p className="text-xs opacity-90">
                  {sentResult.emailSent
                    ? "We emailed the parent a branded invitation link. You can also copy the direct link below."
                    : "Copy and share the direct invitation link below with the parent."}
                </p>
              </div>
            </div>

            <div className="divide-y divide-border/60 border-y border-border/60 text-sm">
              <div className="flex items-center justify-between py-2.5">
                <span className="text-muted-foreground">Classroom</span>
                <span className="font-medium">
                  {sentResult.invitation.classroomName}
                </span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="text-muted-foreground">Subject</span>
                <span className="font-medium">
                  {sentResult.invitation.subjectName}
                </span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="text-muted-foreground">Tuition Offer</span>
                <span className="font-semibold text-primary">
                  {formatMinorPrice(
                    sentResult.invitation.priceAmount,
                    sentResult.invitation.currency,
                    sentResult.invitation.billingInterval,
                    sentResult.invitation.pricingMode,
                  )}
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <Link2 className="size-3.5" />
                Direct Enrollment Link
              </Label>
              <div className="flex gap-2">
                <Input
                  readOnly
                  value={sentResult.inviteUrl}
                  className="font-mono text-xs"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleCopyLink}
                  className="shrink-0 gap-1.5"
                >
                  {copied ? (
                    <>
                      <Check className="size-4 text-emerald-500" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="size-4" />
                      Copy Link
                    </>
                  )}
                </Button>
              </div>
            </div>

            <DialogFooter className="flex-col gap-2 sm:flex-row">
              <Button
                type="button"
                variant="outline"
                onClick={resetForAnother}
                className="gap-1.5"
              >
                <Plus className="size-4" />
                Send Another Invite
              </Button>
              <Button type="button" onClick={() => handleClose(false)}>
                Done
              </Button>
            </DialogFooter>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            {errorMessage && (
              <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-xs text-destructive">
                {errorMessage}
              </div>
            )}

            {/* Section 1: Parent Details */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="invite-parent-email">
                  Parent Email <span className="text-destructive">*</span>
                </Label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="invite-parent-email"
                    type="email"
                    required
                    placeholder="parent@example.com"
                    value={inviteeEmail}
                    onChange={(e) => setInviteeEmail(e.target.value)}
                    className="pl-9"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="invite-parent-name">
                  Parent Name (Optional)
                </Label>
                <Input
                  id="invite-parent-name"
                  placeholder="e.g., Mrs. Ade"
                  value={inviteeName}
                  onChange={(e) => setInviteeName(e.target.value)}
                />
              </div>
            </div>

            {/* Section 2: Target Classroom (Cardless) */}
            <div className="space-y-3 border-t border-border/60 pt-4">
              <div className="flex items-center justify-between gap-2">
                <Label className="text-sm font-semibold">
                  Target Classroom <span className="text-destructive">*</span>
                </Label>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowNewClassroom((v) => !v)}
                  className="h-7 gap-1 px-2 text-xs text-primary"
                >
                  {showNewClassroom ? (
                    <>
                      <X className="size-3.5" />
                      Choose Existing
                    </>
                  ) : (
                    <>
                      <Plus className="size-3.5" />
                      Create New Classroom
                    </>
                  )}
                </Button>
              </div>

              {showNewClassroom ? (
                <div className="space-y-3 pl-0.5">
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <div className="space-y-1">
                      <Label className="text-xs">Classroom Name</Label>
                      <Input
                        placeholder="e.g., Grade 10 Math (1-on-1)"
                        value={newClassName}
                        onChange={(e) => setNewClassName(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Subject</Label>
                      <Select
                        value={effectiveNewClassSubjectId}
                        onValueChange={(v) => setNewClassSubjectId(v ?? "")}
                      >
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Select subject">
                            {selectedNewSubject
                              ? selectedNewSubject.name
                              : "Select subject"}
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          {subjects.map((subj) => (
                            <SelectItem key={subj.id} value={subj.id}>
                              {subj.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs">Days of Week</Label>
                    <div className="flex flex-wrap gap-1.5">
                      {WEEKDAYS.map((day) => {
                        const active = newClassDays.includes(day.value);
                        return (
                          <button
                            key={day.value}
                            type="button"
                            onClick={() => toggleNewClassDay(day.value)}
                            className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                              active
                                ? "border-primary bg-primary text-primary-foreground"
                                : "border-border bg-transparent text-muted-foreground hover:bg-muted"
                            }`}
                          >
                            {day.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2.5">
                    <div className="space-y-1">
                      <Label className="text-xs">Start Time</Label>
                      <Input
                        type="time"
                        value={newClassStartTime}
                        onChange={(e) => setNewClassStartTime(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Duration (min)</Label>
                      <Input
                        type="number"
                        min={15}
                        max={240}
                        value={newClassDuration}
                        onChange={(e) => setNewClassDuration(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Max Students</Label>
                      <Input
                        type="number"
                        min={1}
                        max={50}
                        value={newClassMaxStudents}
                        onChange={(e) => setNewClassMaxStudents(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <Button
                      type="button"
                      size="sm"
                      onClick={handleCreateInlineClassroom}
                      disabled={createClassroom.isPending}
                      className="gap-1.5"
                    >
                      {createClassroom.isPending ? (
                        <Loader2 className="size-3.5 animate-spin" />
                      ) : (
                        <Sparkles className="size-3.5" />
                      )}
                      Create & Select Classroom
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <Select
                    value={effectiveClassroomId}
                    onValueChange={(v) => setClassroomId(v ?? "")}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select an active classroom...">
                        {selectedClassroom
                          ? `${selectedClassroom.name} (${selectedClassroom.lessonDurationMins} min • cap ${selectedClassroom.maxStudents})`
                          : "Select an active classroom..."}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {activeClassrooms.map((cls) => (
                        <SelectItem key={cls.id} value={cls.id}>
                          {cls.name} ({cls.lessonDurationMins} min • cap{" "}
                          {cls.maxStudents})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {activeClassrooms.length === 0 && (
                    <p className="text-xs text-amber-600 dark:text-amber-400">
                      No active classrooms yet. Click{" "}
                      <strong>+ Create New Classroom</strong> above to create
                      one inline.
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Section 3: Tuition & Pricing (Cardless) */}
            <div className="space-y-3 border-t border-border/60 pt-4">
              <Label className="text-sm font-semibold">Tuition & Pricing</Label>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    {
                      id: "custom_price",
                      label: "Custom Price",
                      hint: "Bespoke rate",
                    },
                    {
                      id: "existing_plan",
                      label: "Existing Plan",
                      hint: "From catalog",
                    },
                    {
                      id: "waived_offline",
                      label: "Free / Offline",
                      hint: "$0 online",
                    },
                  ] as const
                ).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => setPricingMode(mode.id)}
                    className={`rounded-lg border p-2.5 text-left transition-all ${
                      pricingMode === mode.id
                        ? "border-primary bg-primary/10 ring-1 ring-primary"
                        : "border-border bg-transparent hover:bg-muted/40"
                    }`}
                  >
                    <p className="text-xs font-semibold text-foreground">
                      {mode.label}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {mode.hint}
                    </p>
                  </button>
                ))}
              </div>

              {pricingMode === "existing_plan" && (
                <div className="space-y-1.5">
                  <Label className="text-xs">Tuition Plan</Label>
                  <Select
                    value={effectivePlanId}
                    onValueChange={(v) => setPlanId(v ?? "")}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Choose a tuition plan...">
                        {selectedPlan
                          ? `${selectedPlan.name} — ${formatMinorPrice(
                              selectedPlan.priceAmount,
                              selectedPlan.currency,
                              selectedPlan.billingInterval,
                            )}`
                          : "Choose a tuition plan..."}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {plans.map((p) => (
                        <SelectItem key={p.id} value={p.id}>
                          {p.name} —{" "}
                          {formatMinorPrice(
                            p.priceAmount,
                            p.currency,
                            p.billingInterval,
                          )}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {plans.length === 0 && !plansQuery.isLoading && (
                    <p className="text-xs text-muted-foreground">
                      No active tuition plans found. Switch to{" "}
                      <strong>Custom Price</strong> or{" "}
                      <strong>Free / Offline</strong>.
                    </p>
                  )}
                </div>
              )}

              {pricingMode === "custom_price" && (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  <div className="space-y-1">
                    <Label className="text-xs">Amount</Label>
                    <Input
                      type="number"
                      min="1"
                      step="0.01"
                      value={customAmountMajor}
                      onChange={(e) => setCustomAmountMajor(e.target.value)}
                      placeholder="150.00"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Currency</Label>
                    <Select
                      value={currency}
                      onValueChange={(v) => setCurrency(v ?? "USD")}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue>{currency}</SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        {CURRENCIES.map((c) => (
                          <SelectItem key={c} value={c}>
                            {c}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Billing Cycle</Label>
                    <Select
                      value={billingInterval}
                      onValueChange={(v) =>
                        setBillingInterval(
                          (v as ParentInvitationBillingInterval) ?? "monthly",
                        )
                      }
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue>
                          {BILLING_INTERVAL_LABELS[billingInterval]}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="monthly">Monthly</SelectItem>
                        <SelectItem value="quarterly">Quarterly</SelectItem>
                        <SelectItem value="annually">Annually</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              )}

              {pricingMode === "waived_offline" && (
                <p className="text-xs text-muted-foreground">
                  The parent will confirm enrollment online with{" "}
                  <strong>$0 due</strong>. Use this for scholarships or families
                  billed offline.
                </p>
              )}

              <div className="grid grid-cols-3 gap-2.5 pt-1">
                <div className="space-y-1">
                  <Label className="text-xs">Format</Label>
                  <Select
                    value={selectedFormat}
                    onValueChange={(v) => setSelectedFormat(v ?? "one_on_one")}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue>
                        {FORMAT_LABELS[selectedFormat] ?? selectedFormat}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="one_on_one">1-on-1 Private</SelectItem>
                      <SelectItem value="group">Group Class</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Lessons / Week</Label>
                  <Input
                    type="number"
                    min={1}
                    max={14}
                    value={lessonsPerWeek}
                    onChange={(e) => setLessonsPerWeek(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Expires (Days)</Label>
                  <Input
                    type="number"
                    min={1}
                    max={60}
                    value={expiresInDays}
                    onChange={(e) => setExpiresInDays(e.target.value)}
                  />
                </div>
              </div>
            </div>

            {/* Section 4: Personal Note */}
            <div className="space-y-1.5 border-t border-border/60 pt-4">
              <Label htmlFor="invite-personal-note">
                Personal Note (Optional)
              </Label>
              <Textarea
                id="invite-personal-note"
                rows={2}
                placeholder="e.g., Excited to welcome your family to our Grade 10 Math program!"
                value={personalNote}
                onChange={(e) => setPersonalNote(e.target.value)}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => handleClose(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={createInvitation.isPending}
                className="gap-1.5"
              >
                {createInvitation.isPending ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Send className="size-4" />
                )}
                Send Parent Invitation
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
