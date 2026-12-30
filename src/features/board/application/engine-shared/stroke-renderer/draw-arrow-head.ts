/**
 * Draws an open two-wing chevron arrowhead anchored at endpoint `to`, oriented along the
 * segment direction `from -> to`.
 *
 * Used by `arrow`, `doubleArrow`, and Cartesian `axes` strokes. Wing length scales with
 * `strokeWidth` (minimum 10px) at ±30° (`Math.PI / 6`) from the shaft so arrowheads stay
 * crisp and proportionate for both fine pens and bold markers.
 */
import type { Point2D } from "../types";

export function drawArrowHead(
  ctx: CanvasRenderingContext2D,
  from: Point2D,
  to: Point2D,
  strokeWidth: number,
): void {
  const angle = Math.atan2(to.y - from.y, to.x - from.x); // Measure shaft angle pointing into the tip.
  const headLen = Math.max(10, strokeWidth * 3.8); // Scale wing length proportionally to stroke thickness.
  ctx.beginPath(); // Begin a fresh path for both chevron wings.
  ctx.moveTo(to.x, to.y); // Anchor first wing at the arrow tip.
  ctx.lineTo(
    to.x - headLen * Math.cos(angle - Math.PI / 6),
    to.y - headLen * Math.sin(angle - Math.PI / 6),
  ); // Trace left wing back 30° from the shaft.
  ctx.moveTo(to.x, to.y); // Return to the arrow tip for the second wing.
  ctx.lineTo(
    to.x - headLen * Math.cos(angle + Math.PI / 6),
    to.y - headLen * Math.sin(angle + Math.PI / 6),
  ); // Trace right wing back +30° from the shaft.
  ctx.stroke(); // Render both chevron wings using active stroke style.
}
