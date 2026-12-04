import { loadConnectAndInitialize } from '@stripe/connect-js';
import { ConnectComponentsProvider } from '@stripe/react-connect-js';
import { useMemo, type ReactNode } from 'react';
import { billingRepository } from '../../infrastructure';

const STRIPE_PUBLISHABLE_KEY =
  (import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY as string | undefined)?.trim() ??
  '';

interface StripeConnectProviderProps {
  organizationId: string;
  children: ReactNode;
}

export function isStripePublishableKeyConfigured(): boolean {
  return STRIPE_PUBLISHABLE_KEY.length > 0;
}

export function StripeConnectProvider({
  organizationId,
  children,
}: StripeConnectProviderProps) {
  const connectInstance = useMemo(() => {
    if (!STRIPE_PUBLISHABLE_KEY || !organizationId) return null;

    const isDark =
      typeof document !== 'undefined' &&
      document.documentElement.classList.contains('dark');

    return loadConnectAndInitialize({
      publishableKey: STRIPE_PUBLISHABLE_KEY,
      fetchClientSecret: async () => {
        const session =
          await billingRepository.createConnectAccountSession(organizationId);
        return session.clientSecret;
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
  }, [organizationId]);

  if (!connectInstance) {
    return (
      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-800 dark:text-amber-200">
        Stripe Connect embedded components require{' '}
        <code className="font-mono font-semibold">
          VITE_STRIPE_PUBLISHABLE_KEY
        </code>{' '}
        in your frontend environment configuration.
      </div>
    );
  }

  return (
    <ConnectComponentsProvider connectInstance={connectInstance}>
      {children}
    </ConnectComponentsProvider>
  );
}
