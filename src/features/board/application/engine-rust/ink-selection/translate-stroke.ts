/**
 * Returns a translated copy of a board stroke shifted by `(dx, dy)` world pixels using
 * Rust's `board-selection::translate_stroke`.
 */
import type { BoardCanvasStroke } from "@/shared/domain";
import { requireRustBoardEngine } from "../runtime";

export function translateStroke(
  stroke: BoardCanvasStroke,
  dx: number,
  dy: number,
): BoardCanvasStroke {
  return JSON.parse(
    requireRustBoardEngine().translateStrokeJson(JSON.stringify(stroke), dx, dy), // Shift stroke vertices inside Rust WASM.
  ) as BoardCanvasStroke; // Return translated stroke copy.
}
