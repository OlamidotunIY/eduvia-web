/**
 * Returns the IDs of all strokes enclosed or intersected by a freehand lasso polygon
 * using Rust's `board-selection::select_strokes_in_lasso`.
 */
import type { BoardCanvasStroke } from "@/shared/domain";
import type { Point2D } from "../../engine-shared/types";
import { requireRustBoardEngine } from "../runtime";

export function selectStrokesInLasso(
  strokes: BoardCanvasStroke[],
  lasso: Point2D[],
): string[] {
  return JSON.parse(
    requireRustBoardEngine().selectInLassoJson(
      JSON.stringify(strokes), // Serialize candidate board strokes.
      JSON.stringify(lasso.map((p) => ({ x: p.x, y: p.y, pressure: 0.5 }))), // Serialize freehand lasso polygon.
    ), // Execute lasso selection in Rust WASM.
  ) as string[]; // Return matched stroke IDs array.
}
