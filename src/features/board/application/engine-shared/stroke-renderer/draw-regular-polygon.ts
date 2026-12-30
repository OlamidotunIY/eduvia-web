/**
 * Builds a closed regular polygon Canvas2D path inscribed inside an ellipse centered at
 * `(cx, cy)` with radii `(rx, ry)`.
 *
 * Used to trace pentagons (5 sides), hexagons (6 sides), and any future uniform polygon
 * primitive. The caller controls whether to fill, stroke, or both after calling this path
 * builder.
 */
export function drawRegularPolygon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  sides: number,
  startAngle = -Math.PI / 2,
): void {
  ctx.beginPath(); // Reset the current path before plotting vertices.
  for (let i = 0; i < sides; i++) { // Step around all vertices evenly by angle.
    const a = startAngle + (i * Math.PI * 2) / sides; // Compute polar angle for vertex i.
    const x = cx + Math.cos(a) * rx; // Project horizontal coordinate onto ellipse radius rx.
    const y = cy + Math.sin(a) * ry; // Project vertical coordinate onto ellipse radius ry.
    if (i === 0) ctx.moveTo(x, y); // Start the polygon contour at vertex 0.
    else ctx.lineTo(x, y); // Connect subsequent vertices with straight edges.
  }
  ctx.closePath(); // Close the final edge back to vertex 0.
}
