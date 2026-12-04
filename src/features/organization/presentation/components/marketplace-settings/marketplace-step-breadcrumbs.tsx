import { CheckCircle2, ChevronRight, Lock } from 'lucide-react';
import { Fragment } from 'react';
import { Link } from 'react-router-dom';
import { cn } from '@/shared/lib/utils';
import type { MarketplaceSettingsStep } from './types';

interface MarketplaceStepBreadcrumbsProps {
  activeStep: MarketplaceSettingsStep;
  identityComplete: boolean;
  identityProgress: string;
  payoutsComplete: boolean;
  payoutsProgress: string;
  tuitionComplete: boolean;
  tuitionProgress: string;
  recruitmentComplete: boolean;
  recruitmentProgress: string;
}

export function MarketplaceStepBreadcrumbs({
  activeStep,
  identityComplete,
  identityProgress,
  payoutsComplete,
  payoutsProgress,
  tuitionComplete,
  tuitionProgress,
  recruitmentComplete,
  recruitmentProgress,
}: MarketplaceStepBreadcrumbsProps) {
  const payoutsUnlocked = identityComplete;
  const tuitionUnlocked = identityComplete && payoutsComplete;
  const recruitmentUnlocked =
    identityComplete && payoutsComplete && tuitionComplete;

  const steps: Array<{
    key: MarketplaceSettingsStep;
    number: number;
    label: string;
    complete: boolean;
    unlocked: boolean;
    progress: string;
    lockHint?: string;
  }> = [
    {
      key: 'identity',
      number: 1,
      label: 'Identity',
      complete: identityComplete,
      unlocked: true,
      progress: identityProgress,
    },
    {
      key: 'payouts',
      number: 2,
      label: 'Payouts & Compliance',
      complete: payoutsComplete,
      unlocked: payoutsUnlocked,
      progress: payoutsProgress,
      lockHint: 'Complete all required Identity fields first to unlock Payouts & Compliance',
    },
    {
      key: 'tuition',
      number: 3,
      label: 'Tuition & Enrollment',
      complete: tuitionComplete,
      unlocked: tuitionUnlocked,
      progress: tuitionProgress,
      lockHint: 'Complete Payouts & Compliance verification first to unlock Tuition & Enrollment',
    },
    {
      key: 'recruitment',
      number: 4,
      label: 'Faculty Recruitment',
      complete: recruitmentComplete,
      unlocked: recruitmentUnlocked,
      progress: recruitmentProgress,
      lockHint: 'Complete Tuition & Enrollment first to unlock Faculty Recruitment',
    },
  ];

  return (
    <nav
      aria-label="Marketplace setup steps"
      className="flex flex-wrap items-center gap-1.5 text-sm"
    >
      {steps.map((step, index) => {
        const isActive = activeStep === step.key;
        return (
          <Fragment key={step.key}>
            {index > 0 ? (
              <ChevronRight className="size-4 text-muted-foreground/60 shrink-0" />
            ) : null}
            {step.unlocked ? (
              <Link
                to={`?step=${step.key}`}
                className={cn(
                  'inline-flex items-center gap-2 rounded-lg px-3 py-1.5 font-medium transition-colors',
                  isActive
                    ? 'bg-primary/12 text-foreground'
                    : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground',
                )}
              >
                {step.complete ? (
                  <CheckCircle2 className="size-4 text-emerald-500 shrink-0" />
                ) : (
                  <span
                    className={cn(
                      'grid size-5 place-items-center rounded-full text-[11px] font-semibold',
                      isActive
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-secondary text-muted-foreground',
                    )}
                  >
                    {step.number}
                  </span>
                )}
                <span>{step.label}</span>
                <span className="text-[11px] font-normal text-muted-foreground">
                  ({step.progress})
                </span>
              </Link>
            ) : (
              <span
                aria-disabled="true"
                title={step.lockHint}
                className="inline-flex items-center gap-2 rounded-lg px-3 py-1.5 font-medium text-muted-foreground/50 cursor-not-allowed select-none"
              >
                <span className="grid size-5 place-items-center rounded-full bg-secondary/70 text-[11px] font-semibold text-muted-foreground/60">
                  {step.number}
                </span>
                <span>{step.label}</span>
                <span className="text-[11px] font-normal text-muted-foreground/50">
                  ({step.progress})
                </span>
                <Lock className="size-3.5 text-muted-foreground/50 shrink-0" />
              </span>
            )}
          </Fragment>
        );
      })}
    </nav>
  );
}
