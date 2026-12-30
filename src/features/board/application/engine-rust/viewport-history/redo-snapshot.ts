/**
 * Steps one snapshot forward in history using Rust's `HistoryStack::redo`, moving the
 * current `present` snapshot back onto `past`. Returns the stack unchanged when `future`
 * is empty.
 */
import type { HistoryStack } from "../../engine-shared/types";
import { requireRustBoardEngine } from "../runtime";

export function redoSnapshot<T>(stack: HistoryStack<T>): HistoryStack<T> {
  return JSON.parse(
    requireRustBoardEngine().historyRedoJson(JSON.stringify(stack)), // Execute redo state transition inside Rust WASM.
  ) as HistoryStack<T>; // Return updated history stack.
}
