import { useEffect, useState } from 'react';
import { CheckCircle2, Cloud, RefreshCw } from 'lucide-react';
import { Logo } from '@/shared/ui/logo';
import { Button } from '@/shared/ui/button';
import { serverWakeStore } from '@/shared/store/server-wake-state';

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

  const title = isReady
    ? `${displayName} is ready`
    : timedOut
      ? 'Still starting up'
      : `Waking up ${displayName}`;

  const statusDescription = isReady
    ? 'Connecting your workspace…'
    : timedOut
      ? 'Taking longer than usual. Tap retry to check again.'
      : serverBooted
        ? `Starting ${displayName} services…`
        : 'Waking cloud server…';

  const progressPercent = isReady
    ? 100
    : Math.min(92, Math.round(10 + (1 - Math.exp(-elapsedSec / 55)) * 82));

  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy={!timedOut}
      className="fixed inset-0 z-[110] flex min-h-svh w-full items-center justify-center bg-background/95 p-6 backdrop-blur-md animate-in fade-in duration-300"
    >
      <div className="w-full max-w-xs space-y-5 text-center">
        <div className="flex justify-center">
          <Logo size="lg" />
        </div>

        <div className="space-y-1.5">
          <div className="inline-flex items-center justify-center gap-2 text-foreground">
            {isReady ? (
              <CheckCircle2 className="size-4 shrink-0 text-primary" />
            ) : (
              <Cloud className="size-4 shrink-0 text-primary animate-pulse" />
            )}
            <h2 className="font-heading text-base font-semibold tracking-tight">
              {title}
            </h2>
          </div>
          <p className="text-xs text-muted-foreground">{statusDescription}</p>
        </div>

        <div className="mx-auto h-1 w-48 overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-primary transition-all duration-700 ease-out"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        {timedOut && (
          <div className="pt-1">
            <Button onClick={retryNow} size="sm" className="gap-1.5">
              <RefreshCw className="size-3.5" />
              Retry now
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
