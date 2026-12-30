/**
 * Returns the cached `@olamidotun/eduvia-board-engine` WASM module synchronously if
 * initialization has completed, or `null` while it is still loading.
 */
import type { BoardEngineModule } from "@olamidotun/eduvia-board-engine";
import { rustEngineState } from "./state";

export function getRustBoardEngine(): BoardEngineModule | null {
  return rustEngineState.cached; // Expose cached singleton without throwing when not yet ready.
}
