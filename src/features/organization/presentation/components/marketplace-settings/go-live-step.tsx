import { ArrowLeft, ArrowRight, Store } from 'lucide-react';
import { extractErrorMessage } from '@/shared/lib/errors';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Switch } from '@/shared/ui/switch';
import { useUpdateApplicationSettingsMutation } from '../../../application';

interface GoLiveStepProps {
  organizationId: string;
  slug?: string | null;
  activeOrgName: string;
  marketplaceListed: boolean;
  step3Complete: boolean;
  canManageMarketplace: boolean;
  onStatusChange: (status: string | null, error: string | null) => void;
  onBack: () => void;
  onOpenTeacherHiring: () => void;
}

export function GoLiveStep({
  organizationId,
  slug,
  activeOrgName,
  marketplaceListed,
  step3Complete,
  canManageMarketplace,
  onStatusChange,
  onBack,
  onOpenTeacherHiring,
}: GoLiveStepProps) {
  const updateSettingsMutation = useUpdateApplicationSettingsMutation(
    organizationId,
    slug,
  );

  const handleToggleMarketplaceListed = (next: boolean) => {
    onStatusChange(null, null);
    updateSettingsMutation.mutate(
      { marketplaceListed: next },
      {
        onSuccess: (updated) => {
          onStatusChange(
            updated.marketplaceListed
              ? 'Compliance complete! Your academy is now open for student enrollments.'
              : 'Your academy listing has been paused.',
            null,
          );
        },
        onError: (err) => {
          onStatusChange(
            null,
            extractErrorMessage(err, 'Could not update marketplace visibility.'),
          );
        },
      },
    );
  };

  return (
    <div className="space-y-5 rounded-xl border border-border/70 bg-card/40 p-6">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Store className="size-4 text-primary" />
          <h3 className="text-sm font-semibold text-foreground">
            Step 3 · Open Academy for Student Enrollment
          </h3>
        </div>
        <Badge variant={step3Complete ? 'default' : 'outline'}>
          {marketplaceListed ? 'Publicly Listed' : 'Final Step'}
        </Badge>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 rounded-lg border border-border/60 bg-background p-4">
        <div className="space-y-1">
          <p className="text-sm font-semibold text-foreground">
            Publish to Student Marketplace
          </p>
          <p className="text-xs text-muted-foreground">
            Once published, families can discover {activeOrgName} across subject
            pages and subscribe to your active tuition plans.
          </p>
        </div>
        <Switch
          checked={marketplaceListed}
          disabled={!canManageMarketplace || updateSettingsMutation.isPending}
          onCheckedChange={handleToggleMarketplaceListed}
          aria-label="Publish academy for student enrollment"
        />
      </div>

      {step3Complete && (
        <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="space-y-0.5">
            <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
              Required Marketplace Compliance Complete
            </p>
            <p className="text-xs text-muted-foreground">
              You can leave setup here, or optionally configure teacher hiring
              roles and subjects.
            </p>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={onOpenTeacherHiring}
            className="h-8 text-xs font-semibold shrink-0"
          >
            Optional: Set Up Teacher Hiring
            <ArrowRight className="ml-1.5 size-3.5" />
          </Button>
        </div>
      )}

      <div className="flex items-center justify-between pt-2 border-t border-border/50">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onBack}
          className="h-9 text-xs"
        >
          <ArrowLeft className="mr-1.5 size-3.5" />
          Back
        </Button>
        {!marketplaceListed && (
          <Button
            type="button"
            size="sm"
            disabled={!canManageMarketplace || updateSettingsMutation.isPending}
            onClick={() => handleToggleMarketplaceListed(true)}
            className="h-9 px-5 text-xs font-semibold"
          >
            {updateSettingsMutation.isPending
              ? 'Publishing…'
              : 'Publish & Complete Compliance'}
          </Button>
        )}
      </div>
    </div>
  );
}
