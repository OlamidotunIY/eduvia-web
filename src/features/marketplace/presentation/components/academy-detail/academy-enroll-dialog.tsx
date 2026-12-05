import { useForm } from "@tanstack/react-form";
import { useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, CreditCard, Loader2, UserPlus, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { z } from "zod";
import {
  StripePaymentSheet,
  useCreateTuitionCheckoutIntentMutation,
} from "@/features/billing";
import type {
  MarketplacePlanSummaryDto,
  SubscribeParentDto,
} from "@/shared/api/generated";
import type {
  MarketplaceOrganizationDetail,
  TuitionCheckoutIntentResult,
} from "@/shared/domain";
import { extractErrorMessage } from "@/shared/lib/errors";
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
  const [searchParams] = useSearchParams();
  const inviteToken = searchParams.get("invite") ?? undefined;
  const queryClient = useQueryClient();
  const createTuitionIntent = useCreateTuitionCheckoutIntentMutation();

  const [stripeCheckout, setStripeCheckout] = useState<{
    intent: TuitionCheckoutIntentResult;
    planName: string;
    childFirstName?: string;
  } | null>(null);
  const [stripeError, setStripeError] = useState<string | null>(null);
  const [stripePaid, setStripePaid] = useState(false);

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
      setStripeError(null);

      if (value.provider === "stripe") {
        try {
          const intent = await createTuitionIntent.mutateAsync({
            orgId: org.id,
            planId: resolvedPlan.id,
            studentId: value.studentId,
            subjectId: value.subjectId,
            extraLessonsPerWeek: value.extraLessonsPerWeek,
            selectedFormat: value.selectedFormat,
            discountCode: value.discountCode.trim() || undefined,
            inviteToken,
          });
          if (!intent.clientSecret) {
            setStripeError(
              "Stripe did not return a payment client secret. Please try again.",
            );
            return;
          }
          setStripeCheckout({
            intent,
            planName: resolvedPlan.name,
            childFirstName: child?.firstName,
          });
        } catch (err) {
          setStripeError(
            extractErrorMessage(
              err,
              "Could not initialize Stripe tuition checkout.",
            ),
          );
        }
        return;
      }

      onSubmit(
        {
          orgId: org.id,
          planId: resolvedPlan.id,
          studentId: value.studentId,
          subjectId: value.subjectId,
          extraLessonsPerWeek: value.extraLessonsPerWeek,
          selectedFormat: value.selectedFormat,
          acquisitionSource: inviteToken ? "direct_invite" : "marketplace",
          provider: value.provider,
          providerSubscriptionId: `paypal_${Date.now()}`,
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

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setStripeCheckout(null);
      setStripeError(null);
      setStripePaid(false);
    }
    onOpenChange(nextOpen);
  };

  const busy = isSubmitting || createTuitionIntent.isPending;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-lg bg-background text-foreground max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-heading text-lg font-bold">
            {stripePaid
              ? "Enrollment Confirmed"
              : stripeCheckout
                ? `Complete Tuition Payment`
                : `Enroll a Child at ${org.name}`}
          </DialogTitle>
          <DialogDescription className="text-xs">
            {stripePaid
              ? "Your payment has been confirmed and your tuition subscription is activating."
              : stripeCheckout
                ? `${stripeCheckout.planName} · ${stripeCheckout.intent.totalLessonsPerWeek} lessons/week`
                : inviteToken
                  ? "Direct academy invite detected — configure your child's tuition plan below."
                  : "Choose your child, subject, and weekly lesson frequency."}
          </DialogDescription>
        </DialogHeader>

        {stripePaid ? (
          <div className="space-y-4 py-4 text-center">
            <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="size-6" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-semibold text-foreground">
                {stripeCheckout?.childFirstName
                  ? `${stripeCheckout.childFirstName} is enrolled at ${org.name}!`
                  : `Enrollment confirmed at ${org.name}!`}
              </p>
              <p className="text-xs text-muted-foreground">
                You can manage this subscription and download invoices anytime in Settings → Billing &amp; Invoices.
              </p>
            </div>
            <Button
              type="button"
              size="sm"
              onClick={() => onOpenChange(false)}
            >
              Done
            </Button>
          </div>
        ) : stripeCheckout ? (
          <StripePaymentSheet
            clientSecret={stripeCheckout.intent.clientSecret}
            summaryTitle={stripeCheckout.planName}
            summarySubtitle={`${stripeCheckout.intent.totalLessonsPerWeek} lessons/week · ${stripeCheckout.intent.totalLessonsPerInterval} lessons per cycle`}
            amountLabel={`${stripeCheckout.intent.currency} ${(stripeCheckout.intent.amountDue / 100).toFixed(2)}`}
            submitLabel={`Pay ${stripeCheckout.intent.currency} ${(stripeCheckout.intent.amountDue / 100).toFixed(2)}`}
            onBack={() => setStripeCheckout(null)}
            onSuccess={() => {
              setStripePaid(true);
              void queryClient.invalidateQueries({
                queryKey: ["billing", "parent-subscriptions"],
              });
              void queryClient.invalidateQueries({
                queryKey: ["billing", "parent-billing-history"],
              });
            }}
          />
        ) : (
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

          {errorMessage || stripeError ? (
            <p className="text-xs text-destructive">
              {stripeError ?? errorMessage}
            </p>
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
              disabled={busy || childrenList.length === 0}
              className="gap-1.5"
            >
              {busy ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <CreditCard className="size-3.5" />
              )}
              {busy ? "Preparing Payment..." : "Continue to Payment"}
            </Button>
          </DialogFooter>
        </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
