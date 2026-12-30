/**
 * Returns the initialized Rust/WASM board engine module or throws a descriptive error
 * when called before `preloadBoardEngine()` has completed.
 *
 * Used inside `engine-rust/` wrappers so every wrapper stays strictly pure without
 * embedding hidden TypeScript fallback implementations.
 */
import type { BoardEngineModule } from "@olamidotun/eduvia-board-engine";
import { rustEngineState } from "./state";

export function requireRustBoardEngine(): BoardEngineModule {
  if (!rustEngineState.cached) { // Fail loudly if caller bypassed preload gating.
    throw new Error("Eduvia Rust board engine is not initialized yet. Call preloadBoardEngine() first."); // Explain exact initialization contract.
  }
  return rustEngineState.cached; // Return non-null initialized WASM exports.
}
