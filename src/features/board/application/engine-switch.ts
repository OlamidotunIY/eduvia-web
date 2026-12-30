/**
 * Purpose:
 *   Single drop-in facade for Eduvia Web's board UI that dynamically routes every
 *   algorithm call to either the Rust/WASM engine (`application/engine-rust/`) or
 *   the preserved legacy TypeScript engine (`application/engine/`).
 *
 * Responsibilities:
 *   - Keep both engines side-by-side so switching back is a single config change
 *     (`VITE_BOARD_ENGINE=legacy` or `localStorage.setItem("eduvia.boardEngine", "legacy")`).
 *   - Share Canvas2D pixel drawing helpers and contracts via `application/engine-shared/`.
 *   - Automatically use legacy TS strictly during the brief async window before WASM finishes loading.
 *
 * Non-responsibilities:
 *   - Contains zero algorithm logic itself.
 *
 * Collaborators:
 *   - `application/engine-shared/` (shared types, mode toggle, Canvas2D renderers)
 *   - `application/engine-rust/` (100% Rust/WASM computation)
 *   - `application/engine/` (preserved legacy TS engine)
 */
import type {
  BoardCanvasStroke,
  BoardSurfaceStyle,
  GraphObject,
  WhiteboardObject,
} from "@/shared/domain";
import * as legacy from "./engine";
import * as legacyHandwriting from "./engine/handwriting-stroke-writer";
import * as rust from "./engine-rust";
import {
  getActiveBoardEngineMode,
  renderBoardFrame as renderSharedBoardFrame,
  renderStroke as renderSharedStroke,
  type BoardQuestionInput,
  type Bounds2D,
  type HandwritingStyle,
  type HistoryStack,
  type InkGestureResult,
  type LiveInkSample,
  type PendingStrikeState,
  type Point2D,
  type RecognizedSmartShape,
  type RecognizedSymbolCandidate,
  type SmartPoint,
  type ViewportPlacementResult,
  type ViewportState,
} from "./engine-shared";

export {
  BOARD_INK_PALETTE,
  DEFAULT_HANDWRITING_STYLE,
  getActiveBoardEngineMode,
  renderSurfaceBackground,
  setActiveBoardEngineMode,
  type BoardEngineMode,
  type BoardQuestionInput,
  type Bounds2D,
  type HandwritingStyle,
  type HistoryStack,
  type InkGestureResult,
  type LiveInkSample,
  type PendingStrikeState,
  type Point2D,
  type RecognizedSmartShape,
  type RecognizedSymbolCandidate,
  type SmartPoint,
  type ViewportPlacementResult,
  type ViewportState,
} from "./engine-shared";

export { preloadBoardEngine, isRustBoardEngineReady } from "./engine-rust/runtime";

function shouldUseRust(): boolean {
  return getActiveBoardEngineMode() === "rust" && rust.isRustBoardEngineReady();
}

export function resolveStrokeColor(
  stroke: BoardCanvasStroke,
  isDarkTheme: boolean,
  surfaceStyle?: BoardSurfaceStyle,
): string {
  return shouldUseRust()
    ? rust.resolveStrokeColor(stroke, isDarkTheme, surfaceStyle)
    : legacy.resolveStrokeColor(stroke, isDarkTheme, surfaceStyle);
}

export function renderStroke(
  ctx: CanvasRenderingContext2D,
  stroke: BoardCanvasStroke,
  isDarkTheme: boolean,
  isSelected = false,
  surfaceStyle?: BoardSurfaceStyle,
): void {
  renderSharedStroke(
    ctx,
    stroke,
    isDarkTheme,
    isSelected,
    surfaceStyle,
    resolveStrokeColor,
  );
}

export function renderBoardFrame(
  ctx: CanvasRenderingContext2D,
  cssWidth: number,
  cssHeight: number,
  dpr: number,
  viewport: ViewportState,
  surfaceStyle: BoardSurfaceStyle,
  strokes: BoardCanvasStroke[],
  activeStroke: BoardCanvasStroke | null,
  selectedIds: ReadonlySet<string>,
  activeLassoPoints: Point2D[] | null,
  isDarkTheme: boolean,
  committedLassoPoints: Point2D[] | null = null,
): void {
  renderSharedBoardFrame(
    ctx,
    cssWidth,
    cssHeight,
    dpr,
    viewport,
    surfaceStyle,
    strokes,
    activeStroke,
    selectedIds,
    activeLassoPoints,
    isDarkTheme,
    committedLassoPoints,
    resolveStrokeColor,
  );
}

export function clampZoom(zoom: number): number {
  return shouldUseRust() ? rust.clampZoom(zoom) : legacy.clampZoom(zoom);
}

export function screenToWorld(screenPoint: Point2D, viewport: ViewportState): Point2D {
  return shouldUseRust()
    ? rust.screenToWorld(screenPoint, viewport)
    : legacy.screenToWorld(screenPoint, viewport);
}

