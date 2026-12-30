/**
 * Removes every whole stroke touched by an eraser path sweep within `radius` world
 * pixels via Rust's `board-selection::erase_whole_strokes`.
 */
import type { BoardCanvasStroke } from "@/shared/domain";
import type { Point2D } from "../../engine-shared/types";
import { requireRustBoardEngine } from "../runtime";

export function eraseWholeStrokes(
  strokes: BoardCanvasStroke[],
  path: Point2D[],
  radius: number,
): BoardCanvasStroke[] {
  return JSON.parse(
    requireRustBoardEngine().eraseWholeJson(
      JSON.stringify(strokes), // Serialize existing canvas strokes.
      JSON.stringify(path.map((p) => ({ x: p.x, y: p.y, pressure: 0.5 }))), // Serialize eraser drag polyline.
      radius, // Pass eraser radius in world pixels.
    ), // Filter out hit strokes inside Rust WASM.
  ) as BoardCanvasStroke[]; // Return surviving strokes array.
}
