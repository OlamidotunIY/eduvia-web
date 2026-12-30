/**
 * Converts a CSS screen-space pointer coordinate into board world-space coordinates
 * using Rust's `board-core::screen_to_world` function.
 *
 * Ensures Web and Mobile share identical pan/zoom inversion precision across devices.
 */
import type { Point2D, ViewportState } from "../../engine-shared/types";
import { requireRustBoardEngine } from "../runtime";

export function screenToWorld(screenPoint: Point2D, viewport: ViewportState): Point2D {
  const raw = requireRustBoardEngine().screenToWorldJson(
    JSON.stringify({ x: screenPoint.x, y: screenPoint.y, pressure: 0.5 }), // Marshal screen point with default stylus pressure.
    JSON.stringify(viewport), // Marshal current pan/zoom viewport state.
  ); // Invoke Rust WASM coordinate conversion.
  const pt = JSON.parse(raw) as { x: number; y: number }; // Parse converted world point payload.
  return { x: pt.x, y: pt.y }; // Strip internal pressure field to match shared Point2D shape.
}
