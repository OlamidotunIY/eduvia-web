/**
 * Checks whether a world-space pointer coordinate intersects a specific stroke within
 * `tolerance` world pixels using Rust's `board-selection::hit_test_stroke`.
 */
import type { BoardCanvasStroke } from "@/shared/domain";
import type { Point2D } from "../../engine-shared/types";
import { requireRustBoardEngine } from "../runtime";

export function hitTestStroke(
  worldPoint: Point2D,
  stroke: BoardCanvasStroke,
  tolerance = 10,
): boolean {
  return requireRustBoardEngine().hitTestStrokeJson(
    JSON.stringify({ x: worldPoint.x, y: worldPoint.y, pressure: 0.5 }), // Serialize hit-test point.
    JSON.stringify(stroke), // Serialize target stroke geometry.
    tolerance, // Pass hit radius in world pixels.
  ); // Return true when pointer hits stroke within tolerance.
}
