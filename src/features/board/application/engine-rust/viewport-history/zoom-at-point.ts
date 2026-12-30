/**
 * Computes a new viewport state zoomed smoothly around a screen-space anchor (cursor or
 * pinch midpoint) so the world point directly underneath remains stationary.
 */
import type { Point2D, ViewportState } from "../../engine-shared/types";
import { requireRustBoardEngine } from "../runtime";

export function zoomAtPoint(
  viewport: ViewportState,
  anchorScreen: Point2D,
  nextZoomRaw: number,
): ViewportState {
  const raw = requireRustBoardEngine().zoomAtPointJson(
    JSON.stringify(viewport), // Serialize current pan/zoom state.
    JSON.stringify({ x: anchorScreen.x, y: anchorScreen.y, pressure: 0.5 }), // Serialize screen-space zoom anchor.
    nextZoomRaw, // Pass requested target zoom (clamped inside Rust).
  ); // Run anchor-preserving zoom math in WASM.
  return JSON.parse(raw) as ViewportState; // Return updated viewport state.
}
