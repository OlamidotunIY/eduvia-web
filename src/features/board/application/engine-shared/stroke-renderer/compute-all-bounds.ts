/**
 * Computes the union axis-aligned bounding box covering an entire array of board strokes.
 *
 * Delegates individual stroke bounds to `computeStrokeBounds`, skips empty strokes, and
 * merges all valid rectangles into a single enclosing box. Used for multi-selection
 * frames, fit-to-content viewport framing, and thumbnail previews. Returns `null` when
 * no non-empty strokes exist.
 */
import type { BoardCanvasStroke } from "@/shared/domain";
import type { Bounds2D } from "../types";
import { computeStrokeBounds } from "./compute-stroke-bounds";

export function computeAllBounds(strokes: BoardCanvasStroke[]): Bounds2D | null {
  let minX = Infinity; // Start union left edge at positive infinity.
  let minY = Infinity; // Start union top edge at positive infinity.
  let maxX = -Infinity; // Start union right edge at negative infinity.
  let maxY = -Infinity; // Start union bottom edge at negative infinity.

  for (const stroke of strokes) { // Visit every stroke in the provided list.
    const b = computeStrokeBounds(stroke); // Compute this stroke's padded bounding box.
    if (!b) continue; // Ignore strokes that contain zero points.
    if (b.minX < minX) minX = b.minX; // Expand union left edge if this stroke reaches further left.
    if (b.minY < minY) minY = b.minY; // Expand union top edge if this stroke reaches higher up.
    if (b.maxX > maxX) maxX = b.maxX; // Expand union right edge if this stroke reaches further right.
    if (b.maxY > maxY) maxY = b.maxY; // Expand union bottom edge if this stroke reaches further down.
  }

  if (!Number.isFinite(minX)) return null; // Return null if no valid bounds were accumulated.
  return { minX, minY, maxX, maxY }; // Return the merged bounding box.
}
