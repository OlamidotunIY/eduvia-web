import { Globe, RefreshCw, UserCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { APP_ROUTES } from '@/shared/constant/routes.constants';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Skeleton } from '@/shared/ui/skeleton';

interface ApplicationsHeaderBarProps {
  isSettingsLoading: boolean;
  isApplicationsFetching: boolean;
  isUpdatingSettings: boolean;
  canReview: boolean;
  marketplaceListed: boolean;
  acceptingTeachers: boolean;
  readyForEnrollment: boolean;
  readyForHiring: boolean;
  onToggleMarketplaceListed: () => void;
  onToggleAccepting: () => void;
  onRefresh: () => void;
}

export function ApplicationsHeaderBar({
  isSettingsLoading,
  isApplicationsFetching,
  isUpdatingSettings,
  canReview,
  marketplaceListed,
  acceptingTeachers,
  readyForEnrollment,
  readyForHiring,
  onToggleMarketplaceListed,
  onToggleAccepting,
  onRefresh,
}: ApplicationsHeaderBarProps) {
  return (
    <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground font-serif">
          Teacher Applications
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground mt-1">
          Review educator applications, inspect qualifications, and approve or
          decline candidates.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2.5 self-start lg:self-auto">
        {isSettingsLoading ? (
          <Skeleton className="h-9 w-44 rounded-lg" />
        ) : (
          <>
            <div className="flex items-center gap-2 rounded-lg border border-border/70 bg-card/70 px-3 py-1.5">
              <Globe className="size-3.5 text-muted-foreground" />
              <Badge
                variant="outline"
                className={
                  marketplaceListed
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-500 text-xs'
                    : 'border-border bg-muted/60 text-muted-foreground text-xs'
                }
              >
                {marketplaceListed
                  ? 'Public on marketplace'
                  : 'Hidden on marketplace'}
              </Badge>
              {canReview &&
                (readyForEnrollment || marketplaceListed ? (
                  <Button
                    type="button"
                    size="xs"
                    variant="ghost"
                    disabled={isUpdatingSettings}
                    onClick={onToggleMarketplaceListed}
                    className="text-xs h-7 px-2 text-foreground hover:bg-muted"
                  >
                    {marketplaceListed ? 'Hide' : 'List publicly'}
                  </Button>
                ) : (
                  <Link
                    to={APP_ROUTES.ORGANIZATION_MARKETPLACE_SETTINGS}
                    className="text-xs font-semibold text-primary hover:underline px-2"
                  >
                    Complete Setup
                  </Link>
                ))}
            </div>

            <div className="flex items-center gap-2 rounded-lg border border-border/70 bg-card/70 px-3 py-1.5">
              <UserCheck className="size-3.5 text-muted-foreground" />
              <Badge
                variant="outline"
                className={
                  acceptingTeachers
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-500 text-xs'
                    : 'border-border bg-muted/60 text-muted-foreground text-xs'
                }
              >
                {acceptingTeachers
                  ? 'Accepting teachers'
                  : 'Applications paused'}
              </Badge>
              {canReview &&
                (readyForHiring || acceptingTeachers ? (
                  <Button
                    type="button"
                    size="xs"
                    variant="ghost"
                    disabled={isUpdatingSettings}
                    onClick={onToggleAccepting}
                    className="text-xs h-7 px-2 text-foreground hover:bg-muted"
                  >
                    {acceptingTeachers ? 'Pause' : 'Open applications'}
                  </Button>
                ) : (
                  <Link
                    to={APP_ROUTES.ORGANIZATION_MARKETPLACE_SETTINGS}
                    className="text-xs font-semibold text-primary hover:underline px-2"
                  >
                    Pick Hiring Subjects
                  </Link>
                ))}
            </div>
          </>
        )}

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onRefresh}
          disabled={isApplicationsFetching}
          className="h-9 px-3 text-xs gap-1.5"
        >
          <RefreshCw
            className={`size-3.5 ${isApplicationsFetching ? 'animate-spin' : ''}`}
          />
          Refresh
        </Button>
      </div>
    </div>
  );
}
