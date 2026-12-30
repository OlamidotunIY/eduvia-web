/**
 * Splits or trims strokes swept by an eraser capsule segment `(segStart -> segEnd)`
 * of thickness `radius` using Rust's `board-selection::erase_strokes_partially`.
 *
 * Returns `{ changed, nextStrokes }` so callers skip history snapshots and network sync
 * whenever the eraser moves over empty background space.
 */
import type { BoardCanvasStroke } from "@/shared/domain";
import type { Point2D } from "../../engine-shared/types";
import { requireRustBoardEngine } from "../runtime";

export function eraseStrokesPartially(
  segStart: Point2D,
  segEnd: Point2D,
  radius: number,
  strokes: BoardCanvasStroke[],
): { changed: boolean; nextStrokes: BoardCanvasStroke[] } {
  return JSON.parse(
    requireRustBoardEngine().erasePartialJson(
      JSON.stringify({ x: segStart.x, y: segStart.y, pressure: 0.5 }), // Serialize capsule start endpoint.
      JSON.stringify({ x: segEnd.x, y: segEnd.y, pressure: 0.5 }), // Serialize capsule end endpoint.
      radius, // Pass eraser capsule radius.
      JSON.stringify(strokes), // Serialize current board strokes.
    ), // Run capsule-sweep partial split inside Rust WASM.
  ) as { changed: boolean; nextStrokes: BoardCanvasStroke[] }; // Return dirty flag alongside updated strokes.
}
