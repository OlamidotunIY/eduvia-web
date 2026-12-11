import { AlertTriangle, Award, BookOpenCheck, Users } from "lucide-react";
import type {
  MasteryTier,
  OrgStudentProgressItem,
  OrgStudentsProgressMeta,
} from "@/shared/domain";
import { cn } from "@/shared/lib/utils";
import { Card } from "@/shared/ui/card";
import { Skeleton } from "@/shared/ui/skeleton";

interface StudentProgressMasteryChartProps {
  students: OrgStudentProgressItem[];
  meta?: OrgStudentsProgressMeta;
  selectedTier: string;
  onSelectTier: (tier: string) => void;
  isLoading?: boolean;
}

const TIER_CONFIG: Array<{
  tier: MasteryTier;
  rangeLabel: string;
  barClass: string;
  dotClass: string;
  activeRingClass: string;
}> = [
  {
    tier: "Mastered",
    rangeLabel: "≥ 80%",
    barClass: "bg-emerald-500",
    dotClass: "bg-emerald-500",
    activeRingClass: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  },
  {
    tier: "Proficient",
    rangeLabel: "65–79%",
    barClass: "bg-sky-500",
    dotClass: "bg-sky-500",
    activeRingClass: "bg-sky-500/10 text-sky-600 dark:text-sky-400",
  },
  {
    tier: "In Progress",
    rangeLabel: "45–64%",
    barClass: "bg-blue-500",
    dotClass: "bg-blue-500",
    activeRingClass: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
  },
  {
    tier: "Needs Support",
    rangeLabel: "< 45%",
    barClass: "bg-amber-500",
    dotClass: "bg-amber-500",
    activeRingClass: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  },
];

/** Visual mastery distribution bar + compact cohort summary replacing flat KPI boxes. */
export function StudentProgressMasteryChart({
  students,
  meta,
  selectedTier,
  onSelectTier,
  isLoading,
}: StudentProgressMasteryChartProps) {
  if (isLoading) {
    return (
      <Card
        size="sm"
        variant="borderless"
        className="gap-4 p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-2">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-7 w-28" />
          </div>
          <div className="flex gap-3">
            <Skeleton className="h-8 w-28" />
            <Skeleton className="h-8 w-28" />
          </div>
        </div>
        <Skeleton className="h-3 w-full rounded-full" />
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Skeleton className="h-12 rounded-lg" />
          <Skeleton className="h-12 rounded-lg" />
          <Skeleton className="h-12 rounded-lg" />
          <Skeleton className="h-12 rounded-lg" />
        </div>
      </Card>
    );
  }

  const tierCounts = new Map<MasteryTier, number>(
    TIER_CONFIG.map((item) => [item.tier, 0]),
  );
  for (const student of students) {
    const tier = student.summary.masteryTier;
    tierCounts.set(tier, (tierCounts.get(tier) ?? 0) + 1);
  }
  const totalInView = students.length;
  const avgMastery =
    meta?.averageMasteryRate !== undefined ? `${meta.averageMasteryRate}%` : "—";

  return (
    <Card
      size="sm"
      variant="borderless"
      className="gap-4 p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-500">
            <Award className="size-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground">
              Average curriculum mastery
            </p>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold tracking-tight text-foreground">
                {avgMastery}
              </span>
              <span className="text-xs text-muted-foreground">
                across {meta?.totalStudents ?? totalInView} learners
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <Users className="size-3.5 text-primary" />
            <strong className="font-semibold text-foreground">
              {meta?.totalStudents ?? totalInView}
            </strong>{" "}
            enrolled
          </span>
          <span className="inline-flex items-center gap-1.5">
            <BookOpenCheck className="size-3.5 text-primary" />
            <strong className="font-semibold text-foreground">
              {meta?.totalLessonsAttended ?? 0}
            </strong>{" "}
            attended lessons
          </span>
          {(meta?.studentsNeedingSupport ?? 0) > 0 ? (
            <button
              type="button"
              onClick={() =>
                onSelectTier(
                  selectedTier === "Needs Support" ? "all" : "Needs Support",
                )
              }
              className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/10 px-2.5 py-1 font-medium text-amber-600 transition-colors hover:bg-amber-500/20 dark:text-amber-400 cursor-pointer"
            >
              <AlertTriangle className="size-3.5" />
              <span>{meta?.studentsNeedingSupport} need support</span>
            </button>
          ) : null}
        </div>
      </div>

      {/* Stacked Tier Distribution Bar */}
      <div className="flex h-3 w-full overflow-hidden rounded-full bg-muted/50">
        {totalInView > 0 ? (
          TIER_CONFIG.map((cfg) => {
            const count = tierCounts.get(cfg.tier) ?? 0;
            if (count === 0) return null;
            const percent = (count / totalInView) * 100;
            return (
              <button
                key={cfg.tier}
                type="button"
                title={`${cfg.tier}: ${count} learner${count === 1 ? "" : "s"} (${Math.round(percent)}%)`}
                onClick={() =>
                  onSelectTier(selectedTier === cfg.tier ? "all" : cfg.tier)
                }
                className={cn(
                  "h-full transition-all hover:opacity-85 cursor-pointer",
                  cfg.barClass,
                )}
                style={{ width: `${percent}%` }}
              />
            );
          })
        ) : null}
      </div>

      {/* Interactive Tier Breakdown */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {TIER_CONFIG.map((cfg) => {
          const count = tierCounts.get(cfg.tier) ?? 0;
          const share =
            totalInView > 0 ? Math.round((count / totalInView) * 100) : 0;
          const isSelected = selectedTier === cfg.tier;

          return (
            <button
              key={cfg.tier}
              type="button"
              onClick={() => onSelectTier(isSelected ? "all" : cfg.tier)}
              className={cn(
                "flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-left transition-colors cursor-pointer",
                isSelected
                  ? cfg.activeRingClass
                  : "bg-background/60 hover:bg-background/85 dark:bg-background/45 dark:hover:bg-background/65",
              )}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span
                    className={cn("size-2 shrink-0 rounded-full", cfg.dotClass)}
                  />
                  <span className="truncate text-xs font-medium text-foreground">
                    {cfg.tier}
                  </span>
                </div>
                <p className="mt-0.5 text-[10px] text-muted-foreground">
                  {cfg.rangeLabel}
                </p>
              </div>
              <div className="shrink-0 text-right">
                <p className="text-sm font-bold text-foreground">{count}</p>
                <p className="text-[10px] text-muted-foreground">{share}%</p>
              </div>
            </button>
          );
        })}
      </div>
    </Card>
  );
}
