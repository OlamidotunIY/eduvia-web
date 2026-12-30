/**
 * Renders the dashed altitude line, perpendicular right-angle base square, and formatted
 * height (`h`) and base (`b`) labels on a `triangleHeight` diagram stroke.
 *
 * Used for area-of-a-triangle problems (`A = 1/2 × b × h`). Annotations are skipped when
 * labels are disabled or when the bounding box is too compact to remain readable.
 */
import type { BoardDiagramMeta } from "@/shared/domain";
import { drawLabel } from "./draw-label";
import { formatLengthDisplay } from "./format-length-display";

export function renderTriangleHeightAnnotations(
  ctx: CanvasRenderingContext2D,
  minX: number,
  minY: number,
  maxX: number,
  maxY: number,
  meta: BoardDiagramMeta | undefined,
  color: string,
  strokeWidth: number,
): void {
  if (meta?.showLabels === false) return; // Respect explicit metadata toggle hiding diagram labels.
  const w = maxX - minX; // Measure bounding box width of the triangle.
  const h = maxY - minY; // Measure bounding box height of the triangle.
  if (w < 30 || h < 24) return; // Avoid cluttering tiny triangles with overlapping overlays.

  const cx = (minX + maxX) / 2; // Horizontal midpoint where the apex and altitude drop line sit.
  const vars = meta?.variables ?? {}; // Read variable overrides or default to empty object.
  const defaultUnit = meta?.defaultUnit ?? "cm"; // Resolve default measurement unit.

  ctx.save(); // Isolate dashed-line and stroke styling from outer drawing code.
  ctx.strokeStyle = color; // Match annotation ink to the triangle color.
  ctx.lineWidth = Math.max(1.2, strokeWidth * 0.72); // Use a lighter visual weight than outer edges.

  ctx.setLineDash([5, 4]); // Switch to a textbook dashed stroke for the internal altitude line.
  ctx.beginPath(); // Start path for the vertical altitude segment.
  ctx.moveTo(cx, minY); // Anchor top end at the triangle apex.
  ctx.lineTo(cx, maxY); // Drop vertically down to meet the base.
  ctx.stroke(); // Stroke the dashed altitude line.

  ctx.setLineDash([]); // Reset to solid ink for the right-angle foot marker.
  const sq = Math.max(8, Math.min(14, Math.min(w, h) * 0.14)); // Scale square size proportionally to triangle size.
  ctx.beginPath(); // Start path for the altitude right-angle marker.
  ctx.moveTo(cx, maxY - sq); // Start vertically up along the altitude line.
  ctx.lineTo(cx + sq, maxY - sq); // Draw horizontally to the interior corner.
  ctx.lineTo(cx + sq, maxY); // Drop back down onto the base edge.
  ctx.stroke(); // Stroke the solid perpendicular indicator.

  drawLabel(ctx, formatLengthDisplay("h", vars, defaultUnit), cx + 20, (minY + maxY) / 2, color, 13); // Render height label beside the altitude line.
  drawLabel(ctx, formatLengthDisplay("b", vars, defaultUnit), cx, maxY + 15, color, 13); // Render base label centered below the bottom edge.
  ctx.restore(); // Restore prior canvas styles.
}
