import { ChevronLeft, ChevronRight, Compass } from "lucide-react";
import { useRef } from "react";
import { Link } from "react-router-dom";
import { APP_ROUTES } from "@/shared/constant/routes.constants";
import type { MarketplaceOrganization } from "@/shared/domain";
import { Button } from "@/shared/ui/button";
import { Card } from "@/shared/ui/card";
import { Skeleton } from "@/shared/ui/skeleton";
import { AcademyCard } from "./academy-card";

interface TrendingAcademiesSectionProps {
  organizations: MarketplaceOrganization[];
  isLoading: boolean;
  onLaunchAcademy: () => void;
}

export function TrendingAcademiesSection({
  organizations,
  isLoading,
  onLaunchAcademy,
}: TrendingAcademiesSectionProps) {
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  const trendingList = organizations.slice(0, 8);

  const scrollByCards = (direction: "left" | "right") => {
    const node = scrollContainerRef.current;
    if (!node) return;
    const distance = Math.max(300, node.clientWidth * 0.78);
    node.scrollBy({
      left: direction === "left" ? -distance : distance,
      behavior: "smooth",
    });
  };

  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h2 className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-[26px]">
          Trending tutoring academies
        </h2>
        <Link
          to={APP_ROUTES.MARKETPLACE_SUBJECTS}
          className="text-sm font-semibold text-emerald-700 dark:text-emerald-400 hover:text-emerald-800 dark:hover:text-emerald-300 shrink-0"
        >
          See all
        </Link>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((idx) => (
            <Card
              key={idx}
              size="sm"
              variant="borderless"
              className="gap-3 pt-0 overflow-hidden"
            >
              <Skeleton className="aspect-[16/9] w-full rounded-none" />
              <div className="space-y-3 px-4 pb-4">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-24" />
              </div>
            </Card>
          ))}
        </div>
      ) : trendingList.length > 0 ? (
        <div className="relative">
          {trendingList.length > 4 && (
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Scroll trending academies left"
              onClick={() => scrollByCards("left")}
              className="hidden lg:flex absolute -left-4 top-24 z-10 size-10 rounded-full border-border bg-card text-foreground shadow-md hover:bg-muted"
            >
              <ChevronLeft className="size-4" />
            </Button>
          )}

          <div
            ref={scrollContainerRef}
            className="flex gap-6 overflow-x-auto scroll-smooth snap-x snap-mandatory no-scrollbar pb-1"
          >
            {trendingList.map((org) => (
              <div
                key={org.id}
                className="w-[275px] sm:w-[290px] lg:w-[calc((100%-4.5rem)/4)] shrink-0 snap-start"
              >
                <AcademyCard organization={org} ctaMode="auto" />
              </div>
            ))}
          </div>

          {trendingList.length > 4 && (
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Scroll trending academies right"
              onClick={() => scrollByCards("right")}
              className="hidden lg:flex absolute -right-4 top-24 z-10 size-10 rounded-full border-border bg-card text-foreground shadow-md hover:bg-muted"
            >
              <ChevronRight className="size-4" />
            </Button>
          )}
        </div>
      ) : (
        <div className="flex flex-col items-start justify-between gap-4 rounded-xl border border-border bg-muted/40 p-6 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <Compass className="mt-0.5 size-5 shrink-0 text-emerald-700 dark:text-emerald-400" />
            <div>
              <h3 className="font-heading text-base font-bold text-foreground">
                No public academies listed yet
              </h3>
              <p className="text-sm text-muted-foreground">
                Verified academies appear here as soon as they publish their
                storefront and tuition plans in Eduvia.
              </p>
            </div>
          </div>
          <Button
            type="button"
            size="sm"
            className="shrink-0 bg-emerald-700 text-white hover:bg-emerald-800"
            onClick={onLaunchAcademy}
          >
            Launch an Academy
          </Button>
        </div>
      )}
    </section>
  );
}
