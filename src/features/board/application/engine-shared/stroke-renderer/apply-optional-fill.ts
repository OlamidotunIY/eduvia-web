/**
 * Applies a soft translucent interior fill (`globalAlpha = 0.16`) to the currently active
 * Canvas2D shape path when the stroke's `fill` flag is enabled.
 *
 * Uses `save()` and `restore()` so the reduced opacity never dims the crisp perimeter
 * outline stroked immediately afterward.
 */
export function applyOptionalFill(
  ctx: CanvasRenderingContext2D,
  fill?: boolean,
): void {
  if (!fill) return; // Do nothing when the shape is outline-only.
  ctx.save(); // Snapshot current opacity and style state.
  ctx.globalAlpha = 0.16; // Lower alpha for a subtle pastel highlight interior.
  ctx.fill(); // Fill the currently constructed Canvas2D path.
  ctx.restore(); // Restore full opacity before stroking the perimeter.
}
