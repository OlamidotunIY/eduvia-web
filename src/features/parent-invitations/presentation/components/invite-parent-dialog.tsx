import { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  Copy,
  CreditCard,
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

const STEPS = [
  { id: 1, label: "Parent", icon: Mail },
  { id: 2, label: "Classroom", icon: BookOpen },
  { id: 3, label: "Tuition", icon: CreditCard },
] as const;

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

  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Step 1 — Parent details
  const [inviteeEmail, setInviteeEmail] = useState("");
  const [inviteeName, setInviteeName] = useState("");
  const [personalNote, setPersonalNote] = useState("");

  // Step 2 — Classroom
  const [classroomId, setClassroomId] = useState(defaultClassroomId ?? "");
  const [showNewClassroom, setShowNewClassroom] = useState(false);
  const [newClassName, setNewClassName] = useState("");
  const [newClassSubjectId, setNewClassSubjectId] = useState("");
  const [newClassDuration, setNewClassDuration] = useState("60");
  const [newClassMaxStudents, setNewClassMaxStudents] = useState("1");
  const [newClassDays, setNewClassDays] = useState<number[]>([2, 4]);
  const [newClassStartTime, setNewClassStartTime] = useState("16:00");

  // Step 3 — Tuition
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
  const selectedPlan = plans.find((p) => p.id === effectivePlanId);

  const resetForAnother = () => {
    setStep(1);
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
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to create classroom.",
      );
    }
  };

  const handleNextStep = () => {
    setErrorMessage(null);
    if (step === 1) {
      const trimmed = inviteeEmail.trim();
      if (!trimmed || !trimmed.includes("@")) {
        setErrorMessage("Please enter a valid parent email address.");
        return;
      }
      setStep(2);
      return;
    }
    if (step === 2) {
      if (!effectiveClassroomId) {
        setErrorMessage("Select an existing classroom or create a new one.");
        return;
      }
      setStep(3);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (step < 3) {
      handleNextStep();
      return;
    }
    setErrorMessage(null);

    if (!inviteeEmail.trim()) {
      setErrorMessage("Please enter the parent's email address.");
      setStep(1);
      return;
    }
    if (!effectiveClassroomId) {
      setErrorMessage("Please select a classroom.");
      setStep(2);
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
        "Custom price must be at least 0.50. Choose 'Waived / Offline' for free enrollments.",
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
      setErrorMessage(
        err instanceof Error ? err.message : "Could not send parent invitation.",
      );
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

  const summaryPriceLabel = useMemo(() => {
    if (pricingMode === "waived_offline") return "Free / Billed Offline";
    if (pricingMode === "existing_plan" && selectedPlan) {
      return `${formatMinorPrice(selectedPlan.priceAmount, selectedPlan.currency)} / ${selectedPlan.billingInterval}`;
    }
    const minor = Math.round((Number(customAmountMajor) || 0) * 100);
    return `${formatMinorPrice(minor, currency)} / ${BILLING_INTERVAL_LABELS[billingInterval].toLowerCase()}`;
  }, [billingInterval, currency, customAmountMajor, pricingMode, selectedPlan]);

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-h-[92dvh] min-h-[540px] overflow-y-auto p-0 sm:max-w-2xl border-border/80 bg-card">
        {/* Clean Branded Header */}
        <div className="border-b border-border/70 px-6 pt-6 pb-4">
          <DialogHeader className="gap-1.5 text-left">
            <div className="flex items-center gap-2.5">
              <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/20">
                <UserPlus className="size-4" />
              </div>
              <div>
                <DialogTitle className="font-heading text-lg font-semibold tracking-tight">
                  Invite Parent to Enroll
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground">
                  Create a direct enrollment link with classroom placement and tuition terms.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          {/* 3-Step Pill Stepper */}
          {!sentResult && (
            <div className="mt-4 grid grid-cols-3 gap-2">
              {STEPS.map((s) => {
                const Icon = s.icon;
                const isActive = step === s.id;
                const isCompleted = step > s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      if (s.id < step) {
                        setErrorMessage(null);
                        setStep(s.id as 1 | 2 | 3);
                      }
                    }}
                    className={`flex items-center justify-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-medium transition-colors ${
                      isActive
                        ? "border-primary/40 bg-primary/10 text-primary"
                        : isCompleted
                          ? "border-border bg-muted/50 text-foreground hover:bg-muted cursor-pointer"
                          : "border-border/60 bg-background/40 text-muted-foreground cursor-default"
                    }`}
                  >
                    {isCompleted ? (
                      <Check className="size-3.5 text-primary" />
                    ) : (
                      <Icon className="size-3.5" />
                    )}
                    <span>{s.label}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Body */}
        <div className="px-6 py-5">
          {sentResult ? (
            <div className="space-y-5">
              <div className="flex items-start gap-3 rounded-xl border border-primary/25 bg-primary/10 px-4 py-3.5 text-foreground">
                <div className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                  <Check className="size-3.5" />
                </div>
                <div className="space-y-0.5">
                  <p className="text-sm font-semibold">
                    Invitation ready for {sentResult.invitation.inviteeEmail}
                  </p>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {sentResult.emailSent
                      ? "We emailed the parent their enrollment link. You can also copy and share it directly below."
                      : "Share the direct enrollment link below with the parent."}
                  </p>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-muted-foreground">
                  Direct enrollment link
                </Label>
                <div className="flex items-center gap-2">
                  <div className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-border bg-muted/40 px-3 py-2 text-xs font-mono text-foreground">
                    <Link2 className="size-3.5 shrink-0 text-muted-foreground" />
                    <span className="truncate">{sentResult.inviteUrl}</span>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={handleCopyLink}
                    className="shrink-0 gap-1.5"
                  >
                    {copied ? (
                      <>
                        <Check className="size-3.5 text-primary" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="size-3.5" />
                        Copy
                      </>
                    )}
                  </Button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-border/70 pt-4">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={resetForAnother}
                >
                  Invite another parent
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => handleClose(false)}
                >
                  Done
                </Button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              {errorMessage && (
                <div className="flex items-start justify-between gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-xs text-destructive">
                  <span>{errorMessage}</span>
                  <button
                    type="button"
                    onClick={() => setErrorMessage(null)}
                    className="shrink-0 opacity-70 hover:opacity-100"
                  >
                    <X className="size-3.5" />
                  </button>
                </div>
              )}

              {/* STEP 1: Parent Details */}
              {step === 1 && (
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="parent-email" className="text-xs font-medium">
                      Parent email address <span className="text-destructive">*</span>
                    </Label>
                    <div className="relative">
                      <Mail className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        id="parent-email"
                        type="email"
                        placeholder="parent@example.com"
                        value={inviteeEmail}
                        onChange={(e) => setInviteeEmail(e.target.value)}
                        className="pl-9"
                        autoFocus
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="parent-name" className="text-xs font-medium">
                      Parent name <span className="text-muted-foreground font-normal">(optional)</span>
                    </Label>
                    <Input
                      id="parent-name"
                      type="text"
                      placeholder="e.g. Sarah Johnson"
                      value={inviteeName}
                      onChange={(e) => setInviteeName(e.target.value)}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="parent-note" className="text-xs font-medium">
                      Personal note <span className="text-muted-foreground font-normal">(optional)</span>
                    </Label>
                    <Textarea
                      id="parent-note"
                      rows={3}
                      placeholder="Welcome! Here is your enrollment link for this term..."
                      value={personalNote}
                      onChange={(e) => setPersonalNote(e.target.value)}
                      className="resize-none text-sm"
                    />
                  </div>
                </div>
              )}

              {/* STEP 2: Classroom Placement */}
              {step === 2 && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs font-medium">
                      Select classroom <span className="text-destructive">*</span>
                    </Label>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-7 gap-1 px-2 text-xs text-primary"
                      onClick={() => setShowNewClassroom((v) => !v)}
                    >
                      {showNewClassroom ? (
                        <>
                          <X className="size-3.5" />
                          Cancel new classroom
                        </>
                      ) : (
                        <>
                          <Plus className="size-3.5" />
                          Create new classroom
                        </>
                      )}
                    </Button>
                  </div>

                  {!showNewClassroom ? (
                    <div className="space-y-3">
                      <Select
                        value={effectiveClassroomId}
                        onValueChange={(v) => v && setClassroomId(v)}
                      >
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Choose an active classroom">
                            {activeClassrooms.find((c) => c.id === effectiveClassroomId)?.name ??
                              "Choose an active classroom"}
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          {activeClassrooms.map((c) => (
                            <SelectItem key={c.id} value={c.id}>
                              {c.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>

                      {activeClassrooms.length === 0 && (
                        <p className="rounded-lg border border-dashed border-border bg-muted/30 p-3 text-center text-xs text-muted-foreground">
                          No active classrooms yet. Click <strong>Create new classroom</strong> above to set one up right here.
                        </p>
                      )}

                      <div className="grid grid-cols-2 gap-3 pt-1">
                        <div className="space-y-1.5">
                          <Label className="text-xs font-medium">Class format</Label>
                          <Select
                            value={selectedFormat}
                            onValueChange={(v) => v && setSelectedFormat(v)}
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {Object.entries(FORMAT_LABELS).map(([k, label]) => (
                                <SelectItem key={k} value={k}>
                                  {label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="space-y-1.5">
                          <Label className="text-xs font-medium">Lessons / week</Label>
                          <Input
                            type="number"
                            min={1}
                            max={14}
                            value={lessonsPerWeek}
                            onChange={(e) => setLessonsPerWeek(e.target.value)}
                          />
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3.5 rounded-xl border border-border bg-muted/30 p-4">
                      <div className="space-y-1.5">
                        <Label className="text-xs font-medium">Classroom name</Label>
                        <Input
                          placeholder="e.g. Grade 10 Math — Evening"
                          value={newClassName}
                          onChange={(e) => setNewClassName(e.target.value)}
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                          <Label className="text-xs font-medium">Subject</Label>
                          <Select
                            value={effectiveNewClassSubjectId}
                            onValueChange={(v) => v && setNewClassSubjectId(v)}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Subject" />
                            </SelectTrigger>
                            <SelectContent>
                              {subjects.map((s) => (
                                <SelectItem key={s.id} value={s.id}>
                                  {s.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs font-medium">Start time</Label>
                          <Input
                            type="time"
                            value={newClassStartTime}
                            onChange={(e) => setNewClassStartTime(e.target.value)}
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                          <Label className="text-xs font-medium">Duration (mins)</Label>
                          <Input
                            type="number"
                            min={15}
                            step={15}
                            value={newClassDuration}
                            onChange={(e) => setNewClassDuration(e.target.value)}
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs font-medium">Max students</Label>
                          <Input
                            type="number"
                            min={1}
                            value={newClassMaxStudents}
                            onChange={(e) => setNewClassMaxStudents(e.target.value)}
                          />
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-xs font-medium">Class days</Label>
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
                                    : "border-border bg-background text-muted-foreground hover:text-foreground"
                                }`}
                              >
                                {day.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <Button
                        type="button"
                        size="sm"
                        className="w-full"
                        onClick={handleCreateInlineClassroom}
                        disabled={createClassroom.isPending}
                      >
                        {createClassroom.isPending ? (
                          <Loader2 className="mr-2 size-3.5 animate-spin" />
                        ) : (
                          <Plus className="mr-2 size-3.5" />
                        )}
                        Save &amp; select classroom
                      </Button>
                    </div>
                  )}
                </div>
              )}

              {/* STEP 3: Tuition & Review */}
              {step === 3 && (
                <div className="space-y-4">
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        {
                          value: "custom_price",
                          label: "Custom Price",
                          sub: "Set custom rate",
                        },
                        {
                          value: "existing_plan",
                          label: "Tuition Plan",
                          sub: "Use saved plan",
                        },
                        {
                          value: "waived_offline",
                          label: "Waived",
                          sub: "Free / offline",
                        },
                      ] as const
                    ).map((mode) => {
                      const active = pricingMode === mode.value;
                      return (
                        <button
                          key={mode.value}
                          type="button"
                          onClick={() => setPricingMode(mode.value)}
                          className={`rounded-xl border p-3 text-left transition-colors ${
                            active
                              ? "border-primary bg-primary/10 text-foreground"
                              : "border-border bg-background/50 text-muted-foreground hover:border-border/90 hover:text-foreground"
                          }`}
                        >
                          <div className="text-xs font-semibold">{mode.label}</div>
                          <div className="mt-0.5 text-[11px] opacity-80">{mode.sub}</div>
                        </button>
                      );
                    })}
                  </div>

                  {pricingMode === "custom_price" && (
                    <div className="grid grid-cols-3 gap-2.5">
                      <div className="space-y-1.5">
                        <Label className="text-xs font-medium">Amount</Label>
                        <Input
                          type="number"
                          min="0.50"
                          step="0.50"
                          value={customAmountMajor}
                          onChange={(e) => setCustomAmountMajor(e.target.value)}
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-medium">Currency</Label>
                        <Select
                          value={currency}
                          onValueChange={(v) => v && setCurrency(v)}
                        >
                          <SelectTrigger>
                            <SelectValue />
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
                      <div className="space-y-1.5">
                        <Label className="text-xs font-medium">Cycle</Label>
                        <Select
                          value={billingInterval}
                          onValueChange={(v) =>
                            v &&
                            setBillingInterval(v as ParentInvitationBillingInterval)
                          }
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {Object.entries(BILLING_INTERVAL_LABELS).map(
                              ([k, label]) => (
                                <SelectItem key={k} value={k}>
                                  {label}
                                </SelectItem>
                              ),
                            )}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  )}

                  {pricingMode === "existing_plan" && (
                    <div className="space-y-1.5">
                      <Label className="text-xs font-medium">Select tuition plan</Label>
                      <Select
                        value={effectivePlanId}
                        onValueChange={(v) => v && setPlanId(v)}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Choose a plan" />
                        </SelectTrigger>
                        <SelectContent>
                          {plans.map((p) => (
                            <SelectItem key={p.id} value={p.id}>
                              {p.name} — {formatMinorPrice(p.priceAmount, p.currency)} / {p.billingInterval}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium">Link expires in (days)</Label>
                    <Input
                      type="number"
                      min={1}
                      max={60}
                      value={expiresInDays}
                      onChange={(e) => setExpiresInDays(e.target.value)}
                    />
                  </div>

                  {/* Clean Offer Summary Card */}
                  <div className="rounded-xl border border-border bg-muted/40 p-3.5 text-xs space-y-1.5">
                    <div className="flex items-center gap-1.5 font-semibold text-foreground">
                      <Sparkles className="size-3.5 text-primary" />
                      Offer summary
                    </div>
                    <div className="grid grid-cols-2 gap-y-1 text-muted-foreground">
                      <span>Parent:</span>
                      <span className="truncate text-right font-medium text-foreground">
                        {inviteeEmail}
                      </span>
                      <span>Classroom:</span>
                      <span className="truncate text-right font-medium text-foreground">
                        {selectedClassroom?.name ?? "Selected"}
                      </span>
                      <span>Tuition:</span>
                      <span className="text-right font-medium text-foreground">
                        {summaryPriceLabel}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Footer Controls */}
              <div className="flex items-center justify-between gap-2 border-t border-border/70 pt-4">
                {step > 1 ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setErrorMessage(null);
                      setStep((s) => (s - 1) as 1 | 2 | 3);
                    }}
                    className="gap-1.5"
                  >
                    <ArrowLeft className="size-3.5" />
                    Back
                  </Button>
                ) : (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => handleClose(false)}
                  >
                    Cancel
                  </Button>
                )}

                {step < 3 ? (
                  <Button
                    key="continue-step"
                    type="button"
                    size="sm"
                    onClick={(e) => {
                      e.preventDefault();
                      handleNextStep();
                    }}
                    className="gap-1.5"
                  >
                    Continue
                    <ArrowRight className="size-3.5" />
                  </Button>
                ) : (
                  <Button
                    key="submit-invite"
                    type="submit"
                    size="sm"
                    disabled={createInvitation.isPending}
                    className="gap-1.5"
                  >
                    {createInvitation.isPending ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      <Send className="size-3.5" />
                    )}
                    Send parent invite
                  </Button>
                )}
              </div>
            </form>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
