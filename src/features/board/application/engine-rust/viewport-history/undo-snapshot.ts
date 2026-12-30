/**
 * Steps one snapshot backward in history using Rust's `HistoryStack::undo`, moving the
 * previous `present` snapshot to the front of `future`. Returns the stack unchanged when
 * `past` is empty.
 */
import type { HistoryStack } from "../../engine-shared/types";
import { requireRustBoardEngine } from "../runtime";

export function undoSnapshot<T>(stack: HistoryStack<T>): HistoryStack<T> {
  return JSON.parse(
    requireRustBoardEngine().historyUndoJson(JSON.stringify(stack)), // Execute undo state transition inside Rust WASM.
  ) as HistoryStack<T>; // Return updated history stack.
}
