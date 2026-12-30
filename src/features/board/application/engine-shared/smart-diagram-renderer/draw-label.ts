/**
 * Renders an upright, centered mathematical text label at an exact world-space coordinate.
 *
 * Used for angle values (e.g., `θ`, `35°`), triangle height/base labels (`h`, `b`), and
 * circle radius labels (`r`). The function isolates canvas styling state via `save()` and
 * `restore()` so transparency, font metrics, and text alignment never leak to subsequent
 * drawing commands on the shared 2D context.
 */
export function drawLabel(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  color: string,
  fontSize = 13,
  alpha = 1,
): void {
  ctx.save(); // Snapshot current canvas styles so label styling stays isolated.
  ctx.globalAlpha = alpha; // Apply requested opacity (e.g., dimmed role labels vs crisp values).
  ctx.font = `600 ${fontSize}px "Cambria Math", Cambria, "Times New Roman", serif`; // Select crisp academic serif math typography.
  ctx.textAlign = "center"; // Center text horizontally around the provided X coordinate.
  ctx.textBaseline = "middle"; // Center text vertically around the provided Y coordinate.
  ctx.fillStyle = color; // Paint the label using the contrast-resolved diagram ink color.
  ctx.fillText(text, x, y); // Rasterize the text string directly at (x, y).
  ctx.restore(); // Restore previous canvas transform, font, color, and alpha state.
}
