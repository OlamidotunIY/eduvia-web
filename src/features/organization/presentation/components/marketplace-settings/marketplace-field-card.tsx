import { Pencil, X } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/shared/lib/utils';
import { Button } from '@/shared/ui/button';

interface MarketplaceFieldCardProps {
  label: string;
  required?: boolean;
  isEditing: boolean;
  canEdit: boolean;
  isSaving?: boolean;
  onStartEdit: () => void;
  onCancelEdit: () => void;
  statusBadge?: ReactNode;
  className?: string;
  children: ReactNode;
}

export function MarketplaceFieldCard({
  label,
  required = false,
  isEditing,
  canEdit,
  isSaving = false,
  onStartEdit,
  onCancelEdit,
  statusBadge,
  className,
  children,
}: MarketplaceFieldCardProps) {
  return (
    <div
      className={cn(
        'rounded-2xl bg-secondary/55 dark:bg-secondary/35 p-5 transition-colors',
        isEditing && 'bg-secondary/75 dark:bg-secondary/50',
        className,
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {label}
            {required ? <span className="ml-1 text-destructive">*</span> : null}
          </span>
          {statusBadge}
        </div>

        {canEdit ? (
          isEditing ? (
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              onClick={onCancelEdit}
              disabled={isSaving}
              aria-label={`Cancel editing ${label}`}
              className="size-7 text-muted-foreground hover:text-foreground"
            >
              <X className="size-3.5" />
            </Button>
          ) : (
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              onClick={onStartEdit}
              aria-label={`Edit ${label}`}
              className="size-7 text-muted-foreground hover:text-foreground"
            >
              <Pencil className="size-3.5" />
            </Button>
          )
        ) : null}
      </div>

      <div className="mt-3">{children}</div>
    </div>
  );
}
