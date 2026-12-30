/**
 * Recognizes geometric smart shapes (lines, triangles, right triangles, squares,
 * rectangles, diamonds, circles via Taubin fit, ellipses, pentagons, hexagons) from a
 * freehand polyline using Rust's `board-recognition::recognize_smart_shape`.
 */
import type { Point2D, RecognizedSmartShape } from "../../engine-shared/types";
import { requireRustBoardEngine } from "../runtime";

export function recognizeSmartShape(points: Point2D[]): RecognizedSmartShape | null {
  const raw = JSON.parse(
    requireRustBoardEngine().recognizeShapeJson(
      JSON.stringify(points.map((p) => ({ x: p.x, y: p.y, pressure: 0.5 }))), // Add default pressure field required by Rust Point2D.
    ), // Run shape recognizer inside Rust WASM.
  ) as RecognizedSmartShape | null; // Parse recognized shape or null when stroke is freehand text.
  return raw; // Return result verbatim to pointer controller.
}
