/**
 * Computes the normalized direction vector and Euclidean length between two 2D points.
 *
 * This helper is the foundation for all diagram geometry annotations—right-angle corner
 * squares, acute angle arcs, and outward edge-label normals depend on unit-length vectors
 * so offsets are rendered consistently regardless of how long or steep an edge is.
 * If the two points virtually coincide (`len < 1e-4`), a safe horizontal fallback vector
 * with length `0` is returned to prevent division-by-zero (`NaN`) propagation on the canvas.
 */
import type { Point2D } from "../types";

export function unitVec(
  from: Point2D,
  to: Point2D,
): { x: number; y: number; len: number } {
  const dx = to.x - from.x; // Horizontal delta from the origin point to the target point.
  const dy = to.y - from.y; // Vertical delta from the origin point to the target point.
  const len = Math.hypot(dx, dy); // True Euclidean distance between both endpoints.
  if (len < 1e-4) return { x: 1, y: 0, len: 0 }; // Guard against zero-length edges causing NaN normals.
  return { x: dx / len, y: dy / len, len }; // Return normalized X/Y components alongside raw length.
}
