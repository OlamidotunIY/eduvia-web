/**
 * Synthesizes deterministic vector freehand handwriting strokes from prose/math lines
 * using Rust's embedded `teacher-print-v1` glyph pack (`106` glyphs / `174` strokes).
 */
import type { BoardCanvasStroke } from "@/shared/domain";
import { DEFAULT_HANDWRITING_STYLE, type HandwritingStyle } from "../../engine-shared/types";
import { requireRustBoardEngine } from "../runtime";
import { hashSeed } from "./hash-seed";

export function writeTextToBoardStrokes(
  lines: string[],
  options: {
    originX: number;
    originY: number;
    fontSize: number;
    maxWidth: number;
    color: string;
    questionId?: string;
    workspaceKey?: string;
    style?: HandwritingStyle;
  },
): { strokes: BoardCanvasStroke[]; endY: number } {
  const style: HandwritingStyle = {
    ...DEFAULT_HANDWRITING_STYLE, // Start from canonical Teacher Print metrics.
    ...(options.style ?? {}), // Overlay caller-specified slant/width/jitter preferences.
    msPerStroke: options.style?.msPerStroke ?? 55, // Guarantee stroke reveal timing exists for animated writing.
  };
  const seed = hashSeed(`${options.questionId ?? "txt"}:${options.originY}`); // Derive deterministic PRNG seed for repeatable jitter.
  return JSON.parse(
    requireRustBoardEngine().writeHandwritingStyledJson(
      JSON.stringify(lines), // Serialize source text/math lines.
      options.originX, // Left margin X coordinate in world pixels.
      options.originY, // Starting baseline Y coordinate in world pixels.
      options.fontSize, // Target cap height / font size.
      options.maxWidth, // Wrapping column width before moving to next line.
      options.color, // Contrast-resolved hex ink color.
      options.questionId ?? null, // Optional question tag for lasso linking.
      options.workspaceKey ?? null, // Optional workspace isolation key.
      seed, // Deterministic 64-bit BigInt seed.
      JSON.stringify(style), // Serialized HandwritingStyle profile.
    ), // Synthesize real vector Freehand strokes inside Rust WASM.
  ) as { strokes: BoardCanvasStroke[]; endY: number }; // Return generated strokes and ending cursor Y.
}
