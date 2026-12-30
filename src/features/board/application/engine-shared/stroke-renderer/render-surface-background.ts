/**
 * Paints the board background fill and optional ruled-paper (`notebook`) or graph (`grid`)
 * lines aligned precisely to the active viewport pan and zoom transform.
 *
 * Grid/notebook spacing scales linearly with `viewport.zoom` around a 32-world-pixel base
 * step and uses modulo offsets so lines glide smoothly while panning without re-allocating
 * bitmaps. When zoomed out below `8px` per cell, ruling lines are skipped to avoid moiré.
 */
import type { BoardSurfaceStyle } from "@/shared/domain";
import type { ViewportState } from "../types";

export function renderSurfaceBackground(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  viewport: ViewportState,
  surfaceStyle: BoardSurfaceStyle,
  isDarkTheme: boolean,
): void {
  ctx.save(); // Isolate background fill and ruling stroke styles.
  const isBoardBlack = surfaceStyle === "blackboard"; // Check whether classic green-black chalkboard mode is active.
  const isBoardWhite = surfaceStyle === "whiteboard" || surfaceStyle === "notebook"; // Check whether forced-light paper mode is active.
  ctx.fillStyle = isBoardBlack
    ? "#0b1512"
    : isBoardWhite
      ? "#ffffff"
      : isDarkTheme
        ? "#090d16"
        : "#ffffff"; // Select exact base canvas background color matching board theme.
  ctx.fillRect(0, 0, width, height); // Fill the entire CSS-pixel viewport rectangle.

  if (
    surfaceStyle === "blank" ||
    surfaceStyle === "whiteboard" ||
    surfaceStyle === "blackboard"
  ) { // Exit early for plain unruled surfaces.
    ctx.restore(); // Restore canvas context before returning.
    return; // Skip grid/notebook line drawing.
  }

  const step = 32 * viewport.zoom; // Scale base 32-unit spacing into current screen pixels.
  if (step < 8) { // Guard against visually noisy sub-8px dense grids when zoomed far out.
    ctx.restore(); // Restore canvas context before returning.
    return; // Omit grid lines until user zooms back in.
  }

  const offsetX = ((viewport.panX % step) + step) % step; // Wrap horizontal pan into [0, step) for seamless tiling.
  const offsetY = ((viewport.panY % step) + step) % step; // Wrap vertical pan into [0, step) for seamless tiling.

  ctx.strokeStyle =
    isDarkTheme && !isBoardWhite
      ? "rgba(148, 163, 184, 0.14)"
      : "rgba(100, 116, 139, 0.18)"; // Choose subtle translucent ruling ink for light or dark mode.
  ctx.lineWidth = 1; // Keep ruling lines crisp at a single CSS pixel width.

  if (surfaceStyle === "notebook") { // Draw horizontal ruled notebook lines only.
    ctx.beginPath(); // Batch all horizontal lines into one efficient path.
    for (let y = offsetY; y < height; y += step) { // Walk vertically across the visible viewport height.
      ctx.moveTo(0, y); // Start horizontal line at left viewport edge.
      ctx.lineTo(width, y); // End horizontal line at right viewport edge.
    }
    ctx.stroke(); // Stroke all notebook lines in a single draw call.
  } else if (surfaceStyle === "grid") { // Draw both vertical and horizontal graph-paper lines.
    ctx.beginPath(); // Batch all grid lines into one efficient path.
    for (let x = offsetX; x < width; x += step) { // Walk horizontally across the visible viewport width.
      ctx.moveTo(x, 0); // Start vertical line at top viewport edge.
      ctx.lineTo(x, height); // End vertical line at bottom viewport edge.
    }
    for (let y = offsetY; y < height; y += step) { // Walk vertically across the visible viewport height.
      ctx.moveTo(0, y); // Start horizontal line at left viewport edge.
      ctx.lineTo(width, y); // End horizontal line at right viewport edge.
    }
    ctx.stroke(); // Stroke the complete grid overlay in one draw call.
  }

  ctx.restore(); // Restore original canvas context state.
}
