import { useMemo, useState } from "react";
import { createColumnHelper } from "@tanstack/react-table";
import { BookOpen, Layers, Sparkles } from "lucide-react";
import {
  type PlatformSubjectTaxonomyItem,
  usePlatformSubjectsTaxonomyQuery,
} from "@/features/curriculum";
import {
  DataTable,
  type DataTableFeatures,
} from "@/shared/composites/data-table";
import type { PlatformSubject } from "@/shared/domain";
import { Badge } from "@/shared/ui/badge";
import {
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
} from "@/shared/ui/dropdown-menu";

interface PlatformSubjectRow {
  id: string;
  name: string;
  shortCode: string;
  description: string | null;
  category: string;
  featured: boolean;
  slug: string;
  topicsCount: number;
}

const columnHelper = createColumnHelper<
  DataTableFeatures,
  PlatformSubjectRow
>();

interface PlatformSubjectsCatalogProps {
  subjects: PlatformSubject[];
  isLoading: boolean;
  isRefreshing: boolean;
  error?: Error | null;
  onRefresh: () => void;
}

export function PlatformSubjectsCatalog({
  subjects,
  isLoading,
  isRefreshing,
  error,
  onRefresh,
}: PlatformSubjectsCatalogProps) {
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [selectedTier, setSelectedTier] = useState("ALL");
  const taxonomyQuery = usePlatformSubjectsTaxonomyQuery();

  const taxonomyBySubjectId = useMemo(() => {
    const byId = new Map<string, PlatformSubjectTaxonomyItem>();
    for (const item of taxonomyQuery.data ?? []) {
      byId.set(item.id, item);
    }
    return byId;
  }, [taxonomyQuery.data]);

  const rows = useMemo<PlatformSubjectRow[]>(
    () =>
      subjects.map((subject) => {
        const taxonomy = taxonomyBySubjectId.get(subject.id);
        return {
          id: subject.id,
          name: subject.name,
          shortCode: subject.shortCode,
          description: subject.description ?? null,
          category: taxonomy?.category ?? "General",
          featured: Boolean(taxonomy?.featured),
          slug: taxonomy?.slug ?? "—",
          topicsCount: taxonomy?.topics?.length ?? 0,
        };
      }),
    [subjects, taxonomyBySubjectId],
  );

  const availableCategories = useMemo(
    () => Array.from(new Set(rows.map((r) => r.category))).sort(),
    [rows],
  );

  const featuredCount = useMemo(
    () => rows.filter((r) => r.featured).length,
    [rows],
  );

  const hasAnyTopics = useMemo(
    () => rows.some((r) => r.topicsCount > 0),
    [rows],
  );

  const filteredRows = useMemo(
    () =>
      rows.filter((row) => {
        if (selectedCategory !== "ALL" && row.category !== selectedCategory) {
          return false;
        }
        if (selectedTier === "FEATURED" && !row.featured) {
          return false;
        }
        if (selectedTier === "STANDARD" && row.featured) {
          return false;
        }
        return true;
      }),
    [rows, selectedCategory, selectedTier],
  );

  const isFiltered = selectedCategory !== "ALL" || selectedTier !== "ALL";

  const columnLabels = useMemo<Record<string, string>>(
    () => ({
      name: "Subject",
      shortCode: "Code",
      category: "Category",
      slugOrTopics: hasAnyTopics ? "Topics" : "Slug",
      status: "Status",
    }),
    [hasAnyTopics],
  );

  const columns = useMemo(
    () =>
      columnHelper.columns([
        columnHelper.accessor("name", {
          id: "name",
          header: "Subject",
          cell: ({ row }) => (
            <div className="py-0.5">
              <div className="text-sm font-medium text-foreground">
                {row.original.name}
              </div>
              {row.original.description ? (
                <div className="mt-0.5 line-clamp-1 max-w-md text-xs text-muted-foreground">
                  {row.original.description}
                </div>
              ) : null}
            </div>
          ),
        }),
        columnHelper.accessor("shortCode", {
          id: "shortCode",
          header: "Code",
          cell: ({ row }) => (
            <span className="font-mono text-xs text-muted-foreground">
              {row.original.shortCode}
            </span>
          ),
        }),
        columnHelper.accessor("category", {
          id: "category",
          header: "Category",
          cell: ({ row }) => (
            <Badge variant="secondary" className="font-normal">
              {row.original.category}
            </Badge>
          ),
        }),
        columnHelper.display({
          id: "slugOrTopics",
          header: hasAnyTopics ? "Topics" : "Slug",
          cell: ({ row }) => (
            <span className="text-xs text-muted-foreground">
              {hasAnyTopics ? row.original.topicsCount : row.original.slug}
            </span>
          ),
        }),
        columnHelper.display({
          id: "status",
          header: "Status",
          cell: ({ row }) => (
            <div className="flex items-center gap-1.5">
              <span className="inline-flex items-center rounded-full border border-emerald-500/40 bg-emerald-500/10 px-3 py-0.5 text-xs font-medium text-emerald-400">
                Active
              </span>
              {row.original.featured ? (
                <Badge variant="secondary">Featured</Badge>
              ) : null}
            </div>
          ),
        }),
      ]),
    [hasAnyTopics],
  );

  const filterContent = (
    <div className="space-y-3">
      <div>
        <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Category
        </div>
        <DropdownMenuRadioGroup
          value={selectedCategory}
          onValueChange={(val) => setSelectedCategory(val ?? "ALL")}
        >
          <DropdownMenuRadioItem value="ALL">All categories</DropdownMenuRadioItem>
          {availableCategories.map((category) => (
            <DropdownMenuRadioItem key={category} value={category}>
              {category}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </div>

      <DropdownMenuSeparator />

      <div>
        <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Visibility
        </div>
        <DropdownMenuRadioGroup
          value={selectedTier}
          onValueChange={(val) => setSelectedTier(val ?? "ALL")}
        >
          <DropdownMenuRadioItem value="ALL">All subjects</DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="FEATURED">Featured</DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="STANDARD">Standard</DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
      </div>

      {isFiltered ? (
        <>
          <DropdownMenuSeparator />
          <button
            type="button"
            className="w-full rounded-sm px-2 py-1.5 text-left text-xs font-medium text-destructive hover:bg-destructive/10"
            onClick={() => {
              setSelectedCategory("ALL");
              setSelectedTier("ALL");
            }}
          >
            Clear filters
          </button>
        </>
      ) : null}
    </div>
  );

  return (
    <section className="flex min-h-0 flex-1 flex-col gap-6 pb-12">
      <div>
        <p className="text-sm font-medium text-primary">Platform Catalog</p>
        <h1 className="mt-1 font-heading text-3xl font-semibold tracking-tight">
          Platform Subjects
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
          Canonical Eduvia subject catalog linking curriculum trees, tutor
          profiles, and marketplace discovery.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-border/70 bg-card p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
            <Layers className="size-3.5 text-primary" />
            <span>Total Platform Subjects</span>
          </div>
          <div className="mt-2 font-heading text-2xl font-bold text-foreground">
            {isLoading ? "—" : subjects.length}
          </div>
        </div>

        <div className="rounded-xl border border-border/70 bg-card p-4">
          <div className="text-xs font-medium text-muted-foreground">
            Categories
          </div>
          <div className="mt-2 font-heading text-2xl font-bold text-foreground">
            {isLoading ? "—" : availableCategories.length}
          </div>
        </div>

        <div className="rounded-xl border border-border/70 bg-card p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
            <Sparkles className="size-3.5 text-primary" />
            <span>Featured Subjects</span>
          </div>
          <div className="mt-2 font-heading text-2xl font-bold text-foreground">
            {isLoading ? "—" : featuredCount}
          </div>
        </div>
      </div>

      {error ? (
        <p className="rounded-lg border border-destructive/20 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {error.message || "We could not load platform subjects."}
        </p>
      ) : null}

      <DataTable
        columns={columns}
        data={filteredRows}
        isLoading={isLoading}
        isReloading={isRefreshing}
        onReload={onRefresh}
        filterContent={filterContent}
        isFiltered={isFiltered}
        searchKey="name"
        searchPlaceholder="Search platform subjects..."
        columnLabels={columnLabels}
        emptyIcon={BookOpen}
        emptyHeading="No platform subjects found"
        emptyDescription="Try clearing your filters or refreshing the platform catalog."
      />
    </section>
  );
}
