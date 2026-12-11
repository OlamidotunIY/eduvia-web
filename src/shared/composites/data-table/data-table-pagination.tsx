import type { ReactTable, RowData } from "@tanstack/react-table";
import { DataPagination } from "../data-view";
import type { DataTableFeatures } from "./data-table-features";

export interface DataTablePaginationProps<TData extends RowData> {
  table: ReactTable<DataTableFeatures, TData>;
  className?: string;
}

export function DataTablePagination<TData extends RowData>({
  table,
  className,
}: DataTablePaginationProps<TData>) {
  return (
    <DataPagination
      totalItems={table.getFilteredRowModel().rows.length}
      pageIndex={table.state.pagination.pageIndex}
      pageCount={Math.max(1, table.getPageCount())}
      canPreviousPage={table.getCanPreviousPage()}
      canNextPage={table.getCanNextPage()}
      onFirstPage={() => table.firstPage()}
      onPreviousPage={() => table.previousPage()}
      onNextPage={() => table.nextPage()}
      onLastPage={() => table.lastPage()}
      className={className}
    />
  );
}
