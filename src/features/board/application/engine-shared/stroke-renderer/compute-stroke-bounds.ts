/**
 * Computes the padded axis-aligned world-space bounding box enclosing a single stroke.
 *
 * Scans every point in `stroke.points` and expands the resulting rectangle outward by at
 * least `max(4, stroke.strokeWidth)` pixels so selection frames, hit-tests, and viewport
 * fitting fully cover wide pens and highlighters without clipping their edges. Returns
 * `null` when the stroke has no points.
 */
import type { BoardCanvasStroke } from "@/shared/domain";
import type { Bounds2D } from "../types";

export function computeStrokeBounds(stroke: BoardCanvasStroke): Bounds2D | null {
  if (!stroke.points.length) return null; // Return null immediately for empty strokes without geometry.
  let minX = Infinity; // Initialize minimum X high so the first point replaces it.
  let minY = Infinity; // Initialize minimum Y high so the first point replaces it.
  let maxX = -Infinity; // Initialize maximum X low so the first point replaces it.
  let maxY = -Infinity; // Initialize maximum Y low so the first point replaces it.

  for (const pt of stroke.points) { // Inspect every point belonging to the stroke.
    if (pt.x < minX) minX = pt.x; // Track the leftmost X coordinate seen so far.
    if (pt.y < minY) minY = pt.y; // Track the topmost Y coordinate seen so far.
    if (pt.x > maxX) maxX = pt.x; // Track the rightmost X coordinate seen so far.
    if (pt.y > maxY) maxY = pt.y; // Track the bottommost Y coordinate seen so far.
  }

  const pad = Math.max(4, stroke.strokeWidth); // Add safety padding matching stroke thickness (min 4px).
  return {
    minX: minX - pad, // Expand left edge outward by padding.
    minY: minY - pad, // Expand top edge outward by padding.
    maxX: maxX + pad, // Expand right edge outward by padding.
    maxY: maxY + pad, // Expand bottom edge outward by padding.
  };
}
