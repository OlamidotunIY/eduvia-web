import {
  createElement,
  isValidElement,
  type ComponentType,
  type ReactNode,
} from "react";
import { Inbox } from "lucide-react";
import { cn } from "@/shared/lib/utils";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/shared/ui/empty";

export interface DataEmptyStateProps {
  icon?: ComponentType<{ className?: string }> | ReactNode;
  heading?: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}

/** Shared collection empty state used by DataTable and DataCard. */
export function DataEmptyState({
  icon: Icon = Inbox,
  heading = "No records found",
  description = "There is no data available to display at this moment.",
  action,
  className,
}: DataEmptyStateProps) {
  const icon = isValidElement(Icon)
    ? Icon
    : createElement(Icon as ComponentType<{ className?: string }>, {
        className: "size-6 text-primary",
      });

  return (
    <Empty
      className={cn(
        "m-auto w-full border-0 p-8 shadow-none bg-transparent hover:bg-transparent",
        className,
      )}
    >
      <EmptyHeader>
        <div className="relative mb-2 flex items-center justify-center">
          <div className="pointer-events-none absolute size-16 rounded-full bg-primary/10 blur-lg" />
          <div className="relative flex size-14 items-center justify-center rounded-2xl border border-primary/20 bg-gradient-to-b from-primary/15 via-primary/10 to-transparent text-primary shadow-xs">
            {icon}
          </div>
        </div>
        <EmptyTitle className="font-heading text-base font-bold text-foreground">
          {heading}
        </EmptyTitle>
        <EmptyDescription className="max-w-sm text-xs leading-relaxed text-muted-foreground">
          {description}
        </EmptyDescription>
      </EmptyHeader>
      {action ? <EmptyContent className="mt-2">{action}</EmptyContent> : null}
    </Empty>
  );
}
