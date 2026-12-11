import { ArrowRight, Briefcase, Check, Send } from "lucide-react";
import type { MarketplaceOrganizationDetail } from "@/shared/domain";
import { formatMinorCurrency } from "@/shared/lib/currency";
import { Button } from "@/shared/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";

interface AcademySidebarPlansProps {
  org: MarketplaceOrganizationDetail;
  isParent: boolean;
  isTeacher: boolean;
  onEnroll: (planId?: string) => void;
  onApply: () => void;
  onOpenContact: () => void;
}

export function AcademySidebarPlans({
  org,
  isParent,
  isTeacher,
  onEnroll,
  onApply,
  onOpenContact,
}: AcademySidebarPlansProps) {
  const sidebarPlans = org.plans.slice(0, 3);

  return (
    <aside className="lg:col-span-4 space-y-4 lg:sticky lg:top-28">
      <div className="overflow-hidden rounded-lg border border-border bg-background">
        {sidebarPlans.length > 0 && !isTeacher ? (
          <Tabs defaultValue={sidebarPlans[0]!.id} className="w-full gap-0">
            <TabsList
              variant="line"
              className="grid w-full grid-cols-3 border-b border-border bg-muted/40 p-0 h-12"
              style={{
                gridTemplateColumns: `repeat(${sidebarPlans.length}, minmax(0, 1fr))`,
              }}
            >
              {sidebarPlans.map((plan, idx) => (
                <TabsTrigger
                  key={plan.id}
                  value={plan.id}
                  className="h-12 rounded-none border-r last:border-r-0 border-border text-xs sm:text-sm font-bold text-muted-foreground data-active:bg-background data-active:text-foreground after:bg-foreground after:bottom-0!"
                >
                  {sidebarPlans.length <= 3
                    ? plan.name.length <= 12
                      ? plan.name
                      : idx === 0
                        ? "Basic"
                        : idx === 1
                          ? "Standard"
                          : "Premium"
                    : `Plan ${idx + 1}`}
                </TabsTrigger>
              ))}
            </TabsList>

            {sidebarPlans.map((plan) => (
              <TabsContent key={plan.id} value={plan.id} className="p-6 space-y-5">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-heading text-2xl font-bold text-foreground">
                    {formatMinorCurrency(plan.priceAmount, plan.currency)}
                  </span>
                  <span className="text-xs font-medium text-muted-foreground">
                    / {plan.billingInterval}
                  </span>
                </div>

                <div>
                  <p className="text-sm font-bold text-foreground">
                    {plan.name}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    {plan.description ||
                      `${plan.lessonsPerInterval} live interactive ${plan.subjectName} lessons per ${plan.billingInterval}.`}
                  </p>
                </div>

                <ul className="space-y-2 text-xs text-foreground/90">
                  <li className="flex items-center gap-2">
                    <Check className="size-4 shrink-0 text-foreground" />
                    <span>
                      {plan.lessonsPerInterval} live lessons /{" "}
                      {plan.billingInterval}
                    </span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="size-4 shrink-0 text-foreground" />
                    <span>Subject: {plan.subjectName}</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="size-4 shrink-0 text-foreground" />
                    <span>Interactive board &amp; parent digest</span>
                  </li>
                </ul>

                <div className="space-y-2.5 pt-1">
                  <Button
                    type="button"
                    size="lg"
                    className="h-11 w-full gap-2 rounded-md bg-foreground text-sm font-semibold text-background hover:bg-foreground/90"
                    onClick={() => onEnroll(plan.id)}
                  >
                    <span>Continue &amp; Enroll</span>
                    <ArrowRight className="size-4" />
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    size="lg"
                    className="h-10 w-full rounded-md border-border text-sm font-semibold text-foreground hover:bg-muted/70"
                    onClick={onOpenContact}
                  >
                    Contact academy
                  </Button>
                </div>
              </TabsContent>
            ))}
          </Tabs>
        ) : (
          <div className="p-6 space-y-5">
            <div className="space-y-1">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                {isTeacher ? "Educator Hiring" : "Academy Inquiry"}
              </span>
              <h3 className="font-heading text-lg font-bold text-foreground">
                {org.acceptingTeachers
                  ? "Apply to teach with this academy"
                  : "Live K-12 Academy"}
              </h3>
              <p className="text-xs leading-relaxed text-muted-foreground">
                {org.acceptingTeachers
                  ? `Submit your teaching subjects and qualifications directly to ${org.name}.`
                  : "Browse subjects taught or reach out to schedule a consultation."}
              </p>
            </div>

            {org.acceptingTeachers ? (
              <Button
                type="button"
                size="lg"
                className="h-11 w-full gap-2 rounded-md bg-foreground text-sm font-semibold text-background hover:bg-foreground/90"
                onClick={onApply}
              >
                <Send className="size-4" />
                <span>Apply to Teach</span>
              </Button>
            ) : (
              <Button
                type="button"
                size="lg"
                variant="outline"
                className="h-11 w-full rounded-md border-slate-900 text-sm font-semibold text-foreground"
                onClick={onOpenContact}
              >
                Contact academy
              </Button>
            )}
          </div>
        )}
      </div>

      {!isParent && org.acceptingTeachers && !isTeacher && (
        <div className="rounded-lg border border-border bg-background p-5 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-foreground">
            <Briefcase className="size-4 text-emerald-700 dark:text-emerald-400" />
            <span>Are you a qualified tutor?</span>
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground">
            {org.name} is actively recruiting teachers across{" "}
            {org.acceptingTeachersFor.length > 0
              ? `${org.acceptingTeachersFor.length} subject${org.acceptingTeachersFor.length === 1 ? "" : "s"}`
              : "selected subjects"}
            .
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onApply}
            className="w-full rounded-md border-slate-900 text-xs font-semibold text-foreground hover:bg-muted/70"
          >
            Apply to Teach Here
          </Button>
        </div>
      )}
    </aside>
  );
}
