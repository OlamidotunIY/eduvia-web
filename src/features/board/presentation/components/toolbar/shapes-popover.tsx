import { useState, type ReactNode } from "react";
import { cn } from "@/shared/lib/utils";
import type { BoardShapeKind } from "../../../application/store/board-session.store";

const DRAWABLE_SYMBOLS: Array<{ glyph: string; label: string }> = [
  { glyph: "θ", label: "Theta" },
  { glyph: "φ", label: "Phi" },
  { glyph: "α", label: "Alpha" },
  { glyph: "β", label: "Beta" },
  { glyph: "γ", label: "Gamma" },
  { glyph: "λ", label: "Lambda" },
  { glyph: "π", label: "Pi" },
  { glyph: "Δ", label: "Delta" },
  { glyph: "Ω", label: "Omega" },
  { glyph: "Σ", label: "Sigma" },
  { glyph: "μ", label: "Mu" },
  { glyph: "∞", label: "Infinity" },
  { glyph: "√", label: "Square Root" },
  { glyph: "∫", label: "Integral" },
  { glyph: "{", label: "Left Brace" },
  { glyph: "}", label: "Right Brace" },
  { glyph: "*", label: "Asterisk" },
  { glyph: "∠", label: "Angle" },
  { glyph: "⊥", label: "Perpendicular" },
  { glyph: "∥", label: "Parallel" },
  { glyph: "≈", label: "Approximately Equal" },
  { glyph: "≠", label: "Not Equal" },
  { glyph: "≤", label: "Less Than or Equal" },
  { glyph: "≥", label: "Greater Than or Equal" },
  { glyph: "⇌", label: "Equilibrium Arrow" },
  { glyph: "±", label: "Plus-Minus" },
  { glyph: "×", label: "Multiply" },
  { glyph: "÷", label: "Divide" },
  { glyph: "°", label: "Degree" },
  { glyph: "∈", label: "Element Of" },
  { glyph: "∪", label: "Union" },
  { glyph: "∩", label: "Intersection" },
  { glyph: "⊂", label: "Subset" },
  { glyph: "∀", label: "For All" },
  { glyph: "∃", label: "There Exists" },
];

interface ShapeOption {
  id: BoardShapeKind;
  label: string;
  glyph: ReactNode;
}

const SHAPE_OPTIONS: ShapeOption[] = [
  {
    id: "line",
    label: "Line",
    glyph: <line x1="4" y1="20" x2="20" y2="4" />,
  },
  {
    id: "dashedLine",
    label: "Dashed Line",
    glyph: <line x1="4" y1="20" x2="20" y2="4" strokeDasharray="3 3" />,
  },
  {
    id: "arrow",
    label: "Arrow",
    glyph: (
      <>
        <line x1="4" y1="20" x2="19" y2="5" />
        <polyline points="11 5 19 5 19 13" />
      </>
    ),
  },
  {
    id: "doubleArrow",
    label: "Double Arrow",
    glyph: (
      <>
        <line x1="5" y1="19" x2="19" y2="5" />
        <polyline points="12 5 19 5 19 12" />
        <polyline points="12 19 5 19 5 12" />
      </>
    ),
  },
  {
    id: "rect",
    label: "Rectangle",
    glyph: <rect x="4" y="5" width="16" height="14" />,
  },
  {
    id: "roundedRect",
    label: "Rounded Rect",
    glyph: <rect x="4" y="5" width="16" height="14" rx="4" />,
  },
  {
    id: "ellipse",
    label: "Circle / Ellipse",
    glyph: <circle cx="12" cy="12" r="8" />,
  },
  {
    id: "triangle",
    label: "Triangle",
    glyph: <polygon points="12 4 21 19 3 19" />,
  },
  {
    id: "rightTriangle",
    label: "Right Triangle (90° + θ, φ)",
    glyph: (
      <>
        <polygon points="5 4 5 20 20 20" />
        <polyline points="5 16 9 16 9 20" />
      </>
    ),
  },
  {
    id: "triangleHeight",
    label: "Triangle with Height (b, h)",
    glyph: (
      <>
        <polygon points="12 4 21 19 3 19" />
        <line x1="12" y1="4" x2="12" y2="19" strokeDasharray="2 2" />
      </>
    ),
  },
  {
    id: "diamond",
    label: "Diamond",
    glyph: <polygon points="12 3 21 12 12 21 3 12" />,
  },
  {
    id: "pentagon",
    label: "Pentagon",
    glyph: <polygon points="12 3 21 9.8 17.6 20 6.4 20 3 9.8" />,
  },
  {
    id: "hexagon",
    label: "Hexagon",
    glyph: <polygon points="21 12 16.5 19.8 7.5 19.8 3 12 7.5 4.2 16.5 4.2" />,
  },
  {
    id: "star",
    label: "Star",
    glyph: (
      <polygon points="12 3 14.8 8.8 21 9.6 16.5 14 17.6 20.2 12 17.2 6.4 20.2 7.5 14 3 9.6 9.2 8.8" />
    ),
  },
  {
    id: "parallelogram",
    label: "Parallelogram",
    glyph: <polygon points="7 6 21 6 17 18 3 18" />,
  },
  {
    id: "trapezoid",
    label: "Trapezoid",
    glyph: <polygon points="7 6 17 6 21 18 3 18" />,
  },
  {
    id: "axes",
    label: "X/Y Axes",
    glyph: (
      <>
        <line x1="3" y1="12" x2="21" y2="12" />
        <line x1="12" y1="21" x2="12" y2="3" />
        <polyline points="18 9 21 12 18 15" />
        <polyline points="9 6 12 3 15 6" />
      </>
    ),
  },
  {
    id: "speechBubble",
    label: "Speech Bubble",
    glyph: (
      <path d="M5 5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H10l-4 3.5V17H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z" />
    ),
  },
];

