/**
 * Returns the IDs of all strokes intersecting an axis-aligned marquee selection
 * rectangle using Rust's `board-selection::select_strokes_in_rect`.
 */
import type { BoardCanvasStroke } from "@/shared/domain";
import type { Bounds2D } from "../../engine-shared/types";
import { requireRustBoardEngine } from "../runtime";
import { toRustBounds } from "./bounds-converters";

export function selectStrokesInRect(
  rect: Bounds2D,
  strokes: BoardCanvasStroke[],
): string[] {
  return JSON.parse(
    requireRustBoardEngine().selectInRectJson(
      JSON.stringify(strokes), // Serialize candidate strokes.
      JSON.stringify(toRustBounds(rect)), // Convert marquee rectangle to Rust Bounds2D format.
    ), // Run marquee selection inside Rust WASM.
  ) as string[]; // Return matched stroke IDs.
}
