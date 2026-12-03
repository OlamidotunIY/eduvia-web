import { CheckCircle2 } from 'lucide-react';
import { Badge } from '@/shared/ui/badge';

export type ComplianceStep = 1 | 2 | 3 | 4;

export interface MarketplaceStepItem {
  step: ComplianceStep;
  label: string;
  complete: boolean;
  optional: boolean;
}

interface StepIndicatorProps {
  visibleSteps: MarketplaceStepItem[];
  effectiveStep: ComplianceStep;
  onSelectStep: (step: ComplianceStep) => void;
}

export function StepIndicator({
  visibleSteps,
  effectiveStep,
  onSelectStep,
}: StepIndicatorProps) {
  return (
    <nav
      aria-label="Marketplace compliance steps"
      className="flex flex-wrap items-center gap-2 border-b border-border/60 pb-4"
    >
      {visibleSteps.map((item, idx) => {
        const isCurrent = effectiveStep === item.step;
        return (
          <button
            key={item.step}
            type="button"
            onClick={() => onSelectStep(item.step)}
            className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
              isCurrent
                ? 'border-primary bg-primary/10 text-foreground'
                : item.complete
                  ? 'border-border bg-card text-foreground hover:bg-muted/50'
                  : 'border-border/70 bg-background text-muted-foreground hover:bg-muted/40'
            }`}
          >
            {item.complete ? (
              <CheckCircle2 className="size-3.5 text-emerald-600 shrink-0" />
            ) : (
              <span className="grid size-4 place-items-center rounded-full bg-muted text-[10px] font-bold">
                {idx + 1}
              </span>
            )}
            <span>{item.label}</span>
            {item.optional && (
              <Badge
                variant="outline"
                className="ml-0.5 text-[10px] px-1.5 py-0"
              >
                Optional
              </Badge>
            )}
          </button>
        );
      })}
    </nav>
  );
}