interface ShapesPopoverProps {
  activeTool: "shape" | "symbol" | string;
  activeShape: BoardShapeKind;
  activeSymbol: string;
  shapeFill: boolean;
  shapeShowLabels: boolean;
  onSelectShape: (shape: BoardShapeKind) => void;
  onSelectSymbol: (symbol: string) => void;
  onToggleFill: (fill: boolean) => void;
  onToggleLabels: (show: boolean) => void;
}

export function ShapesPopover({
  activeTool,
  activeShape,
  activeSymbol,
  shapeFill,
  shapeShowLabels,
  onSelectShape,
  onSelectSymbol,
  onToggleFill,
  onToggleLabels,
}: ShapesPopoverProps) {
  const [tab, setTab] = useState<"shapes" | "symbols">(
    activeTool === "symbol" ? "symbols" : "shapes",
  );

  return (
    <div className="w-[308px] space-y-3 rounded-2xl border border-border/80 bg-popover/98 p-3.5 text-popover-foreground shadow-xl backdrop-blur-md">
      {/* Shapes | Symbols tab bar */}
      <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-muted-foreground">
        <div className="inline-flex rounded-lg border border-border/70 bg-background/60 p-0.5 text-[11px]">
          <button
            type="button"
            onClick={() => setTab("shapes")}
            className={cn(
              "rounded-md px-2.5 py-0.5 font-medium transition-colors cursor-pointer",
              tab === "shapes"
                ? "bg-primary/15 text-primary"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            Shapes
          </button>
          <button
            type="button"
            onClick={() => setTab("symbols")}
            className={cn(
              "rounded-md px-2.5 py-0.5 font-medium transition-colors cursor-pointer",
              tab === "symbols"
                ? "bg-primary/15 text-primary"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            Symbols
          </button>
        </div>

        {tab === "shapes" ? (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onToggleLabels(!shapeShowLabels)}
              title="Show or hide variable labels (a, b, c, l, w, r, θ, φ) on newly drawn shapes"
              className={cn(
                "rounded-lg border px-2 py-0.5 text-[10px] font-medium transition-colors cursor-pointer",
                shapeShowLabels
                  ? "border-primary/60 bg-primary/15 text-primary"
                  : "border-border/70 bg-background/60 text-muted-foreground hover:text-foreground",
              )}
            >
              Labels {shapeShowLabels ? "On" : "Off"}
            </button>

            <div className="inline-flex rounded-lg border border-border/70 bg-background/60 p-0.5 text-[10px]">
              <button
                type="button"
                onClick={() => onToggleFill(false)}
                className={cn(
                  "rounded-md px-2 py-0.5 font-medium transition-colors cursor-pointer",
                  !shapeFill
                    ? "bg-primary/15 text-primary"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                Outline
              </button>
              <button
                type="button"
                onClick={() => onToggleFill(true)}
                className={cn(
                  "rounded-md px-2 py-0.5 font-medium transition-colors cursor-pointer",
                  shapeFill
                    ? "bg-primary/15 text-primary"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                Fill
              </button>
            </div>
          </div>
        ) : (
          <span className="text-[10px] text-muted-foreground">
            Drag on board to size
          </span>
        )}
      </div>

      {tab === "shapes" ? (
        <div className="grid grid-cols-5 gap-1.5">
          {SHAPE_OPTIONS.map((shape) => {
            const active = activeTool === "shape" && activeShape === shape.id;
            return (
              <button
                key={shape.id}
                type="button"
                onClick={() => onSelectShape(shape.id)}
                title={shape.label}
                aria-label={shape.label}
                className={cn(
                  "grid h-10 place-items-center rounded-xl border transition-colors cursor-pointer",
                  active
                    ? "border-primary/60 bg-primary/15 text-primary"
                    : "border-border/50 bg-background/40 text-foreground/85 hover:bg-secondary hover:text-foreground",
                )}
              >
                <svg
                  viewBox="0 0 24 24"
                  className="size-4.5"
                  fill={shapeFill ? "currentColor" : "none"}
                  fillOpacity={shapeFill ? 0.18 : 0}
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  {shape.glyph}
                </svg>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-7 gap-1.5">
          {DRAWABLE_SYMBOLS.map((sym) => {
            const active =
              activeTool === "symbol" && activeSymbol === sym.glyph;
            return (
              <button
                key={sym.glyph}
                type="button"
                onClick={() => onSelectSymbol(sym.glyph)}
                title={sym.label}
                aria-label={sym.label}
                className={cn(
                  "grid h-9 place-items-center rounded-lg border font-serif text-base font-medium transition-colors cursor-pointer",
                  active
                    ? "border-primary/60 bg-primary/15 text-primary"
                    : "border-border/50 bg-background/40 text-foreground/90 hover:bg-secondary hover:text-foreground",
                )}
              >
                {sym.glyph}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
