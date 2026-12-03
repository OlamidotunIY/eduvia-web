import { CheckCircle2, Clock, UserCheck, XCircle } from 'lucide-react';
import { Badge } from '@/shared/ui/badge';
import { Card } from '@/shared/ui/card';
import { Skeleton } from '@/shared/ui/skeleton';
import { Tabs, TabsList, TabsTrigger } from '@/shared/ui/tabs';

export type ApplicationTab = 'all' | 'pending_review' | 'approved' | 'declined';

export interface ApplicationStatusCounts {
  total: number;
  pending: number;
  approved: number;
  declined: number;
}

interface ApplicationsKpiGridProps {
  counts: ApplicationStatusCounts;
  isLoading: boolean;
  activeTab: ApplicationTab;
  onTabChange: (tab: ApplicationTab) => void;
}

export function ApplicationsKpiGrid({
  counts,
  isLoading,
  activeTab,
  onTabChange,
}: ApplicationsKpiGridProps) {
  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Card className="bg-card/70 border-border/70 rounded-xl shadow-none py-0">
          <div className="flex flex-row items-center gap-4 px-5 py-4">
            <div className="size-10 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
              <UserCheck className="size-5" />
            </div>
            <div className="flex flex-col min-w-0">
              <p className="text-xs font-normal text-muted-foreground">
                Total applications
              </p>
              <h3 className="text-2xl font-bold tracking-tight text-foreground mt-0.5">
                {isLoading ? <Skeleton className="h-7 w-10" /> : counts.total}
              </h3>
            </div>
          </div>
        </Card>

        <Card className="bg-card/70 border-border/70 rounded-xl shadow-none py-0">
          <div className="flex flex-row items-center gap-4 px-5 py-4">
            <div className="size-10 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-500 flex items-center justify-center shrink-0">
              <Clock className="size-5" />
            </div>
            <div className="flex flex-col min-w-0">
              <p className="text-xs font-normal text-muted-foreground">
                Pending review
              </p>
              <h3 className="text-2xl font-bold tracking-tight text-foreground mt-0.5">
                {isLoading ? <Skeleton className="h-7 w-10" /> : counts.pending}
              </h3>
            </div>
          </div>
        </Card>

        <Card className="bg-card/70 border-border/70 rounded-xl shadow-none py-0">
          <div className="flex flex-row items-center gap-4 px-5 py-4">
            <div className="size-10 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 flex items-center justify-center shrink-0">
              <CheckCircle2 className="size-5" />
            </div>
            <div className="flex flex-col min-w-0">
              <p className="text-xs font-normal text-muted-foreground">
                Approved
              </p>
              <h3 className="text-2xl font-bold tracking-tight text-foreground mt-0.5">
                {isLoading ? (
                  <Skeleton className="h-7 w-10" />
                ) : (
                  counts.approved
                )}
              </h3>
            </div>
          </div>
        </Card>

        <Card className="bg-card/70 border-border/70 rounded-xl shadow-none py-0">
          <div className="flex flex-row items-center gap-4 px-5 py-4">
            <div className="size-10 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-500 flex items-center justify-center shrink-0">
              <XCircle className="size-5" />
            </div>
            <div className="flex flex-col min-w-0">
              <p className="text-xs font-normal text-muted-foreground">
                Declined
              </p>
              <h3 className="text-2xl font-bold tracking-tight text-foreground mt-0.5">
                {isLoading ? (
                  <Skeleton className="h-7 w-10" />
                ) : (
                  counts.declined
                )}
              </h3>
            </div>
          </div>
        </Card>
      </div>

      <Tabs
        value={activeTab}
        onValueChange={(value) => onTabChange((value as ApplicationTab) ?? 'all')}
        className="gap-4"
      >
        <TabsList className="w-fit flex-wrap h-auto p-1">
          <TabsTrigger value="all" className="text-xs px-3 py-1.5 gap-1.5">
            <span>All</span>
            <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
              {counts.total}
            </Badge>
          </TabsTrigger>
          <TabsTrigger
            value="pending_review"
            className="text-xs px-3 py-1.5 gap-1.5"
          >
            <span>Pending review</span>
            <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
              {counts.pending}
            </Badge>
          </TabsTrigger>
          <TabsTrigger value="approved" className="text-xs px-3 py-1.5 gap-1.5">
            <span>Approved</span>
            <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
              {counts.approved}
            </Badge>
          </TabsTrigger>
          <TabsTrigger value="declined" className="text-xs px-3 py-1.5 gap-1.5">
            <span>Declined</span>
            <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
              {counts.declined}
            </Badge>
          </TabsTrigger>
        </TabsList>
      </Tabs>
    </>
  );
}
