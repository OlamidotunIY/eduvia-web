import { useForm } from "@tanstack/react-form";
import { CreditCard, UserPlus, Users } from "lucide-react";
import { useEffect } from "react";
import { z } from "zod";
import type { SubscribeParentDto } from "@/shared/api/generated";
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
  planId: z.string().min(1, "Select a tuition plan."),
  provider: z.enum(["stripe", "paypal"]),
  discountCode: z.string(),
});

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
  const defaultPlan = initialPlanId || org.plans[0]?.id || "";
  const defaultChild = initialChildId || childrenList[0]?.id || "";

  const form = useForm({
    defaultValues: {
      studentId: defaultChild,
      planId: defaultPlan,
      provider: "stripe" as "stripe" | "paypal",
      discountCode: "",
    },
    validators: {
      onSubmit: enrollSchema,
    },
    onSubmit: async ({ value }) => {
      const child = childrenList.find((c) => c.id === value.studentId);
      onSubmit(
        {
          orgId: org.id,
          planId: value.planId,
          studentId: value.studentId,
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
      form.setFieldValue("planId", initialPlanId || org.plans[0]?.id || "");
      form.setFieldValue(
        "studentId",
        initialChildId || childrenList[0]?.id || "",
      );
      form.setFieldValue("provider", "stripe");
      form.setFieldValue("discountCode", "");
    }
  }, [open, initialPlanId, initialChildId, org.plans, childrenList, form]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg bg-background text-foreground">
        <DialogHeader>
          <DialogTitle className="font-heading text-lg font-bold">
            Enroll a Child at {org.name}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Choose the child profile and tuition plan to activate your recurring
            subscription.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void form.handleSubmit();
          }}
          className="space-y-4 py-2"
        >
          <form.Field name="studentId">
            {(field) => (
              <Field>
                <div className="flex items-center justify-between">
                  <FieldLabel className="text-xs font-medium">
                    Child Profile
                  </FieldLabel>
                  <button
                    type="button"
                    onClick={onOpenAddChild}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                  >
                    <UserPlus className="size-3.5" />
                    Register New Child
                  </button>
                </div>

                {childrenList.length > 0 ? (
                  <Select
                    value={field.state.value}
                    onValueChange={(val) => val && field.handleChange(val)}
                  >
                    <SelectTrigger className="h-9 text-xs">
                      <SelectValue placeholder="Choose a child" />
                    </SelectTrigger>
                    <SelectContent>
                      {childrenList.map((child) => (
                        <SelectItem
                          key={child.id}
                          value={child.id}
                          className="text-xs"
                        >
                          {child.firstName} {child.lastName}
                          {child.gradeLevel ? ` (${child.gradeLevel})` : ""}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : (
                  <div className="rounded-xl border border-dashed border-border p-4 text-center space-y-2">
                    <Users className="mx-auto size-5 text-muted-foreground" />
                    <p className="text-xs text-muted-foreground">
                      You have not registered a child profile yet.
                    </p>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="h-8 text-xs"
                      onClick={onOpenAddChild}
                    >
                      Register First Child
                    </Button>
                  </div>
                )}

                <FieldError errors={field.state.meta.errors} />
              </Field>
            )}
          </form.Field>

          <form.Field name="planId">
            {(field) => (
              <Field>
                <FieldLabel className="text-xs font-medium">
                  Tuition Plan
                </FieldLabel>
                <Select
                  value={field.state.value}
                  onValueChange={(val) => val && field.handleChange(val)}
                >
                  <SelectTrigger className="h-9 text-xs">
                    <SelectValue placeholder="Select a tuition plan" />
                  </SelectTrigger>
                  <SelectContent>
                    {org.plans.map((plan) => (
                      <SelectItem
                        key={plan.id}
                        value={plan.id}
                        className="text-xs"
                      >
                        {plan.name} — {plan.currency}{" "}
                        {plan.priceAmount.toLocaleString()}/
                        {plan.billingInterval}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FieldError errors={field.state.meta.errors} />
              </Field>
            )}
          </form.Field>

          <div className="grid grid-cols-2 gap-3">
            <form.Field name="provider">
              {(field) => (
                <Field>
                  <FieldLabel className="text-xs font-medium flex items-center gap-1">
                    <CreditCard className="size-3.5" /> Payment Provider
                  </FieldLabel>
                  <Select
                    value={field.state.value}
                    onValueChange={(val) =>
                      val && field.handleChange(val as "stripe" | "paypal")
                    }
                  >
                    <SelectTrigger className="h-9 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="stripe" className="text-xs">
                        Stripe
                      </SelectItem>
                      <SelectItem value="paypal" className="text-xs">
                        PayPal
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
              )}
            </form.Field>

            <form.Field name="discountCode">
              {(field) => (
                <Field>
                  <FieldLabel
                    htmlFor="enroll-discount"
                    className="text-xs font-medium"
                  >
                    Discount Code (Optional)
                  </FieldLabel>
                  <Input
                    id="enroll-discount"
                    name={field.name}
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(e) => field.handleChange(e.target.value)}
                    placeholder="e.g. SIBLING10"
                    className="h-9 text-xs"
                  />
                </Field>
              )}
            </form.Field>
          </div>

          {errorMessage && (
            <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
              {errorMessage}
            </div>
          )}

          <DialogFooter className="pt-2">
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
              className="bg-foreground text-background hover:bg-foreground/90"
              disabled={childrenList.length === 0 || isSubmitting}
            >
              {isSubmitting ? "Activating..." : "Confirm Enrollment"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
