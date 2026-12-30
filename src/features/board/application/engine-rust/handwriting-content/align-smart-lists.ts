/**
 * Detects numbered/bulleted handwritten list lines and aligns markers and body columns
 * neatly using Rust's `board-handwriting::align_smart_lists`.
 */
import type { BoardCanvasStroke, BoardSurfaceStyle } from "@/shared/domain";
import { requireRustBoardEngine, toWasmSurface } from "../runtime";

export function alignSmartLists(
  strokes: BoardCanvasStroke[],
  surfaceStyle?: BoardSurfaceStyle,
): BoardCanvasStroke[] {
  return JSON.parse(
    requireRustBoardEngine().alignListsJson(
      JSON.stringify(strokes), // Serialize board strokes containing potential list items.
      surfaceStyle ? toWasmSurface(surfaceStyle) : null, // Provide surface so ruled notebook baselines apply.
    ), // Align detected list markers and bodies in Rust WASM.
  ) as BoardCanvasStroke[]; // Return neatly aligned strokes.
}
