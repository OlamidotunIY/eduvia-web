import { Check, ChevronRight, X } from "lucide-react";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";
import { Logo } from "@/shared/ui/logo";

export interface OrganizationWizardStep {
  id: string;
  number: number;
  label: string;
  optional?: boolean;
}

export const INITIAL_ORG_WIZARD_STEPS: OrganizationWizardStep[] = [
  { id: "name", number: 1, label: "Name" },
  { id: "profile", number: 2, label: "Details" },
  { id: "team", number: 3, label: "Team", optional: true },
  { id: "plan", number: 4, label: "Plan", optional: true },
  { id: "billing", number: 5, label: "Billing", optional: true },
];

interface CreateOrganizationStepHeaderProps {
  steps: OrganizationWizardStep[];
  currentStepIndex: number;
  onSelectStep?: (index: number) => void;
  onClose: () => void;
}

export function CreateOrganizationStepHeader({
  steps,
  currentStepIndex,
  onSelectStep,
  onClose,
}: CreateOrganizationStepHeaderProps) {
  return (
    <header className="flex shrink-0 items-center justify-between gap-4 border-b border-border/60 bg-background px-4 py-3.5 sm:px-6">
      <div className="flex shrink-0 items-center gap-3">
        <Logo size="md" />
        <span className="hidden h-4 w-px bg-border sm:inline-block" />
        <span className="hidden text-xs font-medium text-muted-foreground sm:inline-block">
          New Organization
        </span>
      </div>

      {/* Horizontal Step Indicator */}
      <nav
        aria-label="Organization setup steps"
        className="no-scrollbar flex max-w-full items-center gap-1 overflow-x-auto px-2"
      >
        {steps.map((step, index) => {
          const isCompleted = index < currentStepIndex;
          const isCurrent = index === currentStepIndex;
          const canNavigateBack = isCompleted && Boolean(onSelectStep);

          return (
            <div key={step.id} className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                disabled={!canNavigateBack}
                onClick={() => canNavigateBack && onSelectStep?.(index)}
                className={cn(
                  "inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium transition-colors",
                  isCurrent
                    ? "bg-primary/12 font-semibold text-foreground"
                    : isCompleted
                      ? "text-foreground hover:bg-muted/60 cursor-pointer"
                      : "text-muted-foreground/60 cursor-default",
                )}
              >
                <span
                  className={cn(
                    "grid size-5 shrink-0 place-items-center rounded-full text-[11px] font-bold",
                    isCurrent
                      ? "bg-primary text-primary-foreground"
                      : isCompleted
                        ? "bg-emerald-500/20 text-emerald-600 dark:text-emerald-400"
                        : "bg-muted text-muted-foreground",
                  )}
                >
                  {isCompleted ? <Check className="size-3" /> : step.number}
                </span>
                <span className="whitespace-nowrap">{step.label}</span>
                {step.optional && (
                  <span className="hidden text-[10px] font-normal text-muted-foreground/70 md:inline">
                    (Optional)
                  </span>
                )}
              </button>

              {index < steps.length - 1 && (
                <ChevronRight className="size-3.5 shrink-0 text-muted-foreground/45" />
              )}
            </div>
          );
        })}
      </nav>

      <div className="flex shrink-0 items-center">
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="Close create organization modal"
          onClick={onClose}
        >
          <X className="size-4" />
        </Button>
      </div>
    </header>
  );
}
