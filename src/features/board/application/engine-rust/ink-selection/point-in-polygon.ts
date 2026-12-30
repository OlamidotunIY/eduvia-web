/**
 * Tests whether a world-space point lies strictly inside a closed polygon contour using
 * Rust's ray-casting `board-selection::point_in_polygon` implementation.
 */
import type { Point2D } from "../../engine-shared/types";
import { requireRustBoardEngine } from "../runtime";

export function pointInPolygon(pt: Point2D, polygon: Point2D[]): boolean {
  return requireRustBoardEngine().pointInPolygonJson(
    JSON.stringify({ x: pt.x, y: pt.y, pressure: 0.5 }), // Serialize query point with default pressure.
    JSON.stringify(polygon.map((p) => ({ x: p.x, y: p.y, pressure: 0.5 }))), // Serialize closed polygon vertices.
  ); // Return boolean containment test result from Rust.
}
