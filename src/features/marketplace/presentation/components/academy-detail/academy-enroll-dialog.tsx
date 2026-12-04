import { useForm } from "@tanstack/react-form";
import { CreditCard, UserPlus, Users } from "lucide-react";
import { useEffect } from "react";
import { z } from "zod";
import type {
  MarketplacePlanSummaryDto,
  SubscribeParentDto,
} from "@/shared/api/generated";
import type { MarketplaceOrganizationDetail } from "@/shared/domain";
import { Button } from "@/shared/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/shared/ui/field";
import { Input } from "@/shared/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";

export interface ParentChildSummary {
  id: string;
  firstName: string;
  lastName: string;
  gradeLevel?: string | null;
}

interface AcademyEnrollDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  org: MarketplaceOrganizationDetail;
  childrenList: ParentChildSummary[];
  initialPlanId?: string;
  initialChildId?: string;
  isSubmitting: boolean;
  errorMessage: string | null;
  onOpenAddChild: () => void;
  onSubmit: (payload: SubscribeParentDto, childFirstName?: string) => void;
}

const enrollSchema = z.object({
  studentId: z.string().min(1, "Select a child profile."),
  subjectId: z.string().min(1, "Select a subject."),
  extraLessonsPerWeek: z.number().int().min(0),
  selectedFormat: z.enum(["group", "one_on_one"]),
  provider: z.enum(["stripe", "paypal"]),
  discountCode: z.string(),
});

function weeksForInterval(interval: string): number {
  if (interval === "quarterly") return 12;
  if (interval === "annually") return 48;
  return 4;
}

function resolvePlanForSubject(
  plans: MarketplacePlanSummaryDto[],
  subjectId: string,
): MarketplacePlanSummaryDto | null {
  if (!plans.length) return null;
  const specific = plans.find(
    (p) =>
      !p.appliesToAllSubjects &&
      (p.subjectIds?.includes(subjectId) || p.subjectId === subjectId),
  );
  if (specific) return specific;
  const fallbackDefault = plans.find((p) => p.appliesToAllSubjects);
  return fallbackDefault ?? plans[0] ?? null;
}

