import { CheckCircle2, Loader2 } from 'lucide-react';
import { Logo } from '@/shared/ui/logo';
import type { LoadingStep } from '@/shared/store/loading-state';

export interface SplashScreenProps {
  message?: string;
  subtitle?: string;
  steps?: LoadingStep[];
  overlay?: boolean;
}

export function SplashScreen({
  message = 'Loading Eduvia…',
  subtitle,
  steps = [],
  overlay = false,
}: SplashScreenProps) {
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
      <div className="w-full max-w-sm space-y-6 text-center">
        <div className="flex justify-center">
          <Logo size="lg" />
        </div>

        <div className="flex flex-col items-center gap-3">
          <div className="relative flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
            <Loader2 className="size-6 animate-spin" />
          </div>
          <div className="space-y-1.5">
            <h2 className="font-heading text-lg font-semibold tracking-tight text-foreground">
              {message}
            </h2>
            {subtitle && (
              <p className="text-sm leading-relaxed text-muted-foreground">
                {subtitle}
              </p>
            )}
          </div>
        </div>

        {steps.length > 0 && (
          <ul className="space-y-2.5 border-t pt-4 text-left">
            {steps.map((step) => (
              <li
                key={step.label}
                className="flex items-center gap-2.5 text-xs font-medium"
              >
                {step.status === 'done' ? (
                  <CheckCircle2 className="size-4 shrink-0 text-primary" />
                ) : step.status === 'active' ? (
                  <Loader2 className="size-4 shrink-0 animate-spin text-primary" />
                ) : (
                  <span className="mx-1 size-2 shrink-0 rounded-full bg-muted-foreground/30" />
                )}
                <span
                  className={
                    step.status === 'pending'
                      ? 'text-muted-foreground'
                      : 'text-foreground'
                  }
                >
                  {step.label}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
