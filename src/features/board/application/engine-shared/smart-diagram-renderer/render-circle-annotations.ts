/**
 * Renders the center dot, dashed horizontal radius line, and formatted radius label (`r`)
 * inside a circular ellipse diagram stroke.
 *
 * Skips rendering when labels are turned off or when the radius is smaller than 18px so
 * tiny dots do not get buried under a radius annotation.
 */
import type { BoardDiagramMeta } from "@/shared/domain";
import { drawLabel } from "./draw-label";
import { formatLengthDisplay } from "./format-length-display";

export function renderCircleAnnotations(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  meta: BoardDiagramMeta,
  color: string,
  strokeWidth: number,
): void {
  if (meta.showLabels === false || r < 18) return; // Skip annotations when hidden or circle radius is too small.
  const vars = meta.variables ?? {}; // Read variable overrides map or default empty object.
  const defaultUnit = meta.defaultUnit ?? "cm"; // Resolve default unit suffix for plain numbers.

  ctx.save(); // Snapshot canvas state before modifying dash and fill settings.
  ctx.strokeStyle = color; // Match radius line color to the circle perimeter ink.
  ctx.fillStyle = color; // Match center dot color to the circle perimeter ink.
  ctx.lineWidth = Math.max(1.2, strokeWidth * 0.72); // Use a lighter stroke weight than the main circle.

  ctx.beginPath(); // Start path for the solid center point dot.
  ctx.arc(cx, cy, 2.5, 0, Math.PI * 2); // Trace a crisp 2.5px filled dot at the center.
  ctx.fill(); // Fill the center marker dot.

  ctx.setLineDash([4, 4]); // Enable dashed line pattern for the radius segment.
  ctx.beginPath(); // Start path for the horizontal radius line.
  ctx.moveTo(cx, cy); // Anchor line start at the circle center.
  ctx.lineTo(cx + r, cy); // Extend horizontally to the right circumference point.
  ctx.stroke(); // Draw the dashed radius indicator.

  ctx.setLineDash([]); // Clear dash style before rendering the label.
  drawLabel(ctx, formatLengthDisplay("r", vars, defaultUnit), cx + r * 0.5, cy - 12, color, 13); // Draw formatted radius label centered just above the line.
  ctx.restore(); // Restore previous canvas styling state.
}
