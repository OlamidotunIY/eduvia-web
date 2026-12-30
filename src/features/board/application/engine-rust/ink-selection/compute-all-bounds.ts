/**
 * Computes the union padded world-space bounding box covering all provided strokes via
 * Rust's `board-selection::compute_all_bounds`. Returns `null` for empty inputs.
 */
import type { BoardCanvasStroke } from "@/shared/domain";
import type { Bounds2D } from "../../engine-shared/types";
import { requireRustBoardEngine } from "../runtime";
import { fromRustBounds, type RustBounds2D } from "./bounds-converters";

export function computeAllBounds(strokes: BoardCanvasStroke[]): Bounds2D | null {
  const raw = JSON.parse(
    requireRustBoardEngine().computeAllBoundsJson(JSON.stringify(strokes)), // Compute union bounds inside Rust WASM.
  ) as RustBounds2D | null; // Parse snake_case Bounds2D or null.
  return fromRustBounds(raw); // Convert field names to Web camelCase Bounds2D.
}
