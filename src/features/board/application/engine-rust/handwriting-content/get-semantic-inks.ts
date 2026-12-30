/**
 * Queries Rust's `board-theme::semantic_inks_for` for contrast-safe semantic colors
 * (question, diagram, solution, answer) tuned to the active board surface style.
 */
import type { BoardSurfaceStyle } from "@/shared/domain";
import type { BoardSemanticInks } from "../../engine-shared/types";
import { requireRustBoardEngine, toWasmSurface } from "../runtime";

export function getSemanticInks(
  surfaceStyle: BoardSurfaceStyle,
  isDarkTheme = false,
): BoardSemanticInks {
  return JSON.parse(
    requireRustBoardEngine().semanticInksJson(toWasmSurface(surfaceStyle), isDarkTheme), // Fetch contrast-safe palette from Rust WASM.
  ) as BoardSemanticInks; // Return strongly typed semantic ink colors object.
}
