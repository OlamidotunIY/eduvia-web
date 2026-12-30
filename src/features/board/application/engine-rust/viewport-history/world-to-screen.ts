/**
 * Converts a board world-space coordinate back into CSS screen-space coordinates using
 * Rust's `board-core::world_to_screen` function.
 *
 * Used to position DOM overlays such as text draft inputs and floating selection toolbars
 * accurately over the scaled canvas.
 */
import type { Point2D, ViewportState } from "../../engine-shared/types";
import { requireRustBoardEngine } from "../runtime";

export function worldToScreen(worldPoint: Point2D, viewport: ViewportState): Point2D {
  const raw = requireRustBoardEngine().worldToScreenJson(
    JSON.stringify({ x: worldPoint.x, y: worldPoint.y, pressure: 0.5 }), // Marshal world point with default pressure.
    JSON.stringify(viewport), // Marshal current pan/zoom viewport state.
  ); // Invoke Rust WASM screen projection.
  const pt = JSON.parse(raw) as { x: number; y: number }; // Parse returned screen coordinates.
  return { x: pt.x, y: pt.y }; // Return lean { x, y } object matching shared Point2D contract.
}
