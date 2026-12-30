/**
 * Lazily downloads, instantiates, and caches the `@olamidotun/eduvia-board-engine` WASM
 * module once per browser session.
 *
 * Concurrent callers share the same in-flight promise so the browser never compiles the
 * WASM binary twice. If loading fails (for example, temporary network failure), the
 * cached promise is cleared so subsequent calls can retry cleanly.
 */
import { initBoardEngine, type BoardEngineModule } from "@olamidotun/eduvia-board-engine";
import { rustEngineState } from "./state";

export function preloadBoardEngine(): Promise<BoardEngineModule> {
  if (rustEngineState.cached) return Promise.resolve(rustEngineState.cached); // Return already-initialized module immediately.
  if (!rustEngineState.loadingPromise) { // Start initialization only if no load is currently in progress.
    rustEngineState.loadingPromise = initBoardEngine()
      .then((mod) => { // Cache resolved WASM exports once instantiation finishes.
        rustEngineState.cached = mod; // Store singleton module for synchronous reads.
        return mod; // Resolve caller promise with initialized exports.
      })
      .catch((err) => { // Clear failed promise so future retries are not permanently stuck.
        rustEngineState.loadingPromise = null; // Allow a clean retry on next preload attempt.
        throw err; // Propagate failure to caller logging/error handling.
      });
  }
  return rustEngineState.loadingPromise; // Return the shared promise to all awaiting callers.
}
