/**
 * Computes the padded world-space bounding box of a single stroke by delegating to
 * `computeAllBounds([stroke])` in Rust WASM (`board-selection::compute_all_bounds`).
 */
import type { BoardCanvasStroke } from "@/shared/domain";
import type { Bounds2D } from "../../engine-shared/types";
import { computeAllBounds } from "./compute-all-bounds";

export function computeStrokeBounds(stroke: BoardCanvasStroke): Bounds2D | null {
  return computeAllBounds([stroke]); // Reuse single WASM bounds path for consistency.
}
