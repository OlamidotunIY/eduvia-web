/**
 * Purpose:
 *   Rust/WASM implementation of viewport pan/zoom math and bounded undo/redo
 *   history transitions.
 *
 * Responsibilities:
 *   - Delegate every numeric transform and history transition to
 *     `@olamidotun/eduvia-board-engine` (`board-core`).
 *
 * Non-responsibilities:
 *   - Contains zero duplicated viewport/history math.
 *
 * Collaborators:
 *   - `./runtime.ts`
 *   - `../engine-shared/types.ts`
 */
import type {
  Bounds2D,
  HistoryStack,
  Point2D,
  ViewportState,
} from "../engine-shared/types";
import { requireRustBoardEngine } from "./runtime";

export function clampZoom(zoom: number): number {
  return requireRustBoardEngine().clampBoardZoom(zoom);
}

export function screenToWorld(
  screenPoint: Point2D,
  viewport: ViewportState,
): Point2D {
  const raw = requireRustBoardEngine().screenToWorldJson(
    JSON.stringify({ x: screenPoint.x, y: screenPoint.y, pressure: 0.5 }),
    JSON.stringify(viewport),
  );
  const pt = JSON.parse(raw) as { x: number; y: number };
  return { x: pt.x, y: pt.y };
}

export function worldToScreen(
  worldPoint: Point2D,
  viewport: ViewportState,
): Point2D {
  const raw = requireRustBoardEngine().worldToScreenJson(
    JSON.stringify({ x: worldPoint.x, y: worldPoint.y, pressure: 0.5 }),
    JSON.stringify(viewport),
  );
  const pt = JSON.parse(raw) as { x: number; y: number };
  return { x: pt.x, y: pt.y };
}

export function zoomAtPoint(
  viewport: ViewportState,
  anchorScreen: Point2D,
  nextZoomRaw: number,
): ViewportState {
  const raw = requireRustBoardEngine().zoomAtPointJson(
    JSON.stringify(viewport),
    JSON.stringify({ x: anchorScreen.x, y: anchorScreen.y, pressure: 0.5 }),
    nextZoomRaw,
  );
  return JSON.parse(raw) as ViewportState;
}

export function computeFitViewport(
  contentBounds: Bounds2D,
  containerSize: { width: number; height: number },
  padding = 48,
): ViewportState {
  const raw = requireRustBoardEngine().computeFitViewportJson(
    JSON.stringify({
      min_x: contentBounds.minX,
      min_y: contentBounds.minY,
      max_x: contentBounds.maxX,
      max_y: contentBounds.maxY,
    }),
    containerSize.width,
    containerSize.height,
    padding,
  );
  return JSON.parse(raw) as ViewportState;
}

export function createHistory<T>(
  initial: T,
  maxEntries = 100,
): HistoryStack<T> {
  return { past: [], present: initial, future: [], maxEntries };
}

export function pushSnapshot<T>(
  stack: HistoryStack<T>,
  next: T,
): HistoryStack<T> {
  return JSON.parse(
    requireRustBoardEngine().historyPushJson(
      JSON.stringify(stack),
      JSON.stringify(next),
    ),
  ) as HistoryStack<T>;
}

export function undoSnapshot<T>(stack: HistoryStack<T>): HistoryStack<T> {
  return JSON.parse(
    requireRustBoardEngine().historyUndoJson(JSON.stringify(stack)),
  ) as HistoryStack<T>;
}

export function redoSnapshot<T>(stack: HistoryStack<T>): HistoryStack<T> {
  return JSON.parse(
    requireRustBoardEngine().historyRedoJson(JSON.stringify(stack)),
  ) as HistoryStack<T>;
}

export function canUndo<T>(stack: HistoryStack<T>): boolean {
  return stack.past.length > 0;
}

export function canRedo<T>(stack: HistoryStack<T>): boolean {
  return stack.future.length > 0;
}
