import { Compass, Settings } from "lucide-react";
import { APP_ROUTES } from "@/shared/constant/routes.constants";
import type { MarketplaceOrganization } from "@/shared/domain";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/skeleton";
import { AcademyCard } from "../academy-card";

interface BrowseResultsGridProps {
  organizations: MarketplaceOrganization[];
  isLoading: boolean;
  audienceMode: "parent" | "teacher" | "auto";
  hasFilters: boolean;
  activeSubjectName?: string | null;
  activeCategoryName?: string | null;
  isTeacher: boolean;
  hasActiveOrg: boolean;
  activeOrganizationName?: string | null;
  onClearAllFilters: () => void;
  onNavigate: (route: string) => void;
}

export function BrowseResultsGrid({
  organizations,
  isLoading,
  audienceMode,
  hasFilters,
  activeSubjectName,
  activeCategoryName,
  isTeacher,
  hasActiveOrg,
  activeOrganizationName,
  onClearAllFilters,
  onNavigate,
}: BrowseResultsGridProps) {
  if (isLoading) {
    return (
      <div className="grid gap-x-6 gap-y-9 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {[0, 1, 2, 3, 4, 5, 6, 7].map((idx) => (
          <div key={idx} className="space-y-3">
            <Skeleton className="aspect-[16/10] w-full rounded-2xl" />
            <Skeleton className="h-4 w-36" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-28" />
          </div>
        ))}
      </div>
    );
  }

  if (organizations.length > 0) {
    return (
      <div className="grid gap-x-6 gap-y-9 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 pb-8">
        {organizations.map((org) => (
          <AcademyCard
            key={org.id}
            organization={org}
            ctaMode={audienceMode}
          />
        ))}
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-border bg-muted/40 px-6 py-16 text-center space-y-4">
      <div className="mx-auto grid size-12 place-items-center rounded-full bg-emerald-100 text-emerald-700 dark:text-emerald-400">
        <Compass className="size-6" />
      </div>
      <div className="space-y-2">
        <h2 className="font-heading text-xl font-bold text-foreground">
          {hasFilters
            ? "No academies match these filters yet"
            : activeSubjectName || activeCategoryName
              ? `No public academies listed for ${activeSubjectName ?? activeCategoryName} yet`
              : "No public academies listed yet"}
        </h2>
        <p className="mx-auto max-w-md text-sm text-muted-foreground">
          {hasFilters
            ? "Try clearing or relaxing one of your active filters."
            : isTeacher && hasActiveOrg
              ? `Complete the Marketplace Setup for ${activeOrganizationName} to publish your academy here.`
              : "Explore other subjects from the top bar or check back as new academies go live."}
        </p>
      </div>
      <div className="flex flex-wrap justify-center gap-3 pt-1">
        {hasFilters ? (
          <Button
            type="button"
            variant="outline"
            onClick={onClearAllFilters}
            className="border-border bg-background text-foreground"
          >
            Clear filters
          </Button>
        ) : activeSubjectName || activeCategoryName ? (
          <Button
            type="button"
            variant="outline"
            onClick={() => onNavigate(APP_ROUTES.MARKETPLACE_SUBJECTS)}
            className="border-border bg-background text-foreground"
          >
            Explore all subjects
          </Button>
        ) : (
          isTeacher &&
          hasActiveOrg && (
            <Button
              type="button"
              className="gap-2 bg-emerald-700 text-white hover:bg-emerald-800"
              onClick={() =>
                onNavigate(APP_ROUTES.ORGANIZATION_MARKETPLACE_SETTINGS)
              }
            >
              <Settings className="size-4" />
              <span>Open Marketplace Setup</span>
            </Button>
          )
        )}
      </div>
    </div>
  );
}
