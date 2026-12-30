/**
 * Appends the current `present` snapshot onto `past`, evicts the oldest entry when the
 * stack exceeds `maxEntries`, sets `present = next`, and clears `future` using Rust's
 * `board-core::HistoryStack::push_snapshot`.
 */
import type { HistoryStack } from "../../engine-shared/types";
import { requireRustBoardEngine } from "../runtime";

export function pushSnapshot<T>(stack: HistoryStack<T>, next: T): HistoryStack<T> {
  return JSON.parse(
    requireRustBoardEngine().historyPushJson(JSON.stringify(stack), JSON.stringify(next)), // Run bounded push transition in Rust WASM.
  ) as HistoryStack<T>; // Return the new immutable history stack.
}
