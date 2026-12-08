import { cn } from "@/shared/lib/utils";

interface WidthDotSliderProps {
  label: string;
  stops: readonly number[];
  value: number;
  minVisualPx?: number;
  maxVisualPx?: number;
  accentColor?: string;
  onChange: (value: number) => void;
}

/**
 * Horizontal line connecting progressively sized dots (1px -> largest).
 * Clicking any dot immediately sets the active width.
 */
export function WidthDotSlider({
  label,
  stops,
  value,
  minVisualPx = 4,
  maxVisualPx = 18,
  accentColor,
  onChange,
}: WidthDotSliderProps) {
  const count = Math.max(1, stops.length - 1);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-[11px] font-medium text-muted-foreground">
        <span>{label}</span>
        <span className="font-mono text-foreground">{value}px</span>
      </div>

      <div className="relative flex items-center justify-between px-1 py-1.5">
        {/* Straight connecting track line */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-3 top-1/2 h-[1.5px] -translate-y-1/2 bg-border"
        />

        {stops.map((stop, index) => {
          const ratio = index / count;
          const visualSize = Math.round(
            minVisualPx + ratio * (maxVisualPx - minVisualPx),
          );
          const isActive = value === stop;

          return (
            <button
              key={stop}
              type="button"
              onClick={() => onChange(stop)}
              title={`${stop}px`}
              aria-label={`${label} ${stop}px`}
              aria-pressed={isActive}
              className={cn(
                "relative z-10 grid size-7 place-items-center rounded-full transition-transform cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                isActive ? "scale-110" : "hover:scale-110",
              )}
            >
              <span
                className={cn(
                  "rounded-full transition-all",
                  isActive
                    ? "ring-2 ring-primary ring-offset-2 ring-offset-popover"
                    : "ring-1 ring-border/70",
                )}
                style={{
                  width: visualSize,
                  height: visualSize,
                  backgroundColor: accentColor ?? "currentColor",
                }}
              />
            </button>
          );
        })}
      </div>
    </div>
  );
}
