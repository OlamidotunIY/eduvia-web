export interface HistoryStack<T> {
  past: T[];
  present: T;
  future: T[];
  maxEntries: number;
}

export function createHistory<T>(
  initial: T,
  maxEntries = 100,
): HistoryStack<T> {
  return {
    past: [],
    present: initial,
    future: [],
    maxEntries,
  };
}

export function pushSnapshot<T>(
  stack: HistoryStack<T>,
  next: T,
): HistoryStack<T> {
  const nextPast = [...stack.past, stack.present];
  if (nextPast.length > stack.maxEntries) {
    nextPast.shift();
  }
  return {
    ...stack,
    past: nextPast,
    present: next,
    future: [],
  };
}

export function undoSnapshot<T>(stack: HistoryStack<T>): HistoryStack<T> {
  if (stack.past.length === 0) return stack;
  const previous = stack.past[stack.past.length - 1];
  return {
    ...stack,
    past: stack.past.slice(0, -1),
    present: previous,
    future: [stack.present, ...stack.future],
  };
}

export function redoSnapshot<T>(stack: HistoryStack<T>): HistoryStack<T> {
  if (stack.future.length === 0) return stack;
  const [next, ...rest] = stack.future;
  return {
    ...stack,
    past: [...stack.past, stack.present],
    present: next,
    future: rest,
  };
}

export function canUndo<T>(stack: HistoryStack<T>): boolean {
  return stack.past.length > 0;
}

export function canRedo<T>(stack: HistoryStack<T>): boolean {
  return stack.future.length > 0;
}
