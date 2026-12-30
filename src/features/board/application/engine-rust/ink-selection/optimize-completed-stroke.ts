/**
 * Runs Rust's post-stroke optimization pipeline (`board-ink::optimize_completed_stroke`):
 * deduplicates micro-steps, trims pen-lift hooks, applies RDP simplification, and performs
 * corner-preserving Laplacian polish on completed freehand strokes.
 */
import type { BoardCanvasStroke } from "@/shared/domain";
import { requireRustBoardEngine } from "../runtime";

export function optimizeCompletedStroke(stroke: BoardCanvasStroke): BoardCanvasStroke {
  return JSON.parse(
    requireRustBoardEngine().optimizeStrokeJson(JSON.stringify(stroke)), // Polish finished stroke inside Rust WASM.
  ) as BoardCanvasStroke; // Return cleaned stroke ready for storage and rendering.
}
