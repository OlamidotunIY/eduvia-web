import { Eraser, Sparkles } from "lucide-react";
import type { BoardEraserMode } from "@/shared/domain";
import { cn } from "@/shared/lib/utils";
import { ERASER_WIDTH_STOPS } from "../../../application/store/board-session.store";
import { WidthDotSlider } from "./width-dot-slider";

interface EraserPopoverProps {
  eraserMode: BoardEraserMode;
  eraserWidth: number;
  onSelectMode: (mode: BoardEraserMode) => void;
  onSelectWidth: (width: number) => void;
}

export function EraserPopover({
  eraserMode,
  eraserWidth,
  onSelectMode,
  onSelectWidth,
}: EraserPopoverProps) {
  return (
    <div className="w-[264px] space-y-3.5 rounded-2xl border border-border/80 bg-popover/98 p-3.5 text-popover-foreground shadow-xl backdrop-blur-md">
      <div className="space-y-1.5">
        <div className="text-[11px] font-medium text-muted-foreground">
          Eraser Mode
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => onSelectMode("stroke")}
            className={cn(
              "flex flex-col items-start gap-0.5 rounded-xl border px-2.5 py-2 text-left transition-colors cursor-pointer",
              eraserMode === "stroke"
                ? "border-primary/60 bg-primary/12 text-primary"
                : "border-border/60 bg-background/50 text-muted-foreground hover:bg-secondary hover:text-foreground",
            )}
          >
            <div className="flex items-center gap-1.5 text-xs font-medium">
              <Sparkles className="size-3.5" />
              <span>Stroke</span>
            </div>
            <span className="text-[10px] leading-tight opacity-80">
              Deletes whole strokes
            </span>
          </button>

          <button
            type="button"
            onClick={() => onSelectMode("partial")}
            className={cn(
              "flex flex-col items-start gap-0.5 rounded-xl border px-2.5 py-2 text-left transition-colors cursor-pointer",
              eraserMode === "partial"
                ? "border-primary/60 bg-primary/12 text-primary"
                : "border-border/60 bg-background/50 text-muted-foreground hover:bg-secondary hover:text-foreground",
            )}
          >
            <div className="flex items-center gap-1.5 text-xs font-medium">
              <Eraser className="size-3.5" />
              <span>Area</span>
            </div>
            <span className="text-[10px] leading-tight opacity-80">
              Erases what it touches
            </span>
          </button>
        </div>
      </div>

      <WidthDotSlider
        label="Duster Size"
        stops={ERASER_WIDTH_STOPS}
        value={eraserWidth}
        minVisualPx={6}
        maxVisualPx={20}
        onChange={onSelectWidth}
      />
    </div>
  );
}
