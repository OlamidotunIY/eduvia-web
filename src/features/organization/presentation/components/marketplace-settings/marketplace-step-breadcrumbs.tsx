import { CheckCircle2, ChevronRight, Lock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { cn } from '@/shared/lib/utils';
import type { MarketplaceSettingsStep } from './types';

interface MarketplaceStepBreadcrumbsProps {
  activeStep: MarketplaceSettingsStep;
  identityComplete: boolean;
  recruitmentComplete: boolean;
}

export function MarketplaceStepBreadcrumbs({
  activeStep,
  identityComplete,
  recruitmentComplete,
}: MarketplaceStepBreadcrumbsProps) {
  const isIdentityActive = activeStep === 'identity';
  const isRecruitmentActive = activeStep === 'recruitment';

  return (
    <nav
      aria-label="Marketplace setup steps"
      className="flex flex-wrap items-center gap-2 text-sm"
    >
      <Link
        to="?step=identity"
        className={cn(
          'inline-flex items-center gap-2 rounded-lg px-3 py-1.5 font-medium transition-colors',
          isIdentityActive
            ? 'bg-primary/12 text-foreground'
            : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground',
        )}
      >
        {identityComplete ? (
          <CheckCircle2 className="size-4 text-emerald-500 shrink-0" />
        ) : (
          <span
            className={cn(
              'grid size-5 place-items-center rounded-full text-[11px] font-semibold',
              isIdentityActive
                ? 'bg-primary text-primary-foreground'
                : 'bg-secondary text-muted-foreground',
            )}
          >
            1
          </span>
        )}
        <span>Identity</span>
      </Link>

      <ChevronRight className="size-4 text-muted-foreground/60 shrink-0" />

      {identityComplete ? (
        <Link
          to="?step=recruitment"
          className={cn(
            'inline-flex items-center gap-2 rounded-lg px-3 py-1.5 font-medium transition-colors',
            isRecruitmentActive
              ? 'bg-primary/12 text-foreground'
              : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground',
          )}
        >
          {recruitmentComplete ? (
            <CheckCircle2 className="size-4 text-emerald-500 shrink-0" />
          ) : (
            <span
              className={cn(
                'grid size-5 place-items-center rounded-full text-[11px] font-semibold',
                isRecruitmentActive
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-secondary text-muted-foreground',
              )}
            >
              2
            </span>
          )}
          <span>Faculty Recruitment</span>
        </Link>
      ) : (
        <span
          aria-disabled="true"
          title="Complete Identity first to unlock Faculty Recruitment"
          className="inline-flex items-center gap-2 rounded-lg px-3 py-1.5 font-medium text-muted-foreground/50 cursor-not-allowed select-none"
        >
          <span className="grid size-5 place-items-center rounded-full bg-secondary/70 text-[11px] font-semibold text-muted-foreground/60">
            2
          </span>
          <span>Faculty Recruitment</span>
          <Lock className="size-3.5 text-muted-foreground/50 shrink-0" />
        </span>
      )}
    </nav>
  );
}
