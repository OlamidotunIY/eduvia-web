/**
 * Returns `true` when at least one undone snapshot exists in `stack.future` to redo to.
 */
import type { HistoryStack } from "../../engine-shared/types";

export function canRedo<T>(stack: HistoryStack<T>): boolean {
  return stack.future.length > 0; // Check whether redo history holds at least one entry.
}
