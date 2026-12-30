/**
 * Clamps a canvas zoom factor into the canonical `[0.25, 4.0]` range defined inside
 * Rust's `board-core` crate, replacing non-finite numbers (`NaN`, `Infinity`) with `1.0`.
 */
import { requireRustBoardEngine } from "../runtime";

export function clampZoom(zoom: number): number {
  return requireRustBoardEngine().clampBoardZoom(zoom); // Delegate zoom clamping directly to Rust WASM.
}
