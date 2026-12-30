/**
 * Applies Rust's rigid baseline-alignment beautifier (`board-handwriting::beautify_handwriting_strokes`)
 * onto user-drawn freehand strokes without shearing or distorting letter identities.
 */
import type { BoardCanvasStroke, BoardSurfaceStyle } from "@/shared/domain";
import { requireRustBoardEngine, toWasmSurface } from "../runtime";

export function beautifyHandwritingStrokes(
  strokes: BoardCanvasStroke[],
  targetIds?: ReadonlySet<string>,
  surfaceStyle?: BoardSurfaceStyle,
  blendStrength = 0.65,
): BoardCanvasStroke[] {
  return JSON.parse(
    requireRustBoardEngine().beautifyHandwritingJson(
      JSON.stringify(strokes), // Serialize board strokes to beautify.
      targetIds ? JSON.stringify(Array.from(targetIds)) : null, // Restrict alignment to optional selected IDs.
      surfaceStyle ? toWasmSurface(surfaceStyle) : null, // Pass surface so notebook rule snapping works.
      blendStrength, // Control interpolation strength toward ideal horizontal baseline.
    ), // Run rigid line alignment inside Rust WASM.
  ) as BoardCanvasStroke[]; // Return aligned strokes array.
}
