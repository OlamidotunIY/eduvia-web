/**
 * Finds the topmost (last-painted) stroke intersecting `worldPoint` within `tolerance`
 * world pixels by querying Rust's `board-selection::find_topmost_stroke_at`.
 */
import type { BoardCanvasStroke } from "@/shared/domain";
import type { Point2D } from "../../engine-shared/types";
import { requireRustBoardEngine } from "../runtime";

export function findTopmostStrokeAt(
  worldPoint: Point2D,
  strokes: BoardCanvasStroke[],
  tolerance = 10,
): BoardCanvasStroke | null {
  const id = requireRustBoardEngine().findTopmostStrokeAtJson(
    JSON.stringify({ x: worldPoint.x, y: worldPoint.y, pressure: 0.5 }), // Serialize pointer world coordinate.
    JSON.stringify(strokes), // Serialize ordered strokes list.
    tolerance, // Pass hit detection radius.
  ); // Receive winning stroke ID from Rust or undefined.
  if (!id) return null; // Return null when no stroke was hit.
  return strokes.find((s) => s.id === id) ?? null; // Resolve original Web stroke reference by ID.
}
