/**
 * Initializes a fresh bounded undo/redo history stack with an empty past/future timeline
 * and the provided initial snapshot as `present`.
 */
import type { HistoryStack } from "../../engine-shared/types";

export function createHistory<T>(initial: T, maxEntries = 100): HistoryStack<T> {
  return {
    past: [], // Begin with no undo snapshots.
    present: initial, // Store the starting state as the active snapshot.
    future: [], // Begin with no redo snapshots.
    maxEntries, // Record the maximum number of retained past snapshots.
  };
}
