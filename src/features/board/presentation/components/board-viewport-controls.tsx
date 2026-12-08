import { Maximize, Minus, Plus, RotateCcw } from "lucide-react";
import type { BoardSurfaceStyle } from "@/shared/domain";
import { Button } from "@/shared/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";

interface BoardViewportControlsProps {
  zoom: number;
  surfaceStyle: BoardSurfaceStyle;
  canChangeSurface: boolean;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetZoom: () => void;
  onFitToContent?: () => void;
  onSurfaceStyleChange: (style: BoardSurfaceStyle) => void;
}

export function BoardViewportControls({
  zoom,
  surfaceStyle,
  canChangeSurface,
  onZoomIn,
  onZoomOut,
  onResetZoom,
  onFitToContent,
  onSurfaceStyleChange,
}: BoardViewportControlsProps) {
  const zoomPercent = Math.round(zoom * 100);

  return (
    <div className="flex items-center gap-1.5 rounded-xl border border-border/70 bg-background/90 px-2 py-1.5 shadow-sm backdrop-blur">
      {canChangeSurface ? (
        <Select
          value={surfaceStyle}
          onValueChange={(val) => {
            if (val) onSurfaceStyleChange(val as BoardSurfaceStyle);
          }}
        >
          <SelectTrigger className="h-7 min-w-28 w-auto border-0 bg-transparent text-xs shadow-none">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="whiteboard">Whiteboard</SelectItem>
            <SelectItem value="blackboard">Blackboard</SelectItem>
            <SelectItem value="notebook">Notebook</SelectItem>
            <SelectItem value="grid">Grid</SelectItem>
          </SelectContent>
        </Select>
      ) : null}

      {surfaceStyle === "notebook" ? (
        <span className="px-2 text-[11px] font-medium text-muted-foreground">
          100% · Vertical
        </span>
      ) : (
        <div className="flex items-center gap-0.5">
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          onClick={onZoomOut}
          aria-label="Zoom out"
          className="size-7"
        >
          <Minus className="size-3.5" />
        </Button>

        <button
          type="button"
          onClick={onResetZoom}
          className="min-w-11 rounded px-1.5 py-0.5 text-center font-mono text-[11px] font-medium text-foreground hover:bg-secondary cursor-pointer"
          title="Reset zoom to 100%"
        >
          {zoomPercent}%
        </button>

        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          onClick={onZoomIn}
          aria-label="Zoom in"
          className="size-7"
        >
          <Plus className="size-3.5" />
        </Button>

        {onFitToContent ? (
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            onClick={onFitToContent}
            aria-label="Fit to content"
            className="size-7"
          >
            <Maximize className="size-3.5" />
          </Button>
        ) : null}

        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          onClick={onResetZoom}
          aria-label="Reset viewport"
          className="size-7"
        >
          <RotateCcw className="size-3" />
        </Button>
      </div>
      )}
    </div>
  );
}
