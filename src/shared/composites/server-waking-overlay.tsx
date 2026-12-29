import { useEffect, useState } from 'react';
import { CheckCircle2, Cloud, Loader2, RefreshCw } from 'lucide-react';
import { Logo } from '@/shared/ui/logo';
import { Button } from '@/shared/ui/button';
import { serverWakeStore } from '@/shared/store/server-wake-state';
import type { LoadingStep } from '@/shared/store/loading-state';

function formatElapsed(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function ServerWakingOverlay() {
  const active = serverWakeStore((s) => s.active);
  const displayName = serverWakeStore((s) => s.displayName);
  const ec2State = serverWakeStore((s) => s.ec2State);
  const startedAt = serverWakeStore((s) => s.startedAt);
  const timedOut = serverWakeStore((s) => s.timedOut);
  const retryNow = serverWakeStore((s) => s.retryNow);

  const [elapsedSec, setElapsedSec] = useState(0);

  useEffect(() => {
    if (!active || !startedAt) {
      setElapsedSec(0);
      return;
    }

    const update = () => {
      setElapsedSec(Math.max(0, Math.floor((Date.now() - startedAt) / 1000)));
    };
    update();
    const interval = window.setInterval(update, 1000);
    return () => window.clearInterval(interval);
  }, [active, startedAt]);

  if (!active) return null;

  const isReady = ec2State === 'ready';
  const serverBooted = isReady || ec2State === 'running' || elapsedSec >= 22;

  const steps: LoadingStep[] = [
    {
      label: 'Waking cloud server',
      status: serverBooted ? 'done' : 'active',
    },
    {
      label: `Starting ${displayName} services`,
      status: isReady ? 'done' : serverBooted ? 'active' : 'pending',
    },
    {
      label: 'Connecting your workspace',
      status: isReady ? 'done' : 'pending',
    },
  ];

  // Smoothly eases from 8% → 92% over ~110s, snaps to 100% on ready
  const progressPercent = isReady
    ? 100
    : Math.min(92, Math.round(8 + (1 - Math.exp(-elapsedSec / 55)) * 84));

  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy={!timedOut}
      className="fixed inset-0 z-[110] flex min-h-svh w-full items-center justify-center bg-background/95 p-6 backdrop-blur-md animate-in fade-in duration-300"
    >
      <div className="w-full max-w-sm space-y-7 text-center">
        <div className="flex justify-center">
          <Logo size="lg" />
        </div>

        <div className="flex flex-col items-center gap-4">
          <div className="relative flex size-14 items-center justify-center">
            {!timedOut && !isReady && (
              <span
                aria-hidden="true"
                className="absolute inset-0 rounded-full bg-primary/15 animate-ping [animation-duration:2.4s]"
              />
            )}
            <div className="relative flex size-14 items-center justify-center rounded-full bg-primary/10 text-primary ring-1 ring-primary/20">
              {isReady ? (
                <CheckCircle2 className="size-6" />
              ) : timedOut ? (
                <Cloud className="size-6" />
              ) : (
                <Cloud className="size-6 animate-pulse" />
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <h2 className="font-heading text-xl font-semibold tracking-tight text-foreground">
              {isReady
                ? `${displayName} is ready`
                : timedOut
                  ? 'Taking a little longer…'
                  : `Waking up ${displayName}…`}
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              {isReady
                ? 'Taking you right into your workspace.'
                : timedOut
                  ? 'The server is still starting up. You can retry now to check again.'
                  : 'Our server rests when idle to stay fast and efficient. Usually ready in about a minute — we\u2019ll take you right in.'}
            </p>
          </div>
        </div>

        <div className="space-y-2.5">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-primary transition-all duration-700 ease-out"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          {!timedOut && (
            <p className="text-xs tabular-nums text-muted-foreground">
              {isReady
                ? 'Connected'
                : `Checking status automatically · ${formatElapsed(elapsedSec)}`}
            </p>
          )}
        </div>

        <ul className="space-y-2.5 border-t border-border pt-5 text-left">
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

        {timedOut && (
          <div className="pt-1">
            <Button onClick={retryNow} className="w-full gap-2">
              <RefreshCw className="size-4" />
              Retry now
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
