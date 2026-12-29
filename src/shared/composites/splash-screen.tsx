import { Sparkles } from 'lucide-react';
import { Logo } from '@/shared/ui/logo';
import type { LoadingStep } from '@/shared/store/loading-state';

export interface SplashScreenProps {
  message?: string;
  subtitle?: string;
  steps?: LoadingStep[];
  overlay?: boolean;
}

export function SplashScreen({
  message = 'Loading Eduvia',
  subtitle,
  steps = [],
  overlay = false,
}: SplashScreenProps) {
  const activeStep = steps.find((s) => s.status === 'active');
  const description = activeStep?.label ?? subtitle;

  return (
    <div
      role="status"
      aria-live="polite"
      className={
        overlay
          ? 'fixed inset-0 z-[100] flex min-h-svh w-full items-center justify-center bg-background/95 p-6 backdrop-blur-md'
          : 'flex min-h-svh w-full items-center justify-center bg-background p-6'
      }
    >
      <div className="w-full max-w-xs space-y-5 text-center">
        <div className="flex justify-center">
          <Logo size="lg" />
        </div>

        <div className="space-y-1.5">
          <div className="inline-flex items-center justify-center gap-2 text-foreground">
            <Sparkles className="size-4 shrink-0 text-primary animate-pulse" />
            <h2 className="font-heading text-base font-semibold tracking-tight">
              {message}
            </h2>
          </div>
          {description && (
            <p className="text-xs text-muted-foreground">{description}</p>
          )}
        </div>

        <div className="mx-auto h-1 w-44 overflow-hidden rounded-full bg-muted">
          <div className="h-full w-1/2 rounded-full bg-primary animate-pulse" />
        </div>
      </div>
    </div>
  );
}
