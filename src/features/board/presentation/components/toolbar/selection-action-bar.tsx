import { Copy, CopyPlus, Scissors, Sparkles, Trash2 } from "lucide-react";
import { Button } from "@/shared/ui/button";

export interface ScreenSelectionBounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

interface SelectionActionBarProps {
  bounds: ScreenSelectionBounds;
  containerSize: { width: number; height: number };
  canEdit: boolean;
  onDuplicate: () => void;
  onCopy: () => void;
  onCut: () => void;
  onBeautify: () => void;
  onDelete: () => void;
}

/**
 * Contextual floating toolbar that appears only when a board area with content is selected.
 * Designed to expand cleanly with subject-specific tools (Graph, Math, Physics, Chemistry, Biology).
 */
export function SelectionActionBar({
  bounds,
  containerSize,
  canEdit,
  onDuplicate,
  onCopy,
  onCut,
  onBeautify,
  onDelete,
}: SelectionActionBarProps) {
  const centerX = (bounds.minX + bounds.maxX) / 2;
  const clampedX = Math.max(150, Math.min(containerSize.width - 150, centerX));
  const preferAbove = bounds.minY > 64;
  const topY = preferAbove
    ? Math.max(12, bounds.minY - 52)
    : Math.min(containerSize.height - 96, bounds.maxY + 12);

  return (
    <div
      className="pointer-events-auto absolute z-25 -translate-x-1/2"
      style={{ left: clampedX, top: topY }}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div className="flex items-center gap-1 rounded-xl border border-border/80 bg-popover/96 px-1.5 py-1 text-popover-foreground shadow-lg backdrop-blur-md">
        {canEdit ? (
          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={onDuplicate}
            title="Duplicate (Ctrl+D)"
            className="h-7 gap-1.5 rounded-lg px-2 text-xs font-medium"
          >
            <CopyPlus className="size-3.5" />
            <span>Duplicate</span>
          </Button>
        ) : null}

        <Button
          type="button"
          variant="ghost"
          size="xs"
          onClick={onCopy}
          title="Copy (Ctrl+C)"
          className="h-7 gap-1.5 rounded-lg px-2 text-xs font-medium"
        >
          <Copy className="size-3.5" />
          <span>Copy</span>
        </Button>

        {canEdit ? (
          <>
            <Button
              type="button"
              variant="ghost"
              size="xs"
              onClick={onCut}
              title="Cut (Ctrl+X)"
              className="h-7 gap-1.5 rounded-lg px-2 text-xs font-medium"
            >
              <Scissors className="size-3.5" />
              <span>Cut</span>
            </Button>

            <div className="mx-0.5 h-4 w-px bg-border/70" />

            <Button
              type="button"
              variant="ghost"
              size="xs"
              onClick={onBeautify}
              title="Beautify & align selected handwriting"
              className="h-7 gap-1.5 rounded-lg px-2 text-xs font-medium text-primary hover:text-primary"
            >
              <Sparkles className="size-3.5" />
              <span>Beautify</span>
            </Button>

            <div className="mx-0.5 h-4 w-px bg-border/70" />

            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              onClick={onDelete}
              title="Delete (Del)"
              aria-label="Delete selection"
              className="size-7 rounded-lg text-destructive hover:text-destructive"
            >
              <Trash2 className="size-3.5" />
            </Button>
          </>
        ) : null}
      </div>
    </div>
  );
}
