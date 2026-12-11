import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";

export interface DataPaginationProps {
  totalItems: number;
  pageIndex: number;
  pageCount: number;
  canPreviousPage: boolean;
  canNextPage: boolean;
  onFirstPage: () => void;
  onPreviousPage: () => void;
  onNextPage: () => void;
  onLastPage: () => void;
  className?: string;
}

/** View-agnostic pagination bar shared across DataTable and DataCard. */
export function DataPagination({
  totalItems,
  pageIndex,
  pageCount,
  canPreviousPage,
  canNextPage,
  onFirstPage,
  onPreviousPage,
  onNextPage,
  onLastPage,
  className,
}: DataPaginationProps) {
  return (
    <div
      className={cn(
        "flex items-center justify-between px-2 py-3 text-xs",
        className,
      )}
    >
      <span className="flex-1 text-muted-foreground">
        {totalItems} total item(s)
      </span>
      <div className="flex items-center gap-4">
        <span className="font-medium">
          Page {pageIndex + 1} of {Math.max(1, pageCount)}
        </span>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon-xs"
            onClick={onFirstPage}
            disabled={!canPreviousPage}
            aria-label="First page"
          >
            <ChevronsLeft />
          </Button>
          <Button
            variant="ghost"
            size="icon-xs"
            onClick={onPreviousPage}
            disabled={!canPreviousPage}
            aria-label="Previous page"
          >
            <ChevronLeft />
          </Button>
          <Button
            variant="ghost"
            size="icon-xs"
            onClick={onNextPage}
            disabled={!canNextPage}
            aria-label="Next page"
          >
            <ChevronRight />
          </Button>
          <Button
            variant="ghost"
            size="icon-xs"
            onClick={onLastPage}
            disabled={!canNextPage}
            aria-label="Last page"
          >
            <ChevronsRight />
          </Button>
        </div>
      </div>
    </div>
  );
}
