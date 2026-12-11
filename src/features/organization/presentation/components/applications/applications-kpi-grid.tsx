import { CheckCircle2, Clock, LayoutGrid, XCircle } from 'lucide-react';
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
  activeTab: ApplicationTab;
  onTabChange: (tab: ApplicationTab) => void;
}

const TRIGGER_CLASSNAME =
  'h-8 shrink-0 flex-none rounded-lg px-3.5 text-xs font-medium whitespace-nowrap after:inset-x-2 after:-bottom-[9px] after:bg-primary data-active:bg-primary/15! data-active:text-primary! dark:data-active:bg-primary/20! dark:data-active:text-primary!';

export function ApplicationsKpiGrid({
  counts,
  activeTab,
  onTabChange,
}: ApplicationsKpiGridProps) {
  return (
    <Tabs
      value={activeTab}
      onValueChange={(value) => onTabChange((value as ApplicationTab) ?? 'all')}
      className="gap-4"
    >
      <TabsList
        variant="line"
        aria-label="Teacher application status tabs"
        className="h-auto w-full justify-start gap-2 rounded-none border-b border-border bg-transparent p-0 pb-2 overflow-x-auto no-scrollbar flex-nowrap"
      >
        <TabsTrigger value="all" className={TRIGGER_CLASSNAME}>
          <LayoutGrid className="size-3.5" /> All ({counts.total})
        </TabsTrigger>
        <TabsTrigger value="pending_review" className={TRIGGER_CLASSNAME}>
          <Clock className="size-3.5" /> Pending review ({counts.pending})
        </TabsTrigger>
        <TabsTrigger value="approved" className={TRIGGER_CLASSNAME}>
          <CheckCircle2 className="size-3.5" /> Approved ({counts.approved})
        </TabsTrigger>
        <TabsTrigger value="declined" className={TRIGGER_CLASSNAME}>
          <XCircle className="size-3.5" /> Declined ({counts.declined})
        </TabsTrigger>
      </TabsList>
    </Tabs>
  );
}