export function AcademyEnrollDialog({
  open,
  onOpenChange,
  org,
  childrenList,
  initialPlanId = "",
  initialChildId = "",
  isSubmitting,
  errorMessage,
  onOpenAddChild,
  onSubmit,
}: AcademyEnrollDialogProps) {
  const initialPlanObj =
    org.plans.find((p) => p.id === initialPlanId) ?? org.plans[0] ?? null;
  const defaultSubjectId =
    initialPlanObj?.subjectId ??
    initialPlanObj?.subjectIds?.[0] ??
    org.subjects[0]?.id ??
    "";
  const defaultChild = initialChildId || childrenList[0]?.id || "";

  const form = useForm({
    defaultValues: {
      studentId: defaultChild,
      subjectId: defaultSubjectId,
      extraLessonsPerWeek: 0,
      selectedFormat: (initialPlanObj?.defaultFormat ?? "group") as
        | "group"
        | "one_on_one",
      provider: "stripe" as "stripe" | "paypal",
      discountCode: "",
    },
    validators: {
      onSubmit: enrollSchema,
    },
    onSubmit: async ({ value }) => {
      const resolvedPlan = resolvePlanForSubject(org.plans, value.subjectId);
      if (!resolvedPlan) return;
      const child = childrenList.find((c) => c.id === value.studentId);
      onSubmit(
        {
          orgId: org.id,
          planId: resolvedPlan.id,
          studentId: value.studentId,
          subjectId: value.subjectId,
          extraLessonsPerWeek: value.extraLessonsPerWeek,
          selectedFormat: value.selectedFormat,
          acquisitionSource: "marketplace",
          provider: value.provider,
          providerSubscriptionId: `web_${value.provider}_${Date.now()}`,
          discountCode: value.discountCode.trim() || undefined,
        },
        child?.firstName,
      );
    },
  });

  useEffect(() => {
    if (open) {
      const plan =
        org.plans.find((p) => p.id === initialPlanId) ?? org.plans[0] ?? null;
      const subj =
        plan?.subjectId ?? plan?.subjectIds?.[0] ?? org.subjects[0]?.id ?? "";
      form.setFieldValue("subjectId", subj);
      form.setFieldValue("studentId", initialChildId || childrenList[0]?.id || "");
      form.setFieldValue("extraLessonsPerWeek", 0);
      form.setFieldValue(
        "selectedFormat",
        (plan?.defaultFormat as "group" | "one_on_one") ?? "group",
      );
      form.setFieldValue("provider", "stripe");
      form.setFieldValue("discountCode", "");
    }
  }, [open, initialPlanId, initialChildId, org.plans, org.subjects, childrenList, form]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg bg-background text-foreground">
        <DialogHeader>
          <DialogTitle className="font-heading text-lg font-bold">
            Enroll a Child at {org.name}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Choose a child, subject, weekly lesson frequency, and class format.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            e.stopPropagation();
            void form.handleSubmit();
          }}
          className="space-y-4"
        >
          {childrenList.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border bg-muted/30 p-4 text-center space-y-2">
              <Users className="mx-auto size-6 text-muted-foreground" />
              <p className="text-xs text-muted-foreground">
                You haven&apos;t added a child profile yet.
              </p>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={onOpenAddChild}
                className="gap-1.5 text-xs"
              >
                <UserPlus className="size-3.5" />
                Add a Child Profile
              </Button>
            </div>
          ) : (
            <form.Field name="studentId">
              {(field) => (
                <Field>
                  <FieldLabel className="text-xs">Child Profile</FieldLabel>
                  <Select
                    value={field.state.value}
                    onValueChange={(v) => field.handleChange(v ?? "")}
                  >
                    <SelectTrigger className="h-9 text-xs">
                      <SelectValue placeholder="Select a child" />
                    </SelectTrigger>
                    <SelectContent>
                      {childrenList.map((child) => (
                        <SelectItem key={child.id} value={child.id}>
                          {child.firstName} {child.lastName}
                          {child.gradeLevel ? ` · ${child.gradeLevel}` : ""}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FieldError errors={field.state.meta.errors} />
                </Field>
              )}
            </form.Field>
          )}

          <form.Field name="subjectId">
            {(field) => (
              <Field>
                <FieldLabel className="text-xs">Subject</FieldLabel>
                <Select
                  value={field.state.value}
                  onValueChange={(v) => {
                    const nextSubjectId = v ?? "";
                    field.handleChange(nextSubjectId);
                    const nextPlan = resolvePlanForSubject(
                      org.plans,
                      nextSubjectId,
                    );
                    form.setFieldValue("extraLessonsPerWeek", 0);
                    form.setFieldValue(
                      "selectedFormat",
                      (nextPlan?.defaultFormat as "group" | "one_on_one") ??
                        "group",
                    );
                  }}
                >
                  <SelectTrigger className="h-9 text-xs">
                    <SelectValue placeholder="Select a subject" />
                  </SelectTrigger>
                  <SelectContent>
                    {org.subjects.map((subject) => (
                      <SelectItem key={subject.id} value={subject.id}>
                        {subject.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FieldError errors={field.state.meta.errors} />
              </Field>
            )}
          </form.Field>

          <form.Subscribe selector={(s) => s.values}>
            {(vals) => {
              const plan = resolvePlanForSubject(org.plans, vals.subjectId);
              if (!plan) {
                return (
                  <p className="text-xs text-muted-foreground">
                    No active tuition plan available for this subject.
                  </p>
                );
              }

              const weeks = weeksForInterval(plan.billingInterval);
              const basePerWeek = plan.lessonsPerWeek || 2;
              const basePerInterval = basePerWeek * weeks;
              const extraPerInterval = vals.extraLessonsPerWeek * weeks;
              const totalPerWeek = basePerWeek + vals.extraLessonsPerWeek;
              const totalPerInterval = basePerInterval + extraPerInterval;
              const exactPerLesson = plan.priceAmount / basePerInterval;
              const extraCostMinor = Math.round(
                exactPerLesson * extraPerInterval,
              );
              const formatCostMinor =
                vals.selectedFormat === "one_on_one" &&
                plan.defaultFormat !== "one_on_one" &&
                plan.allowOneOnOneUpgrade
                  ? plan.oneOnOneUpgradeAmount
                  : 0;
              const totalMinor =
                plan.priceAmount + extraCostMinor + formatCostMinor;

              const extraOptions = plan.allowExtraLessons
                ? Array.from(
                    { length: (plan.maxExtraLessonsPerWeek ?? 3) + 1 },
                    (_, i) => i,
                  )
                : [0];

              return (
                <div className="space-y-3">
                  {plan.allowExtraLessons && extraOptions.length > 1 ? (
                    <form.Field name="extraLessonsPerWeek">
                      {(field) => (
                        <Field>
                          <FieldLabel className="text-xs">
                            Weekly Lesson Frequency
                          </FieldLabel>
                          <Select
                            value={String(field.state.value)}
                            onValueChange={(v) =>
                              field.handleChange(Number(v ?? "0"))
                            }
                          >
                            <SelectTrigger className="h-9 text-xs">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {extraOptions.map((extraWk) => {
                                const wkTotal = basePerWeek + extraWk;
                                const intTotal = wkTotal * weeks;
                                const addCost =
                                  Math.round(exactPerLesson * extraWk * weeks) /
                                  100;
                                return (
                                  <SelectItem
                                    key={extraWk}
                                    value={String(extraWk)}
                                  >
                                    {wkTotal} lessons/week ({intTotal}/
                                    {plan.billingInterval}
                                    {extraWk === 0
                                      ? " — Base"
                                      : `, +${plan.currency} ${addCost.toFixed(2)}`}
                                    )
                                  </SelectItem>
                                );
                              })}
                            </SelectContent>
                          </Select>
                        </Field>
                      )}
                    </form.Field>
                  ) : null}

                  {plan.defaultFormat === "group" && plan.allowOneOnOneUpgrade ? (
                    <form.Field name="selectedFormat">
                      {(field) => (
                        <Field>
                          <FieldLabel className="text-xs">Class Format</FieldLabel>
                          <Select
                            value={field.state.value}
                            onValueChange={(v) =>
                              field.handleChange(
                                (v as "group" | "one_on_one") ?? "group",
                              )
                            }
                          >
                            <SelectTrigger className="h-9 text-xs">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="group">
                                Group Classroom (Included)
                              </SelectItem>
                              <SelectItem value="one_on_one">
                                Private 1-on-1 (+{plan.currency}{" "}
                                {(plan.oneOnOneUpgradeAmount / 100).toFixed(2)})
                              </SelectItem>
                            </SelectContent>
                          </Select>
                        </Field>
                      )}
                    </form.Field>
                  ) : null}

                  <div className="rounded-xl border border-border/70 bg-secondary/40 p-3.5 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">
                        {plan.name} ({basePerWeek}/week · {basePerInterval}/
                        {plan.billingInterval})
                      </span>
                      <span className="font-medium">
                        {plan.currency} {(plan.priceAmount / 100).toFixed(2)}
                      </span>
                    </div>
                    {extraCostMinor > 0 ? (
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">
                          Extra +{vals.extraLessonsPerWeek}/week (+
                          {extraPerInterval} lessons)
                        </span>
                        <span className="font-medium">
                          +{plan.currency} {(extraCostMinor / 100).toFixed(2)}
                        </span>
                      </div>
                    ) : null}
                    {formatCostMinor > 0 ? (
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">
                          Private 1-on-1 Upgrade
                        </span>
                        <span className="font-medium">
                          +{plan.currency} {(formatCostMinor / 100).toFixed(2)}
                        </span>
                      </div>
                    ) : null}
                    <div className="flex items-center justify-between border-t border-border/50 pt-2 font-semibold text-foreground">
                      <span>
                        Total ({totalPerWeek}/week · {totalPerInterval}/
                        {plan.billingInterval})
                      </span>
                      <span>
                        {plan.currency} {(totalMinor / 100).toFixed(2)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            }}
          </form.Subscribe>

          <form.Field name="discountCode">
            {(field) => (
              <Field>
                <FieldLabel className="text-xs">
                  Discount Code (Optional)
                </FieldLabel>
                <Input
                  value={field.state.value}
                  onChange={(e) => field.handleChange(e.target.value)}
                  placeholder="Enter promo code"
                  className="h-9 text-xs"
                />
              </Field>
            )}
          </form.Field>

          {errorMessage ? (
            <p className="text-xs text-destructive">{errorMessage}</p>
          ) : null}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={isSubmitting || childrenList.length === 0}
              className="gap-1.5"
            >
              <CreditCard className="size-3.5" />
              {isSubmitting ? "Activating..." : "Confirm Enrollment"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
