import { loadConnectAndInitialize } from '@stripe/connect-js';
import { ConnectComponentsProvider } from '@stripe/react-connect-js';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { useMemo, useState, type ReactNode } from 'react';
import { extractErrorMessage } from '@/shared/lib/errors';
import { Button } from '@/shared/ui/button';
import { billingRepository } from '../../infrastructure';
import { STRIPE_PUBLISHABLE_KEY } from './stripe-connect-config';

interface StripeConnectProviderProps {
  organizationId: string;
  children: ReactNode;
}

export function StripeConnectProvider({
  organizationId,
  children,
}: StripeConnectProviderProps) {
  const [sessionError, setSessionError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  const connectInstance = useMemo(() => {
    if (!STRIPE_PUBLISHABLE_KEY || !organizationId) return null;

    const isDark =
      typeof document !== 'undefined' &&
      document.documentElement.classList.contains('dark');

    return loadConnectAndInitialize({
      publishableKey: STRIPE_PUBLISHABLE_KEY,
      fetchClientSecret: async () => {
        setSessionError(null);
        try {
          const session =
            await billingRepository.createConnectAccountSession(organizationId);
          return session.clientSecret;
        } catch (err) {
          const msg = extractErrorMessage(
            err,
            'Could not initialize verification session.',
          );
          setSessionError(msg);
          throw err;
        }
      },
      appearance: {
        overlays: 'dialog',
        variables: {
          colorPrimary: '#059669',
          colorBackground: isDark ? '#0f1419' : '#ffffff',
          colorText: isDark ? '#f1f5f9' : '#0f172a',
          borderRadius: '10px',
        },
      },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [organizationId, attempt]);

  if (!connectInstance) {
    return (
      <div className="rounded-xl bg-amber-500/10 p-4 text-xs text-amber-800 dark:text-amber-200">
        Stripe Connect requires{' '}
        <code className="font-mono font-semibold">
          VITE_STRIPE_PUBLISHABLE_KEY
        </code>{' '}
        to be configured.
      </div>
    );
  }

  if (sessionError) {
    return (
      <div className="rounded-xl bg-destructive/10 p-4 space-y-3">
        <div className="flex items-start gap-2 text-xs text-destructive">
          <AlertCircle className="size-4 shrink-0 mt-0.5" />
          <span>{sessionError}</span>
        </div>
        <div className="flex justify-end">
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-8 gap-1.5 text-xs"
            onClick={() => {
              setSessionError(null);
              setAttempt((n) => n + 1);
            }}
          >
            <RefreshCw className="size-3.5" />
            Retry
          </Button>
        </div>
      </div>
    );
  }

  return (
    <ConnectComponentsProvider key={attempt} connectInstance={connectInstance}>
      {children}
    </ConnectComponentsProvider>
  );
}