export function worldToScreen(worldPoint: Point2D, viewport: ViewportState): Point2D {
  return shouldUseRust()
    ? rust.worldToScreen(worldPoint, viewport)
    : legacy.worldToScreen(worldPoint, viewport);
}

export function zoomAtPoint(
  viewport: ViewportState,
  anchorScreen: Point2D,
  nextZoomRaw: number,
): ViewportState {
  return shouldUseRust()
    ? rust.zoomAtPoint(viewport, anchorScreen, nextZoomRaw)
    : legacy.zoomAtPoint(viewport, anchorScreen, nextZoomRaw);
}

export function computeFitViewport(
  contentBounds: Bounds2D,
  containerSize: { width: number; height: number },
  padding = 48,
): ViewportState {
  return shouldUseRust()
    ? rust.computeFitViewport(contentBounds, containerSize, padding)
    : legacy.computeFitViewport(contentBounds, containerSize, padding);
}

export const createHistory = legacy.createHistory;
export const canUndo = legacy.canUndo;
export const canRedo = legacy.canRedo;

export function pushSnapshot<T>(stack: HistoryStack<T>, next: T): HistoryStack<T> {
  return shouldUseRust()
    ? rust.pushSnapshot(stack, next)
    : legacy.pushSnapshot(stack, next);
}

export function undoSnapshot<T>(stack: HistoryStack<T>): HistoryStack<T> {
  return shouldUseRust() ? rust.undoSnapshot(stack) : legacy.undoSnapshot(stack);
}

export function redoSnapshot<T>(stack: HistoryStack<T>): HistoryStack<T> {
  return shouldUseRust() ? rust.redoSnapshot(stack) : legacy.redoSnapshot(stack);
}

export class OneEuroFilter2D {
  private readonly rustFilter: rust.RustOneEuroFilter2D | null;
  private readonly legacyFilter: legacy.OneEuroFilter2D;

  constructor(minCutoff = 5.5, beta = 0.08, dCutoff = 1.0) {
    this.legacyFilter = new legacy.OneEuroFilter2D(minCutoff, beta, dCutoff);
    this.rustFilter = shouldUseRust()
      ? new rust.RustOneEuroFilter2D(minCutoff, beta, dCutoff)
      : null;
  }

  filter(sample: LiveInkSample, timestampMs: number): LiveInkSample {
    if (this.rustFilter && shouldUseRust()) {
      return this.rustFilter.filter(sample, timestampMs);
    }
    return this.legacyFilter.filter(sample, timestampMs);
  }

  reset(): void {
    this.rustFilter?.reset();
    this.legacyFilter.reset();
  }
}

export function simplifyRdp(points: SmartPoint[], epsilon: number): SmartPoint[] {
  return shouldUseRust()
    ? rust.simplifyRdp(points, epsilon)
    : legacy.simplifyRdp(points, epsilon);
}

export function optimizeCompletedStroke(stroke: BoardCanvasStroke): BoardCanvasStroke {
  return shouldUseRust()
    ? rust.optimizeCompletedStroke(stroke)
    : legacy.optimizeCompletedStroke(stroke);
}

export function computeStrokeBounds(stroke: BoardCanvasStroke): Bounds2D | null {
  return shouldUseRust()
    ? rust.computeStrokeBounds(stroke)
    : legacy.computeStrokeBounds(stroke);
}

export function computeAllBounds(strokes: BoardCanvasStroke[]): Bounds2D | null {
  return shouldUseRust()
    ? rust.computeAllBounds(strokes)
    : legacy.computeAllBounds(strokes);
}

export function pointInPolygon(pt: Point2D, polygon: Point2D[]): boolean {
  return shouldUseRust()
    ? rust.pointInPolygon(pt, polygon)
    : legacy.pointInPolygon(pt, polygon);
}

export function hitTestStroke(
  worldPoint: Point2D,
  stroke: BoardCanvasStroke,
  tolerance = 10,
): boolean {
  return shouldUseRust()
    ? rust.hitTestStroke(worldPoint, stroke, tolerance)
    : legacy.hitTestStroke(worldPoint, stroke, tolerance);
}

export function findTopmostStrokeAt(
  worldPoint: Point2D,
  strokes: BoardCanvasStroke[],
  tolerance = 10,
): BoardCanvasStroke | null {
  return shouldUseRust()
    ? rust.findTopmostStrokeAt(worldPoint, strokes, tolerance)
    : legacy.findTopmostStrokeAt(worldPoint, strokes, tolerance);
}

export function selectStrokesInLasso(
  lasso: Point2D[],
  strokes: BoardCanvasStroke[],
): string[] {
  return shouldUseRust()
    ? rust.selectStrokesInLasso(strokes, lasso)
    : legacy.selectStrokesInLasso(lasso, strokes);
}

export function selectStrokesInRect(
  rect: Bounds2D,
  strokes: BoardCanvasStroke[],
): string[] {
  return shouldUseRust()
    ? rust.selectStrokesInRect(rect, strokes)
    : legacy.selectStrokesInRect(rect, strokes);
}

