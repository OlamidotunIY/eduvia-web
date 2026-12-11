import * as React from "react";
import {
  useTable,
  type ColumnDef,
  type ColumnFiltersState,
  type ColumnVisibilityState,
  type RowData,
  type SortingState,
} from "@tanstack/react-table";
import { Settings2 } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/ui/table";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { cn } from "@/shared/lib/utils";
import { DataEmptyState, DataToolbar } from "../data-view";
import {
  dataTableFeatures,
  type DataTableFeatures,
} from "./data-table-features";
import { DataTablePagination } from "./data-table-pagination";

export interface DataTableProps<TData extends RowData> {
  columns: ColumnDef<DataTableFeatures, TData>[];
  data: TData[];
  isLoading?: boolean;
  emptyHeading?: string;
  emptyDescription?: string;
  emptyIcon?: React.ComponentType<{ className?: string }> | React.ReactNode;
  emptyAction?: React.ReactNode;
  searchKey?: string;
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  onRowClick?: (row: TData) => void;
  className?: string;
  onReload?: () => void;
  isReloading?: boolean;
  filterContent?: React.ReactNode;
  onFilterClick?: () => void;
  isFiltered?: boolean;
  filterSlot?: React.ReactNode;
  enableColumnVisibility?: boolean;
  columnLabels?: Record<string, string>;
  toolbarActions?: React.ReactNode;
  getRowClassName?: (row: TData) => string | undefined;
}

