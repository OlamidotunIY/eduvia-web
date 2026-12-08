import { Feather, Pencil, PenTool, Plus } from "lucide-react";
import { useRef } from "react";
import { cn } from "@/shared/lib/utils";
import {
  PEN_WIDTH_STOPS,
  type BoardPenVariant,
} from "../../../application/store/board-session.store";
import { WidthDotSlider } from "./width-dot-slider";

interface PenPopoverProps {
  penVariant: BoardPenVariant;
  strokeWidth: number;
  inkColor: string;
  recentColors: string[];
  onSelectVariant: (variant: BoardPenVariant) => void;
  onSelectWidth: (width: number) => void;
  onSelectColor: (color: string) => void;
}

const PEN_VARIANTS: Array<{
  id: BoardPenVariant;
  label: string;
  icon: typeof PenTool;
}> = [
  { id: "ballpoint", label: "Pen", icon: PenTool },
  { id: "fountain", label: "Fountain", icon: Feather },
  { id: "pencil", label: "Pencil", icon: Pencil },
];

export function PenPopover({
  penVariant,
  strokeWidth,
  inkColor,
  recentColors,
  onSelectVariant,
  onSelectWidth,
  onSelectColor,
}: PenPopoverProps) {
  const customInputRef = useRef<HTMLInputElement | null>(null);

  return (
    <div className="w-[272px] space-y-3.5 rounded-2xl border border-border/80 bg-popover/98 p-3.5 text-popover-foreground shadow-xl backdrop-blur-md">
      {/* 1. Pen Type Selector */}
      <div className="space-y-1.5">
        <div className="text-[11px] font-medium text-muted-foreground">
          Pen Style
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {PEN_VARIANTS.map((item) => {
            const Icon = item.icon;
            const active = penVariant === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectVariant(item.id)}
                className={cn(
                  "flex flex-col items-center justify-center gap-1 rounded-xl border py-2 text-[11px] font-medium transition-colors cursor-pointer",
                  active
                    ? "border-primary/60 bg-primary/12 text-primary"
                    : "border-border/60 bg-background/50 text-muted-foreground hover:bg-secondary hover:text-foreground",
                )}
              >
                <Icon className="size-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Connected-Dot Width Range */}
      <WidthDotSlider
        label="Stroke Width"
        stops={PEN_WIDTH_STOPS}
        value={strokeWidth}
        minVisualPx={4}
        maxVisualPx={17}
        accentColor={inkColor}
        onChange={onSelectWidth}
      />

      {/* 3. 5×6 Color Grid (29 Most-Used LRU Swatches + 1 Custom Color Picker at Tail) */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-[11px] font-medium text-muted-foreground">
          <span>Colors</span>
          <span className="font-mono text-[10px] uppercase text-muted-foreground/80">
            {inkColor}
          </span>
        </div>

        <div className="grid grid-cols-6 gap-2">
          {recentColors.map((color) => {
            const active = inkColor.toLowerCase() === color.toLowerCase();
            return (
              <button
                key={color}
                type="button"
                onClick={() => onSelectColor(color)}
                title={color}
                aria-label={`Select color ${color}`}
                className={cn(
                  "size-7 rounded-full border transition-transform cursor-pointer",
                  active
                    ? "scale-110 border-transparent ring-2 ring-primary ring-offset-2 ring-offset-popover"
                    : "border-border/70 hover:scale-105",
                )}
                style={{ backgroundColor: color }}
              />
            );
          })}

          {/* Tail-end Custom Color Picker (adds to LRU list on pick) */}
          <div className="relative">
            <button
              type="button"
              onClick={() => customInputRef.current?.click()}
              title="Custom color"
              aria-label="Pick custom color"
              className="grid size-7 place-items-center rounded-full border border-border/80 text-white shadow-xs transition-transform hover:scale-105 cursor-pointer"
              style={{
                background:
                  "conic-gradient(from 0deg, #ef4444, #f59e0b, #22c55e, #06b6d4, #3b82f6, #a855f7, #ec4899, #ef4444)",
              }}
            >
              <span className="grid size-4 place-items-center rounded-full bg-background/85 text-foreground">
                <Plus className="size-3" />
              </span>
            </button>
            <input
              ref={customInputRef}
              type="color"
              value={/^#[0-9a-fA-F]{6}$/.test(inkColor) ? inkColor : "#2563eb"}
              onChange={(e) => onSelectColor(e.target.value)}
              aria-label="Custom ink color"
              className="sr-only"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
