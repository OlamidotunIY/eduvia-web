/**
 * Scales a board stroke non-uniformly around a fixed world-space anchor point using
 * Rust's `board-selection::scale_stroke`.
 */
import type { BoardCanvasStroke } from "@/shared/domain";
import type { Point2D } from "../../engine-shared/types";
import { requireRustBoardEngine } from "../runtime";

export function scaleStroke(
  stroke: BoardCanvasStroke,
  anchor: Point2D,
  scaleX: number,
  scaleY: number,
): BoardCanvasStroke {
  return JSON.parse(
    requireRustBoardEngine().scaleStrokeJson(
      JSON.stringify(stroke), // Serialize stroke to resize.
      JSON.stringify({ x: anchor.x, y: anchor.y, pressure: 0.5 }), // Serialize stationary resize anchor.
      scaleX, // Horizontal scale multiplier.
      scaleY, // Vertical scale multiplier.
    ), // Execute affine scale in Rust WASM.
  ) as BoardCanvasStroke; // Return resized stroke copy.
}
