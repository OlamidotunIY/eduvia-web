/**
 * Finds the next clean unwritten region inside the visible viewport (or suggests a smooth
 * vertical pan offset below existing content) using Rust's
 * `board-placement::find_open_placement_in_viewport`.
 */
import type { BoardCanvasStroke, WhiteboardObject } from "@/shared/domain";
import type { ViewportPlacementResult, ViewportState } from "../../engine-shared/types";
import { requireRustBoardEngine } from "../runtime";

export function findOpenPlacementInViewport(
  existingStrokes: BoardCanvasStroke[],
  existingObjects: WhiteboardObject[],
  viewport: ViewportState,
  canvasSize: { width: number; height: number },
  estimatedHeight = 260,
): ViewportPlacementResult {
  void existingObjects; // Retained in signature for drop-in parity with legacy engine.
  return JSON.parse(
    requireRustBoardEngine().findPlacementInViewportJson(
      JSON.stringify(existingStrokes), // Serialize strokes occupying the board.
      JSON.stringify(viewport), // Serialize current pan/zoom viewport.
      canvasSize.width, // Pass canvas CSS width.
      canvasSize.height, // Pass canvas CSS height.
      estimatedHeight, // Pass estimated vertical height of incoming block.
    ), // Compute open anchor + optional suggestedPanY inside Rust WASM.
  ) as ViewportPlacementResult; // Return placement coordinates.
}