export function DataTable<TData extends RowData>({
  columns,
  data,
  isLoading = false,
  emptyHeading,
  emptyDescription,
  emptyIcon,
  emptyAction,
  searchKey,
  searchValue,
  onSearchChange,
  searchPlaceholder = "Search...",
  onRowClick,
  getRowClassName,
  className,
  onReload,
  isReloading = false,
  filterContent,
  onFilterClick,
  isFiltered = false,
  filterSlot,
  enableColumnVisibility = true,
  columnLabels,
  toolbarActions,
}: DataTableProps<TData>) {
  const [sorting, setSorting] = React.useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>(
    [],
  );
  const [columnVisibility, setColumnVisibility] =
    React.useState<ColumnVisibilityState>({});

  const isSearchControlled =
    Boolean(searchKey) &&
    searchValue !== undefined &&
    onSearchChange !== undefined;

  const effectiveColumnFilters = React.useMemo<ColumnFiltersState>(() => {
    if (!isSearchControlled || !searchKey) return columnFilters;
    const withoutSearch = columnFilters.filter((f) => f.id !== searchKey);
    if (!searchValue) return withoutSearch;
    return [...withoutSearch, { id: searchKey, value: searchValue }];
  }, [columnFilters, isSearchControlled, searchKey, searchValue]);

  const table = useTable({
    features: dataTableFeatures,
    data,
    columns,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onColumnVisibilityChange: setColumnVisibility,
    state: {
      sorting,
      columnFilters: effectiveColumnFilters,
      columnVisibility,
    },
  });
  const isEmpty = !isLoading && table.getRowModel().rows.length === 0;

  const currentSearchValue = isSearchControlled
    ? (searchValue ?? "")
    : searchKey
      ? ((table.getColumn(searchKey)?.getFilterValue() as string) ?? "")
      : "";

  const handleSearchChange = searchKey
    ? (value: string) => {
        if (isSearchControlled) {
          onSearchChange?.(value);
          table.setPageIndex(0);
        } else {
          table.getColumn(searchKey)?.setFilterValue(value);
        }
      }
    : undefined;

  const settingsSlot = enableColumnVisibility ? (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="sm"
            className="size-8 sm:size-auto sm:h-8 gap-2 rounded-lg p-0 sm:px-2.5 text-xs text-muted-foreground"
            aria-label="Settings"
            title="Settings"
          >
            <Settings2 className="size-3.5" />
            <span className="hidden sm:inline">Settings</span>
          </Button>
        }
      />
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Toggle columns</DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          {table
            .getAllLeafColumns()
            .filter((column) => column.getCanHide())
            .map((column) => (
              <DropdownMenuCheckboxItem
                key={column.id}
                checked={column.getIsVisible()}
                onCheckedChange={(checked) => column.toggleVisibility(checked)}
              >
                {columnLabels?.[column.id] ?? column.id}
              </DropdownMenuCheckboxItem>
            ))}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  ) : undefined;

  return (
    <div
      className={cn("flex min-h-0 w-full flex-1 flex-col gap-4", className)}
    >
      <DataToolbar
        filterContent={filterContent}
        onFilterClick={onFilterClick}
        isFiltered={isFiltered}
        filterSlot={filterSlot}
        searchValue={currentSearchValue}
        onSearchChange={handleSearchChange}
        searchPlaceholder={searchPlaceholder}
        onReload={onReload}
        isReloading={isReloading}
        isLoading={isLoading}
        settingsSlot={settingsSlot}
        toolbarActions={toolbarActions}
      />
      <div className="flex-1">
        <div className="border-b border-border/80">
          {isEmpty ? (
            <div className="flex min-h-[300px] flex-col overflow-hidden">
              <Table>
                <TableHeader className="[&_th]:px-4 [&_th:first-child]:rounded-l-lg [&_th:last-child]:rounded-r-lg [&_tr]:border-0 [&_tr]:bg-muted/50 [&_tr]:hover:bg-muted/50">
                  <HeaderRows table={table} />
                </TableHeader>
              </Table>
              <DataEmptyState
                icon={emptyIcon}
                heading={emptyHeading}
                description={emptyDescription}
                action={emptyAction}
                className="bg-transparent hover:bg-transparent"
              />
            </div>
          ) : (
            <div className="overflow-hidden">
              <Table>
                <TableHeader className="[&_th]:px-4 [&_th:first-child]:rounded-l-lg [&_th:last-child]:rounded-r-lg [&_tr]:border-0 [&_tr]:bg-muted/50 [&_tr]:hover:bg-muted/50">
                  <HeaderRows table={table} />
                </TableHeader>
                <TableBody className="[&_td]:px-4 [&_td]:py-3 [&_tr]:hover:bg-transparent">
                  {isLoading
                    ? Array.from({ length: 6 }).map((_, rowIndex) => (
                        <TableRow key={rowIndex} className="hover:bg-transparent">
                          {columns.map((_, cellIndex) => (
                            <TableCell key={cellIndex}>
                              <Skeleton className="h-4 w-full" />
                            </TableCell>
                          ))}
                        </TableRow>
                      ))
                    : table.getRowModel().rows.map((row) => (
                        <TableRow
                          key={row.id}
                          onClick={() => onRowClick?.(row.original)}
                          className={cn(
                            "hover:bg-transparent",
                            onRowClick && "cursor-pointer",
                            getRowClassName?.(row.original),
                          )}
                        >
                          {row.getVisibleCells().map((cell) => (
                            <TableCell key={cell.id}>
                              <table.FlexRender cell={cell} />
                            </TableCell>
                          ))}
                        </TableRow>
                      ))}
                </TableBody>
              </Table>
            </div>
          )}
        </div>
      </div>
      {!isLoading ? (
        <DataTablePagination table={table} className="mt-auto shrink-0 pt-2" />
      ) : null}
    </div>
  );
}

function HeaderRows<TData extends RowData>({
  table,
}: {
  table: ReturnType<typeof useTable<DataTableFeatures, TData>>;
}) {
  return (
    <>
      {table.getHeaderGroups().map((headerGroup) => (
        <TableRow key={headerGroup.id}>
          {headerGroup.headers.map((header) => (
            <TableHead key={header.id}>
              {header.isPlaceholder ? null : (
                <table.FlexRender header={header} />
              )}
            </TableHead>
          ))}
        </TableRow>
      ))}
    </>
  );
}
