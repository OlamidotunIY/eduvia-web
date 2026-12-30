/**
 * Builds a closed multi-pointed star Canvas2D path inscribed inside `(cx, cy, rx, ry)`.
 *
 * Alternates outer tips (`scale = 1.0`) and inner valley vertices (`scale = 0.44`) around
 * `2 * points` evenly spaced angles starting directly upward (`-90°`), leaving the caller
 * to apply optional fill and outline stroke.
 */
export function drawStarPolygon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  points = 5,
): void {
  ctx.beginPath(); // Start a clean path for the star contour.
  for (let i = 0; i < points * 2; i++) { // Visit alternating outer tips and inner valleys.
    const a = -Math.PI / 2 + (i * Math.PI) / points; // Calculate angle step around the full circle.
    const scale = i % 2 === 0 ? 1 : 0.44; // Use full radius on even indices and 44% on inner valleys.
    const x = cx + Math.cos(a) * rx * scale; // Compute scaled X coordinate for this star vertex.
    const y = cy + Math.sin(a) * ry * scale; // Compute scaled Y coordinate for this star vertex.
    if (i === 0) ctx.moveTo(x, y); // Begin contour at the top star tip.
    else ctx.lineTo(x, y); // Draw segment to the next alternating vertex.
  }
  ctx.closePath(); // Close the final edge back to the top tip.
}
