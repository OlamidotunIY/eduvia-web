import { Check } from "lucide-react";
import type { MarketplaceOrganizationDetail } from "@/shared/domain";
import { formatMinorCurrency } from "@/shared/lib/currency";
import { Button } from "@/shared/ui/button";

interface AcademyPlansTableProps {
  org: MarketplaceOrganizationDetail;
  isTeacher: boolean;
  onSelectPlan: (planId: string) => void;
}

export function AcademyPlansTable({
  org,
  isTeacher,
  onSelectPlan,
}: AcademyPlansTableProps) {
  if (org.plans.length === 0) return null;

  const visiblePlans = org.plans.slice(0, 3);

  return (
    <section className="space-y-4 border-t border-border pt-8">
      <h2 className="font-heading text-xl font-bold text-foreground">
        Compare tuition plans
      </h2>

      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full min-w-[540px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/40">
              <th className="p-4 font-semibold text-muted-foreground">
                Plan Details
              </th>
              {visiblePlans.map((plan) => (
                <th key={plan.id} className="p-4 align-top">
                  <p className="font-heading text-lg font-bold text-foreground">
                    {formatMinorCurrency(plan.priceAmount, plan.currency)}
                    <span className="text-xs font-normal text-muted-foreground">
                      /{plan.billingInterval}
                    </span>
                  </p>
                  <p className="mt-1 font-semibold text-foreground">
                    {plan.name}
                  </p>
                  <p className="mt-0.5 text-xs font-normal text-muted-foreground line-clamp-2">
                    {plan.description || plan.subjectName}
                  </p>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-border">
            <tr>
              <td className="p-4 text-muted-foreground">Subject Covered</td>
              {visiblePlans.map((plan) => (
                <td key={plan.id} className="p-4 font-medium text-foreground">
                  {plan.subjectName}
                </td>
              ))}
            </tr>
            <tr>
              <td className="p-4 text-muted-foreground">Lessons Included</td>
              {visiblePlans.map((plan) => (
                <td key={plan.id} className="p-4 font-medium text-foreground">
                  {plan.lessonsPerInterval} / {plan.billingInterval}
                </td>
              ))}
            </tr>
            <tr>
              <td className="p-4 text-muted-foreground">
                Live Whiteboard &amp; Reports
              </td>
              {visiblePlans.map((plan) => (
                <td key={plan.id} className="p-4">
                  <Check className="size-4 text-emerald-700 dark:text-emerald-400" />
                </td>
              ))}
            </tr>
            {!isTeacher && (
              <tr>
                <td className="p-4 font-semibold text-muted-foreground">
                  Total Tuition
                </td>
                {visiblePlans.map((plan) => (
                  <td key={plan.id} className="p-4">
                    <Button
                      type="button"
                      size="sm"
                      className="w-full rounded-md bg-foreground text-xs font-semibold text-background hover:bg-foreground/90"
                      onClick={() => onSelectPlan(plan.id)}
                    >
                      Select &amp; Enroll
                    </Button>
                  </td>
                ))}
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
