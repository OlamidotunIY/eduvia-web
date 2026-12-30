/**
 * Returns `true` when at least one prior snapshot exists in `stack.past` to undo to.
 */
import type { HistoryStack } from "../../engine-shared/types";

export function canUndo<T>(stack: HistoryStack<T>): boolean {
  return stack.past.length > 0; // Check whether undo history holds at least one entry.
}
