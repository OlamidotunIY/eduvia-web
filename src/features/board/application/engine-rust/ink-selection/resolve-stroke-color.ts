/**
 * Resolves a stroke's contrast-safe display hex color using Rust's
 * `board-theme::resolve_stroke_color` rule so Web and Mobile invert dark slate and
 * chalk white identically across whiteboard, blackboard, grid, and notebook surfaces.
 */
import type { BoardCanvasStroke, BoardSurfaceStyle } from "@/shared/domain";
import { requireRustBoardEngine, toWasmSurface } from "../runtime";

export function resolveStrokeColor(
  stroke: BoardCanvasStroke,
  isDarkTheme: boolean,
  surfaceStyle?: BoardSurfaceStyle,
): string {
  return requireRustBoardEngine().resolveColor(
    stroke.color, // Explicit hex color stored on the stroke, if any.
    stroke.colorIndex, // Palette index fallback when stroke.color is unset.
    toWasmSurface(surfaceStyle), // Normalize surface identifier before crossing into WASM.
    isDarkTheme, // Host app dark-mode flag (used by adaptive grid surface).
  ); // Return contrast-guaranteed hex color string.
}
