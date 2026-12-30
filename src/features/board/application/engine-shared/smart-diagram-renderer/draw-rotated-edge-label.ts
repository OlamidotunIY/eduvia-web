/**
 * Draws a text label rotated cleanly parallel to a polygon or triangle edge while keeping
 * it upright and pushed outward away from the shape's interior.
 *
 * Parametric position `t` (0..1) lets callers place primary side values in the middle
 * (`t = 0.5`) and secondary trig role labels (`Adjacent`, `Opposite`, `Hypotenuse`) near
 * specific corners without colliding. Edges shorter than 28 world pixels are skipped so
 * tiny shapes do not become cluttered with overlapping text.
 */
import type { Point2D } from "../types";
import { unitVec } from "./unit-vec";

export function drawRotatedEdgeLabel(
  ctx: CanvasRenderingContext2D,
  text: string,
  p: Point2D,
  q: Point2D,
  centroid: Point2D,
  offsetOutward: number,
  color: string,
  fontSize = 13,
  alpha = 1,
  italic = false,
  t = 0.5,
): void {
  const u = unitVec(p, q); // Compute unit direction and length along edge p -> q.
  if (u.len < 28) return; // Skip labels on edges too short to hold readable text.

  const mx = p.x + (q.x - p.x) * t; // Interpolate anchor X coordinate along the edge at ratio t.
  const my = p.y + (q.y - p.y) * t; // Interpolate anchor Y coordinate along the edge at ratio t.

  let nx = -u.y; // Compute candidate perpendicular normal X component.
  let ny = u.x; // Compute candidate perpendicular normal Y component.
  if (nx * (mx - centroid.x) + ny * (my - centroid.y) < 0) { // Check whether normal points inward toward centroid.
    nx = -nx; // Flip normal X so offset points outside the shape.
    ny = -ny; // Flip normal Y so offset points outside the shape.
  }

  let angle = Math.atan2(q.y - p.y, q.x - p.x); // Measure the edge slope angle in radians.
  if (angle > Math.PI / 2) angle -= Math.PI; // Flip upside-down right-facing angles so text stays upright.
  if (angle < -Math.PI / 2) angle += Math.PI; // Flip upside-down left-facing angles so text stays upright.

  ctx.save(); // Snapshot context state before translating and rotating.
  ctx.globalAlpha = alpha; // Apply requested opacity for primary vs secondary labels.
  ctx.translate(mx + nx * offsetOutward, my + ny * offsetOutward); // Move origin outside the edge by offsetOutward.
  ctx.rotate(angle); // Align the coordinate axis parallel to the edge slope.
  ctx.font = `${italic ? "italic 500" : "600"} ${fontSize}px "Cambria Math", Cambria, "Times New Roman", serif`; // Choose italic medium for role names or semibold upright for values.
  ctx.textAlign = "center"; // Center label text along the edge anchor.
  ctx.textBaseline = "middle"; // Center label text vertically on its outward offset line.
  ctx.fillStyle = color; // Apply the diagram ink color.
  ctx.fillText(text, 0, 0); // Draw text at the translated and rotated local origin.
  ctx.restore(); // Restore context transform and text styles.
}
