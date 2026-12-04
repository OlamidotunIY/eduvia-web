import { CheckCircle2, Circle, Globe, Loader2 } from 'lucide-react';
import { useUpdateApplicationSettingsMutation } from '../../../application';
import { extractErrorMessage } from '@/shared/lib/errors';
import { Badge } from '@/shared/ui/badge';
import { Switch } from '@/shared/ui/switch';

interface MarketplaceListingStatusCardProps {
  organizationId: string;
  marketplaceListed: boolean;
  identityComplete: boolean;
  payoutsVerified: boolean;
  hasActivePlan: boolean;
  canEdit: boolean;
  onStatusChange: (status: string | null, error: string | null) => void;
}

export function MarketplaceListingStatusCard({
  organizationId,
  marketplaceListed,
  identityComplete,
  payoutsVerified,
  hasActivePlan,
  canEdit,
  onStatusChange,
}: MarketplaceListingStatusCardProps) {
  const updateSettingsMutation =
    useUpdateApplicationSettingsMutation(organizationId);

  const canGoLive = identityComplete && payoutsVerified && hasActivePlan;

  const handleToggle = async (next: boolean) => {
    if (next && !canGoLive) {
      onStatusChange(
        null,
        'Complete Identity, Payouts Verification, and at least 1 active Tuition Plan before publishing publicly.',
      );
      return;
    }

    try {
      await updateSettingsMutation.mutateAsync({ marketplaceListed: next });
      onStatusChange(
        next
          ? 'Your academy is now publicly listed on the Eduvia Marketplace.'
          : 'Your academy listing has been paused.',
        null,
      );
    } catch (err) {
      onStatusChange(
        null,
        extractErrorMessage(err, 'Failed to update marketplace listing status.'),
      );
    }
  };

  const checklist = [
    { label: 'Identity profile complete', done: identityComplete },
    { label: 'Stripe Connect KYC & payouts verified', done: payoutsVerified },
    { label: 'At least 1 active tuition plan', done: hasActivePlan },
  ];

  return (
    <div className="rounded-2xl bg-secondary/55 dark:bg-secondary/35 p-5 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Globe className="size-4.5" />
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Marketplace Visibility
              </h3>
              <Badge
                variant={marketplaceListed ? 'default' : 'outline'}
                className="text-[10px]"
              >
                {marketplaceListed ? 'Live' : 'Draft'}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              Publish your academy on Eduvia Marketplace so parents can discover
              and enroll their children.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {updateSettingsMutation.isPending ? (
            <Loader2 className="size-4 animate-spin text-primary" />
          ) : null}
          <Switch
            checked={marketplaceListed}
            disabled={
              !canEdit ||
              updateSettingsMutation.isPending ||
              (!marketplaceListed && !canGoLive)
            }
            onCheckedChange={(checked) => void handleToggle(checked)}
            aria-label="Toggle public marketplace listing"
          />
        </div>
      </div>

      <ul className="space-y-1.5 text-xs">
        {checklist.map((item) => (
          <li key={item.label} className="flex items-center gap-2">
            {item.done ? (
              <CheckCircle2 className="size-3.5 text-emerald-500 shrink-0" />
            ) : (
              <Circle className="size-3.5 text-muted-foreground/50 shrink-0" />
            )}
            <span
              className={
                item.done ? 'text-foreground' : 'text-muted-foreground'
              }
            >
              {item.label}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
