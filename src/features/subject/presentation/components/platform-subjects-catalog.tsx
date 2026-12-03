import { useMemo, useState } from "react";
import { useForm } from "@tanstack/react-form";
import { Layers, RefreshCw, Search, Sparkles } from "lucide-react";
import {
  type PlatformSubjectTaxonomyItem,
  usePlatformSubjectsTaxonomyQuery,
} from "@/features/curriculum";
import type { PlatformSubject } from "@/shared/domain";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Skeleton } from "@/shared/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/ui/table";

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
  const [searchQuery, setSearchQuery] = useState("");
  const taxonomyQuery = usePlatformSubjectsTaxonomyQuery();

  const searchForm = useForm({
    defaultValues: { query: "" },
  });

  const taxonomyBySubjectId = useMemo(() => {
    const byId = new Map<string, PlatformSubjectTaxonomyItem>();
    for (const item of taxonomyQuery.data ?? []) {
      byId.set(item.id, item);
    }
    return byId;
  }, [taxonomyQuery.data]);

  const categoriesCount = useMemo(
    () =>
      new Set(
        subjects.map(
          (subject) => taxonomyBySubjectId.get(subject.id)?.category ?? "General",
        ),
      ).size,
    [subjects, taxonomyBySubjectId],
  );

  const featuredCount = useMemo(
    () =>
      subjects.filter((subject) =>
        Boolean(taxonomyBySubjectId.get(subject.id)?.featured),
      ).length,
    [subjects, taxonomyBySubjectId],
  );

  const hasAnyTopics = useMemo(
    () => (taxonomyQuery.data ?? []).some((item) => (item.topics?.length ?? 0) > 0),
    [taxonomyQuery.data],
  );

  const filteredSubjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return subjects;
    return subjects.filter((subject) => {
      const category = taxonomyBySubjectId.get(subject.id)?.category ?? "";
      return (
        subject.name.toLowerCase().includes(q) ||
        subject.shortCode.toLowerCase().includes(q) ||
        category.toLowerCase().includes(q) ||
        (subject.description?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [subjects, searchQuery, taxonomyBySubjectId]);

  return (
    <section className="flex min-h-0 flex-1 flex-col gap-6 pb-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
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
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onRefresh}
          disabled={isRefreshing}
          className="gap-1.5"
        >
          <RefreshCw className={isRefreshing ? "size-3.5 animate-spin" : "size-3.5"} />
          Refresh
        </Button>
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
            {isLoading ? "—" : categoriesCount}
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

      <form
        onSubmit={(event) => event.preventDefault()}
        className="flex items-center gap-3"
      >
        <searchForm.Field name="query">
          {(field) => (
            <div className="relative w-full max-w-md">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                name={field.name}
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(event) => {
                  field.handleChange(event.target.value);
                  setSearchQuery(event.target.value);
                }}
                placeholder="Filter by subject name, code (e.g. MAT, GSCI), or category..."
                className="pl-9"
              />
            </div>
          )}
        </searchForm.Field>
      </form>

      {error ? (
        <p className="rounded-lg border border-destructive/20 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {error.message || "We could not load platform subjects."}
        </p>
      ) : null}

      <div className="rounded-xl border border-border/70 bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="px-4">Subject</TableHead>
              <TableHead className="px-4">Code</TableHead>
              <TableHead className="px-4">Category</TableHead>
              <TableHead className="px-4">
                {hasAnyTopics ? "Topics" : "Slug"}
              </TableHead>
              <TableHead className="px-4">Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 6 }).map((_, index) => (
                <TableRow key={index}>
                  <TableCell className="px-4 py-3" colSpan={5}>
                    <Skeleton className="h-6 w-full rounded" />
                  </TableCell>
                </TableRow>
              ))
            ) : filteredSubjects.length === 0 ? (
              <TableRow>
                <TableCell
                  className="px-4 py-12 text-center text-sm text-muted-foreground"
                  colSpan={5}
                >
                  No platform subjects match your filter.
                </TableCell>
              </TableRow>
            ) : (
              filteredSubjects.map((subject) => {
                const taxonomy = taxonomyBySubjectId.get(subject.id);
                const category = taxonomy?.category ?? "General";
                const isFeatured = Boolean(taxonomy?.featured);
                const topicsCount = taxonomy?.topics?.length ?? 0;

                return (
                  <TableRow key={subject.id}>
                    <TableCell className="px-4 py-3 whitespace-normal">
                      <div className="font-medium text-foreground">
                        {subject.name}
                      </div>
                      {subject.description ? (
                        <div className="mt-0.5 line-clamp-1 max-w-md text-xs text-muted-foreground">
                          {subject.description}
                        </div>
                      ) : null}
                    </TableCell>
                    <TableCell className="px-4 py-3 font-mono text-xs text-muted-foreground">
                      {subject.shortCode}
                    </TableCell>
                    <TableCell className="px-4 py-3">
                      <Badge variant="secondary" className="font-normal">
                        {category}
                      </Badge>
                    </TableCell>
                    <TableCell className="px-4 py-3 text-xs text-muted-foreground">
                      {hasAnyTopics ? topicsCount : (taxonomy?.slug ?? "—")}
                    </TableCell>
                    <TableCell className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        <Badge
                          variant="outline"
                          className="border-emerald-500/40 bg-emerald-500/10 text-emerald-400"
                        >
                          Active
                        </Badge>
                        {isFeatured ? (
                          <Badge variant="secondary">Featured</Badge>
                        ) : null}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>
    </section>
  );
}
