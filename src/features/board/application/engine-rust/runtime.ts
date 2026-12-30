/**
 * Purpose:
 *   Singleton WASM runtime loader for the pure Rust/WASM board engine
 *   (`application/engine-rust/`).
 *
 * Responsibilities:
 *   - Lazily initialize `@olamidotun/eduvia-board-engine` once per browser session.
 *   - Expose synchronous access (`getRustBoardEngine()`) once ready.
 *
 * Non-responsibilities:
 *   - Contains zero fallback TS algorithms (fallback routing lives in `engine-switch.ts`).
 *
 * Collaborators:
 *   - `@olamidotun/eduvia-board-engine` (`0.1.1+`)
 *   - `application/engine-switch.ts`
 */
import {
  initBoardEngine,
  type BoardEngineModule,
  type BoardSurfaceStyle as EngineSurfaceStyle,
} from "@olamidotun/eduvia-board-engine";
import type { BoardSurfaceStyle } from "@/shared/domain";

let cachedEngine: BoardEngineModule | null = null;
let loadingPromise: Promise<BoardEngineModule> | null = null;

export function toWasmSurface(surface?: BoardSurfaceStyle): EngineSurfaceStyle {
  if (
    surface === "blackboard" ||
    surface === "grid" ||
    surface === "notebook"
  ) {
    return surface;
  }
  return "whiteboard";
}

export function preloadBoardEngine(): Promise<BoardEngineModule> {
  if (cachedEngine) return Promise.resolve(cachedEngine);
  if (!loadingPromise) {
    loadingPromise = initBoardEngine()
      .then((mod) => {
        cachedEngine = mod;
        return mod;
      })
      .catch((err) => {
        loadingPromise = null;
        throw err;
      });
  }
  return loadingPromise;
}

export function getRustBoardEngine(): BoardEngineModule | null {
  return cachedEngine;
}

export function isRustBoardEngineReady(): boolean {
  return cachedEngine !== null;
}

export function requireRustBoardEngine(): BoardEngineModule {
  if (!cachedEngine) {
    throw new Error(
      "Eduvia Rust board engine is not initialized yet. Call preloadBoardEngine() first.",
    );
  }
  return cachedEngine;
}
