import * as React from "react";
import { cn } from "@/shared/lib/utils";
import { Card } from "@/shared/ui/card";
import { Skeleton } from "@/shared/ui/skeleton";
import {
  DataEmptyState,
  DataPagination,
  DataToolbar,
} from "../data-view";

export interface DataCardProps<TData> {
  data: TData[];
  renderCard: (item: TData, index: number) => React.ReactNode;
  getItemKey?: (item: TData, index: number) => string | number;
  renderSkeleton?: (index: number) => React.ReactNode;
  gridClassName?: string;
  pageSize?: number;
  isLoading?: boolean;
  emptyHeading?: string;
  emptyDescription?: string;
  emptyIcon?: React.ComponentType<{ className?: string }> | React.ReactNode;
  emptyAction?: React.ReactNode;
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  getSearchText?: (item: TData) => string;
  searchPredicate?: (item: TData, query: string) => boolean;
  onReload?: () => void;
  isReloading?: boolean;
  filterContent?: React.ReactNode;
  onFilterClick?: () => void;
  isFiltered?: boolean;
  filterSlot?: React.ReactNode;
  settingsSlot?: React.ReactNode;
  toolbarActions?: React.ReactNode;
  className?: string;
}

const DEFAULT_GRID_CLASS_NAME =
  "grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3";

function DefaultCardSkeleton() {
  return (
    <Card size="sm" className="gap-3 border-0 bg-card/80 p-4 shadow-none ring-0">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-2 flex-1">
          <Skeleton className="h-4 w-2/3" />
          <Skeleton className="h-3 w-1/3" />
        </div>
        <Skeleton className="h-5 w-16 rounded-full" />
      </div>
      <Skeleton className="h-5 w-24 rounded-md" />
      <div className="space-y-2 pt-1">
        <Skeleton className="h-3.5 w-full" />
        <Skeleton className="h-3.5 w-3/4" />
      </div>
      <div className="flex items-center justify-between border-t border-border/60 pt-3">
        <Skeleton className="h-3 w-20" />
        <div className="flex gap-1.5">
          <Skeleton className="size-7 rounded-md" />
          <Skeleton className="size-7 rounded-md" />
        </div>
      </div>
    </Card>
  );
}

/** Global reusable card-grid collection composite sharing toolbar, search, and pagination with DataTable. */
export function DataCard<TData>({
  data,
  renderCard,
  getItemKey,
  renderSkeleton,
  gridClassName = DEFAULT_GRID_CLASS_NAME,
  pageSize = 9,
  isLoading = false,
  emptyHeading,
  emptyDescription,
  emptyIcon,
  emptyAction,
  searchValue,
  onSearchChange,
  searchPlaceholder = "Search...",
  getSearchText,
  searchPredicate,
  onReload,
  isReloading = false,
  filterContent,
  onFilterClick,
  isFiltered = false,
  filterSlot,
  settingsSlot,
  toolbarActions,
  className,
}: DataCardProps<TData>) {
  const [internalSearch, setInternalSearch] = React.useState("");
  const [pageIndex, setPageIndex] = React.useState(0);

  const isSearchControlled =
    searchValue !== undefined && onSearchChange !== undefined;
  const activeSearch = isSearchControlled ? searchValue : internalSearch;
  const canSearch = Boolean(
    isSearchControlled || getSearchText || searchPredicate,
  );

  const handleSearchChange = (value: string) => {
    setPageIndex(0);
    if (isSearchControlled) {
      onSearchChange?.(value);
    } else {
      setInternalSearch(value);
    }
  };

  const filteredItems = React.useMemo(() => {
    const query = activeSearch.trim().toLowerCase();
    if (!query) return data;
    if (searchPredicate) {
      return data.filter((item) => searchPredicate(item, query));
    }
    if (getSearchText) {
      return data.filter((item) =>
        getSearchText(item).toLowerCase().includes(query),
      );
    }
    return data;
  }, [activeSearch, data, getSearchText, searchPredicate]);

  const safePageSize = Math.max(1, pageSize);
  const pageCount = Math.max(1, Math.ceil(filteredItems.length / safePageSize));
  const safePageIndex = Math.min(pageIndex, pageCount - 1);

  const pagedItems = React.useMemo(() => {
    const start = safePageIndex * safePageSize;
    return filteredItems.slice(start, start + safePageSize);
  }, [filteredItems, safePageIndex, safePageSize]);

  const isEmpty = !isLoading && filteredItems.length === 0;

  return (
    <div
      className={cn("flex min-h-0 w-full flex-1 flex-col gap-5", className)}
    >
      <DataToolbar
        filterContent={filterContent}
        onFilterClick={onFilterClick}
        isFiltered={isFiltered}
        filterSlot={filterSlot}
        searchValue={activeSearch}
        onSearchChange={canSearch ? handleSearchChange : undefined}
        searchPlaceholder={searchPlaceholder}
        onReload={onReload}
        isReloading={isReloading}
        isLoading={isLoading}
        settingsSlot={settingsSlot}
        toolbarActions={toolbarActions}
      />

      <div className="flex-1">
        {isEmpty ? (
          <div className="flex min-h-[300px] flex-col rounded-xl border border-dashed border-border/70">
            <DataEmptyState
              icon={emptyIcon}
              heading={emptyHeading}
              description={emptyDescription}
              action={emptyAction}
              className="bg-transparent hover:bg-transparent"
            />
          </div>
        ) : isLoading ? (
          <div className={gridClassName}>
            {Array.from({ length: Math.min(6, safePageSize) }).map((_, index) =>
              renderSkeleton ? (
                <React.Fragment key={index}>{renderSkeleton(index)}</React.Fragment>
              ) : (
                <DefaultCardSkeleton key={index} />
              ),
            )}
          </div>
        ) : (
          <div className={gridClassName}>
            {pagedItems.map((item, idx) => {
              const globalIndex = safePageIndex * safePageSize + idx;
              const key = getItemKey ? getItemKey(item, globalIndex) : globalIndex;
              return (
                <React.Fragment key={key}>
                  {renderCard(item, globalIndex)}
                </React.Fragment>
              );
            })}
          </div>
        )}
      </div>

      {!isLoading ? (
        <DataPagination
          totalItems={filteredItems.length}
          pageIndex={safePageIndex}
          pageCount={pageCount}
          canPreviousPage={safePageIndex > 0}
          canNextPage={safePageIndex < pageCount - 1}
          onFirstPage={() => setPageIndex(0)}
          onPreviousPage={() => setPageIndex(Math.max(0, safePageIndex - 1))}
          onNextPage={() =>
            setPageIndex(Math.min(pageCount - 1, safePageIndex + 1))
          }
          onLastPage={() => setPageIndex(pageCount - 1)}
          className="mt-auto shrink-0 pt-2"
        />
      ) : null}
    </div>
  );
}
