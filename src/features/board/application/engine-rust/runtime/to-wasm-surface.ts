/**
 * Normalizes Eduvia Web's `BoardSurfaceStyle` union into the exact subset accepted by
 * `@olamidotun/eduvia-board-engine`.
 *
 * Legacy `"blank"` or undefined surface values map safely to `"whiteboard"` so WASM
 * contrast and semantic-ink lookups never receive an unrecognized surface identifier.
 */
import type { BoardSurfaceStyle as EngineSurfaceStyle } from "@olamidotun/eduvia-board-engine";
import type { BoardSurfaceStyle } from "@/shared/domain";

export function toWasmSurface(surface?: BoardSurfaceStyle): EngineSurfaceStyle {
  if (surface === "blackboard" || surface === "grid" || surface === "notebook") { // Preserve explicit dark, grid, or notebook styles.
    return surface; // Pass supported style directly to the Rust engine.
  }
  return "whiteboard"; // Collapse blank/undefined styles to standard whiteboard.
}
