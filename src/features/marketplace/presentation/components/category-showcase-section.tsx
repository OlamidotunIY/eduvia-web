import { ArrowRight, ChevronRight } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { usePlatformSubjectsTaxonomyQuery } from "@/features/curriculum";
import {
  APP_ROUTES,
  subjectBrowseRoute,
} from "@/shared/constant/routes.constants";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/skeleton";
import {
  groupPlatformSubjectsByCategory,
  toCategorySlug,
} from "../utils/platform-subject-categories";
import { SubjectCardArtwork } from "./subject-card-artwork";

interface MasonryCardItem {
  id: string;
  label: string;
  shortCode: string;
  to: string;
  heightClass: string;
}

/**
 * Mirrors Fiverr's staggered asymmetric 12-card masonry column cadence
 * (tall/short/medium across 4 columns so adjacent cards never look uniform).
 */
const COLUMN_HEIGHT_PATTERN = [
  ["h-[370px]", "h-[225px]", "h-[305px]"],
  ["h-[225px]", "h-[330px]", "h-[345px]"],
  ["h-[260px]", "h-[375px]", "h-[225px]"],
  ["h-[370px]", "h-[245px]", "h-[275px]"],
] as const;

export function CategoryShowcaseSection({
  onCategoryHeaderPassedChange,
}: {
  onCategoryHeaderPassedChange?: (passed: boolean) => void;
}) {
  const taxonomyQuery = usePlatformSubjectsTaxonomyQuery();
  const categoryGroups = useMemo(
    () => groupPlatformSubjectsByCategory(taxonomyQuery.data),
    [taxonomyQuery.data],
  );

  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const tabStripRef = useRef<HTMLDivElement | null>(null);
  const categoryHeaderRef = useRef<HTMLDivElement | null>(null);

  const activeCategory = useMemo(() => {
    if (
      selectedCategory &&
      categoryGroups.some((group) => group.category === selectedCategory)
    ) {
      return selectedCategory;
    }
    return (
      categoryGroups.find((g) => g.subjects.length >= 12)?.category ??
      categoryGroups[0]?.category ??
      "Computing & Programming"
    );
  }, [categoryGroups, selectedCategory]);

  const activeGroup = useMemo(
    () =>
      categoryGroups.find((group) => group.category === activeCategory) ??
      categoryGroups[0],
    [categoryGroups, activeCategory],
  );

  useEffect(() => {
    if (!onCategoryHeaderPassedChange) return;
    const headerEl = categoryHeaderRef.current;
    if (!headerEl) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        const isAboveViewport =
          !entry.isIntersecting && entry.boundingClientRect.bottom <= 72;
        onCategoryHeaderPassedChange(isAboveViewport);
      },
      { rootMargin: "-72px 0px 0px 0px", threshold: 0.01 },
    );

    observer.observe(headerEl);
    return () => {
      observer.disconnect();
      onCategoryHeaderPassedChange(false);
    };
  }, [onCategoryHeaderPassedChange]);

  const masonryColumns = useMemo(() => {
    const subjects = activeGroup?.subjects ?? [];
    const catSlug = toCategorySlug(activeCategory);
    const displayItems: Array<{
      id: string;
      label: string;
      shortCode: string;
      to: string;
    }> = [];

    for (const subject of subjects) {
      if (displayItems.length >= 12) break;
      displayItems.push({
        id: subject.id,
        label: subject.name,
        shortCode: subject.shortCode,
        to: subjectBrowseRoute(
          catSlug,
          subject.slug ?? toCategorySlug(subject.name),
        ),
      });
    }

    if (displayItems.length < 12) {
      for (const subject of subjects) {
        for (const topic of subject.topics) {
          if (displayItems.length >= 12) break;
          displayItems.push({
            id: `${subject.id}-${topic.id}`,
            label: topic.name,
            shortCode: subject.shortCode,
            to: `${subjectBrowseRoute(catSlug, subject.slug ?? toCategorySlug(subject.name))}?q=${encodeURIComponent(topic.name)}`,
          });
        }
        if (displayItems.length >= 12) break;
      }
    }

    const columns: MasonryCardItem[][] = [[], [], [], []];
    displayItems.forEach((item, index) => {
      const colIdx = index % 4;
      const rowIdx = Math.floor(index / 4);
      const heightClass =
        COLUMN_HEIGHT_PATTERN[colIdx]?.[rowIdx % 3] ?? "h-[225px]";
      columns[colIdx]!.push({
        ...item,
        heightClass,
      });
    });

    return columns;
  }, [activeGroup, activeCategory]);

  const scrollCategoryTabsRight = () => {
    tabStripRef.current?.scrollBy({ left: 260, behavior: "smooth" });
  };

  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-14 lg:px-8 space-y-8">
      {/* Category Pill Header (scrolling past this reveals the Header Category Sub-Nav) */}
      <div
        ref={categoryHeaderRef}
        className="flex items-center gap-3 pb-2"
      >
        <div
          ref={tabStripRef}
          role="tablist"
          aria-label="Academic subject categories"
          className="flex flex-1 items-center gap-2 overflow-x-auto scroll-smooth no-scrollbar"
        >
          {categoryGroups.map((group) => {
            const isActive = group.category === activeCategory;
            return (
              <Button
                key={group.category}
                type="button"
                role="tab"
                aria-selected={isActive}
                variant={isActive ? "default" : "ghost"}
                onClick={() => setSelectedCategory(group.category)}
                className={
                  isActive
                    ? "h-10 shrink-0 rounded-full bg-foreground px-5 text-sm font-semibold text-background hover:bg-foreground/90"
                    : "h-10 shrink-0 rounded-full px-4 text-sm font-semibold text-muted-foreground hover:bg-muted hover:text-foreground"
                }
              >
                {group.category}
              </Button>
            );
          })}
        </div>

        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          aria-label="Scroll categories right"
          onClick={scrollCategoryTabsRight}
          className="size-9 shrink-0 rounded-full border-border bg-card text-foreground shadow-xs hover:bg-muted"
        >
          <ChevronRight className="size-4" />
        </Button>
      </div>

      {/* 4-Column Variable-Height Visual Masonry Grid */}
      {taxonomyQuery.isLoading && !taxonomyQuery.data ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((col) => (
            <div key={col} className="space-y-7">
              <Skeleton className="h-[340px] w-full rounded-2xl" />
              <Skeleton className="h-[240px] w-full rounded-2xl" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4 items-start">
          {masonryColumns.map((columnItems, colIndex) => (
            <div key={colIndex} className="flex flex-col gap-7">
              {columnItems.map((card, rowIndex) => (
                <Link
                  key={card.id}
                  to={card.to}
                  className="group block focus:outline-none"
                >
                  <div
                    className={`w-full overflow-hidden rounded-2xl shadow-xs ring-1 ring-border ${card.heightClass}`}
                  >
                    <SubjectCardArtwork
                      shortCode={card.shortCode}
                      index={colIndex * 3 + rowIndex}
                    />
                  </div>
                  <p className="mt-3 text-[15px] font-semibold text-foreground group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition-colors">
                    {card.label}
                  </p>
                </Link>
              ))}
            </div>
          ))}
        </div>
      )}

      <div className="flex items-center justify-end pt-1">
        <Link
          to={
            activeCategory
              ? subjectBrowseRoute(toCategorySlug(activeCategory))
              : APP_ROUTES.MARKETPLACE_SUBJECTS
          }
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-foreground hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors"
        >
          <span>Explore all in {activeCategory}</span>
          <ArrowRight className="size-4" />
        </Link>
      </div>
    </section>
  );
}
