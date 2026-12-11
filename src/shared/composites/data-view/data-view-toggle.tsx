import { LayoutGrid, Table2 } from "lucide-react";
import { cn } from "@/shared/lib/utils";
import type { DataViewMode } from "@/shared/store";
import { Button } from "@/shared/ui/button";

export interface DataViewToggleProps {
  value: DataViewMode;
  onChange: (mode: DataViewMode) => void;
  className?: string;
}

/** Compact Table / Card view switcher styled to match DataToolbar controls. */
export function DataViewToggle({
  value,
  onChange,
  className,
}: DataViewToggleProps) {
  return (
    <div
      role="group"
      aria-label="Switch collection view"
      className={cn(
        "inline-flex h-8 items-center gap-0.5 rounded-lg border border-border/60 bg-muted/30 p-0.5",
        className,
      )}
    >
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        onClick={() => onChange("table")}
        aria-pressed={value === "table"}
        aria-label="Table view"
        title="Table view"
        className={cn(
          "size-7 rounded-md text-muted-foreground hover:text-foreground",
          value === "table" &&
            "bg-background text-foreground shadow-xs hover:bg-background",
        )}
      >
        <Table2 className="size-3.5" />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        onClick={() => onChange("card")}
        aria-pressed={value === "card"}
        aria-label="Card view"
        title="Card view"
        className={cn(
          "size-7 rounded-md text-muted-foreground hover:text-foreground",
          value === "card" &&
            "bg-background text-foreground shadow-xs hover:bg-background",
        )}
      >
        <LayoutGrid className="size-3.5" />
      </Button>
    </div>
  );
}
