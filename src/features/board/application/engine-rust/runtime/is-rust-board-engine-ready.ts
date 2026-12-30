/**
 * Checks whether the Rust/WASM board engine singleton has finished initializing and is
 * safe to call synchronously from canvas and pointer event handlers.
 */
import { rustEngineState } from "./state";

export function isRustBoardEngineReady(): boolean {
  return rustEngineState.cached !== null; // True strictly after preloadBoardEngine() has resolved.
}
