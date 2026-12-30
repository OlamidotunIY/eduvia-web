/**
 * Orchestrates rendering a complete single frame of the interactive whiteboard canvas.
 *
 * Applies device-pixel-ratio (`dpr`) scaling, paints the viewport-aligned surface
 * background, transforms into world coordinates for pan/zoom, draws all committed strokes
 * plus the in-progress active stroke via `renderStroke`, and overlays either the live or
 * committed freehand lasso selection polygon. Injecting `colorResolver` allows the Rust
 * engine and legacy TS engine to share this frame pipeline verbatim.
 */
import type { BoardCanvasStroke, BoardSurfaceStyle } from "@/shared/domain";
import type { Point2D, ViewportState } from "../types";
import { renderStroke } from "./render-stroke";
import { renderSurfaceBackground } from "./render-surface-background";
import {
  resolveStrokeColor,
  type StrokeColorResolver,
} from "./resolve-stroke-color";

export function renderBoardFrame(
  ctx: CanvasRenderingContext2D,
  cssWidth: number,
  cssHeight: number,
  dpr: number,
  viewport: ViewportState,
  surfaceStyle: BoardSurfaceStyle,
  strokes: BoardCanvasStroke[],
  activeStroke: BoardCanvasStroke | null,
  selectedIds: ReadonlySet<string>,
  activeLassoPoints: Point2D[] | null,
  isDarkTheme: boolean,
  committedLassoPoints: Point2D[] | null = null,
  colorResolver: StrokeColorResolver = resolveStrokeColor,
): void {
  ctx.save(); // Snapshot context state before modifying root transform.
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); // Scale canvas drawing units cleanly for HiDPI displays.

  renderSurfaceBackground(ctx, cssWidth, cssHeight, viewport, surfaceStyle, isDarkTheme); // Paint board surface color and ruled/grid pattern.

  ctx.translate(viewport.panX, viewport.panY); // Shift origin into world space by current pan offset.
  ctx.scale(viewport.zoom, viewport.zoom); // Apply uniform world-to-screen zoom factor.

  const hasCommittedLasso = Boolean(committedLassoPoints && committedLassoPoints.length >= 3); // Detect closed freehand selection lasso.

  for (const stroke of strokes) { // Render every persisted/synced stroke in paint order.
    renderStroke(
      ctx,
      stroke,
      isDarkTheme,
      hasCommittedLasso ? false : selectedIds.has(stroke.id), // Suppress per-stroke boxes when unified lasso outline is shown.
      surfaceStyle,
      colorResolver,
    );
  }

  if (activeStroke) { // Draw the in-progress stroke being actively drawn on top.
    renderStroke(ctx, activeStroke, isDarkTheme, false, surfaceStyle, colorResolver); // Render live ink preview.
  }

  const lassoToDraw =
    activeLassoPoints && activeLassoPoints.length > 1
      ? activeLassoPoints
      : hasCommittedLasso
        ? committedLassoPoints
        : null; // Prefer live dragging lasso; otherwise draw committed closed lasso.

  if (lassoToDraw && lassoToDraw.length > 1) { // Overlay translucent blue selection polygon when present.
    ctx.save(); // Isolate lasso styling from rest of frame.
    ctx.beginPath(); // Start lasso polygon path.
    ctx.moveTo(lassoToDraw[0].x, lassoToDraw[0].y); // Begin at first lasso sample.
    for (let i = 1; i < lassoToDraw.length; i++) { // Trace all subsequent lasso vertices.
      ctx.lineTo(lassoToDraw[i].x, lassoToDraw[i].y); // Connect lasso edge.
    }
    ctx.closePath(); // Close loop back to starting point.
    ctx.fillStyle = hasCommittedLasso && !activeLassoPoints ? "rgba(59, 130, 246, 0.09)" : "rgba(59, 130, 246, 0.12)"; // Fill slightly softer once committed.
    ctx.fill(); // Paint translucent blue interior.
    ctx.strokeStyle = "#3b82f6"; // Primary blue dashed lasso border.
    ctx.lineWidth = (hasCommittedLasso && !activeLassoPoints ? 1.75 : 1.5) / viewport.zoom; // Keep border constant in screen pixels across zoom levels.
    ctx.setLineDash([6 / viewport.zoom, 4 / viewport.zoom]); // Keep dash lengths constant in screen pixels across zoom levels.
    ctx.lineCap = "round"; // Round dash ends.
    ctx.lineJoin = "round"; // Round polygon corners.
    ctx.stroke(); // Stroke dashed lasso outline.
    ctx.restore(); // Restore context after lasso overlay.
  }

  ctx.restore(); // Restore root canvas transform and state.
}
