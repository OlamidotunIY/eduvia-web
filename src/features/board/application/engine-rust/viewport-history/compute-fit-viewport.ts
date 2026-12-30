/**
 * Calculates a centered viewport state that frames `contentBounds` inside a container
 * of `(width, height)` with uniform padding, delegating to Rust's `compute_fit_viewport`.
 */
import type { Bounds2D, ViewportState } from "../../engine-shared/types";
import { requireRustBoardEngine } from "../runtime";

export function computeFitViewport(
  contentBounds: Bounds2D,
  containerSize: { width: number; height: number },
  padding = 48,
): ViewportState {
  const raw = requireRustBoardEngine().computeFitViewportJson(
    JSON.stringify({ min_x: contentBounds.minX, min_y: contentBounds.minY, max_x: contentBounds.maxX, max_y: contentBounds.maxY }), // Map TS camelCase bounds to Rust snake_case Bounds2D.
    containerSize.width, // Pass viewport container width in CSS pixels.
    containerSize.height, // Pass viewport container height in CSS pixels.
    padding, // Pass minimum margin around fitted content.
  ); // Compute fit transform inside Rust WASM.
  return JSON.parse(raw) as ViewportState; // Parse and return fitted viewport state.
}
