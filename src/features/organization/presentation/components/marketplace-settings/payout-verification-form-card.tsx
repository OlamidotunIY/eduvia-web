import { ConnectAccountOnboarding } from '@stripe/react-connect-js';
import {
  StripeConnectProvider,
  useConnectStatusQuery,
} from '@/features/billing';

interface PayoutVerificationFormCardProps {
  organizationId: string;
  isVerified: boolean;
  isVerifying: boolean;
  onVerificationExit: () => void;
}

export function PayoutVerificationFormCard({
  organizationId,
  isVerified,
  isVerifying,
  onVerificationExit,
}: PayoutVerificationFormCardProps) {
  const connectQuery = useConnectStatusQuery(organizationId);

  return (
    <div className="rounded-2xl bg-secondary/55 dark:bg-secondary/35 p-5 space-y-4">
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Identity &amp; Bank Verification
        </span>
      </div>

      {isVerified ? (
        <p className="text-sm text-muted-foreground">
          All required compliance and bank verification checks are complete.
        </p>
      ) : isVerifying ? (
        <div className="rounded-xl bg-background p-4">
          <StripeConnectProvider organizationId={organizationId}>
            <ConnectAccountOnboarding
              onExit={() => {
                onVerificationExit();
                void connectQuery.refetch();
              }}
            />
          </StripeConnectProvider>
        </div>
      ) : (
        <p className="text-sm italic text-muted-foreground">
          Click Start Verification to enter your organization and payout bank
          details here.
        </p>
      )}
    </div>
  );
}
