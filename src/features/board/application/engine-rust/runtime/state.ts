/**
 * Holds the mutable module-level singleton slots for the initialized Rust/WASM board
 * engine and its in-flight initialization promise.
 *
 * Isolating these two slots into a tiny state module prevents circular imports between
 * `preloadBoardEngine`, `getRustBoardEngine`, `isRustBoardEngineReady`, and
 * `requireRustBoardEngine` while ensuring the WASM binary is fetched and instantiated
 * exactly once per browser session.
 */
import type { BoardEngineModule } from "@olamidotun/eduvia-board-engine";

export const rustEngineState: {
  cached: BoardEngineModule | null; // Resolved singleton WASM module once loaded, or null before init.
  loadingPromise: Promise<BoardEngineModule> | null; // Shared in-flight init promise to deduplicate concurrent loads.
} = {
  cached: null, // Start uninitialized until preloadBoardEngine() resolves.
  loadingPromise: null, // Start with no active download/instantiation task.
};
