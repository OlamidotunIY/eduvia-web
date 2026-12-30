/**
 * Recognizes single- or multi-stroke mathematical, Greek, and set symbols using Rust's
 * scale- and stroke-order-invariant `$P/$Q` point-cloud recognizer.
 */
import type { Point2D, RecognizedSymbolCandidate } from "../../engine-shared/types";
import { requireRustBoardEngine } from "../runtime";

export function recognizeHandwrittenSymbol(
  strokesPoints: Point2D[][],
  topK = 5,
): RecognizedSymbolCandidate[] {
  const normalized = strokesPoints.map((s) => s.map((p) => ({ x: p.x, y: p.y, pressure: 0.5 }))); // Normalize nested strokes to Rust Point2D shape.
  return JSON.parse(
    requireRustBoardEngine().recognizeSymbolJson(JSON.stringify(normalized), topK), // Rank top K symbol candidates in Rust WASM.
  ) as RecognizedSymbolCandidate[]; // Return ranked candidates array.
}