export function translateStroke(
  stroke: BoardCanvasStroke,
  dx: number,
  dy: number,
): BoardCanvasStroke {
  return shouldUseRust()
    ? rust.translateStroke(stroke, dx, dy)
    : legacy.translateStroke(stroke, dx, dy);
}

export function scaleStroke(
  stroke: BoardCanvasStroke,
  anchor: Point2D,
  scaleX: number,
  scaleY: number,
): BoardCanvasStroke {
  return shouldUseRust()
    ? rust.scaleStroke(stroke, anchor, scaleX, scaleY)
    : {
        ...stroke,
        points: stroke.points.map((pt) => ({
          ...pt,
          x: anchor.x + (pt.x - anchor.x) * scaleX,
          y: anchor.y + (pt.y - anchor.y) * scaleY,
        })),
      };
}

export function eraseStrokesPartially(
  segStart: Point2D,
  segEnd: Point2D,
  radius: number,
  strokes: BoardCanvasStroke[],
): { changed: boolean; nextStrokes: BoardCanvasStroke[] } {
  return shouldUseRust()
    ? rust.eraseStrokesPartially(segStart, segEnd, radius, strokes)
    : legacy.eraseStrokesPartially(segStart, segEnd, radius, strokes);
}

export function recognizeSmartShape(points: Point2D[]): RecognizedSmartShape | null {
  return shouldUseRust()
    ? rust.recognizeSmartShape(points)
    : legacy.recognizeSmartShape(points);
}

export function recognizeHandwrittenSymbol(
  strokes: BoardCanvasStroke[],
  topK = 4,
): RecognizedSymbolCandidate[] {
  if (shouldUseRust()) {
    const polylines = strokes
      .map((s) => s.points)
      .filter((pts) => pts.length >= 2);
    return rust.recognizeHandwrittenSymbol(polylines, topK);
  }
  return legacy.recognizeHandwrittenSymbol(strokes, topK);
}

export function evaluateInkGesture(
  newStroke: BoardCanvasStroke,
  existing: BoardCanvasStroke[],
  pending: PendingStrikeState | null,
  nowMs = Date.now(),
): InkGestureResult {
  return shouldUseRust()
    ? rust.evaluateInkGesture(newStroke, existing, pending, nowMs)
    : legacy.evaluateInkGesture(newStroke, existing, pending, nowMs);
}

export function beautifyHandwritingStrokes(
  strokes: BoardCanvasStroke[],
  targetIds?: ReadonlySet<string>,
  surfaceStyle?: BoardSurfaceStyle,
  blendStrength = 0.65,
): BoardCanvasStroke[] {
  return shouldUseRust()
    ? rust.beautifyHandwritingStrokes(strokes, targetIds, surfaceStyle, blendStrength)
    : legacy.beautifyHandwritingStrokes(strokes, targetIds, surfaceStyle, blendStrength);
}

export function alignSmartLists(
  strokes: BoardCanvasStroke[],
  focusIds?: ReadonlySet<string>,
  surfaceStyle?: BoardSurfaceStyle,
): BoardCanvasStroke[] {
  return shouldUseRust()
    ? rust.alignSmartLists(strokes, surfaceStyle)
    : legacy.alignSmartLists(strokes, focusIds, surfaceStyle);
}

export function findOpenPlacementInViewport(
  existingStrokes: BoardCanvasStroke[],
  existingObjects: WhiteboardObject[],
  viewport: ViewportState,
  canvasSize: { width: number; height: number },
  estimatedHeight = 260,
): ViewportPlacementResult {
  return shouldUseRust()
    ? rust.findOpenPlacementInViewport(
        existingStrokes,
        existingObjects,
        viewport,
        canvasSize,
        estimatedHeight,
      )
    : legacyHandwriting.findOpenPlacementInViewport(
        existingStrokes,
        existingObjects,
        viewport,
        canvasSize,
        estimatedHeight,
      );
}

export function composeQuestionBoardStrokes(
  question: BoardQuestionInput,
  options: {
    anchorY: number;
    originX?: number;
    maxWidth?: number;
    surfaceStyle: BoardSurfaceStyle;
    style?: HandwritingStyle;
    questionNumber?: number;
  },
): { strokes: BoardCanvasStroke[]; nextAnchorY: number } {
  return shouldUseRust()
    ? rust.composeQuestionBoardStrokes(question, options)
    : legacyHandwriting.composeQuestionBoardStrokes(question, options);
}

export function composeSolutionBoardPayload(
  question: BoardQuestionInput,
  options: {
    anchorY: number;
    originX?: number;
    maxWidth?: number;
    surfaceStyle: BoardSurfaceStyle;
    style?: HandwritingStyle;
  },
): {
  strokes: BoardCanvasStroke[];
  graphObject?: GraphObject;
  nextAnchorY: number;
} {
  return shouldUseRust()
    ? rust.composeSolutionBoardPayload(question, options)
    : legacyHandwriting.composeSolutionBoardPayload(question, options);
}
