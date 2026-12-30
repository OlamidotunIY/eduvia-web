/**
 * Purpose:
 *   Rust/WASM implementation of live 1€ ink smoothing, curve optimization,
 *   geometry/bounds, hit-testing, selection, transforms, and whole/partial erasing.
 *
 * Responsibilities:
 *   - Delegate all ink and selection math directly to `@olamidotun/eduvia-board-engine`.
 *
 * Non-responsibilities:
 *   - Contains zero duplicated geometry, RDP, or capsule-eraser logic.
 *
 * Collaborators:
 *   - `./runtime.ts`
 *   - `../engine-shared/types.ts`
 */
import type { BoardCanvasStroke, BoardSurfaceStyle } from "@/shared/domain";
import type {
  Bounds2D,
  LiveInkSample,
  Point2D,
  SmartPoint,
} from "../engine-shared/types";
import { requireRustBoardEngine, toWasmSurface } from "./runtime";

function toRustBounds(b: Bounds2D) {
  return { min_x: b.minX, min_y: b.minY, max_x: b.maxX, max_y: b.maxY };
}

function fromRustBounds(
  raw: { min_x: number; min_y: number; max_x: number; max_y: number } | null,
): Bounds2D | null {
  if (!raw) return null;
  return { minX: raw.min_x, minY: raw.min_y, maxX: raw.max_x, maxY: raw.max_y };
}

export function resolveStrokeColor(
  stroke: BoardCanvasStroke,
  isDarkTheme: boolean,
  surfaceStyle?: BoardSurfaceStyle,
): string {
  return requireRustBoardEngine().resolveColor(
    stroke.color,
    stroke.colorIndex,
    toWasmSurface(surfaceStyle),
    isDarkTheme,
  );
}

export class RustOneEuroFilter2D {
  private readonly handle;

  constructor(minCutoff = 5.5, beta = 0.08, dCutoff = 1.0) {
    this.handle = requireRustBoardEngine().createOneEuroFilter2D(
      minCutoff,
      beta,
      dCutoff,
    );
  }

  filter(sample: LiveInkSample, timestampMs: number): LiveInkSample {
    const raw = JSON.parse(
      this.handle.filterJson(sample.x, sample.y, sample.pressure, timestampMs),
    ) as { x: number; y: number; pressure?: number };
    return raw.pressure === undefined
      ? { x: raw.x, y: raw.y }
      : { x: raw.x, y: raw.y, pressure: raw.pressure };
  }

  reset(): void {
    this.handle.reset();
  }

  dispose(): void {
    this.handle.free();
  }
}

export function simplifyRdp(points: SmartPoint[], epsilon: number): SmartPoint[] {
  return JSON.parse(
    requireRustBoardEngine().simplifyRdpJson(JSON.stringify(points), epsilon),
  ) as SmartPoint[];
}

export function optimizeCompletedStroke(
  stroke: BoardCanvasStroke,
): BoardCanvasStroke {
  return JSON.parse(
    requireRustBoardEngine().optimizeStrokeJson(JSON.stringify(stroke)),
  ) as BoardCanvasStroke;
}

export function computeStrokeBounds(stroke: BoardCanvasStroke): Bounds2D | null {
  return computeAllBounds([stroke]);
}

export function computeAllBounds(strokes: BoardCanvasStroke[]): Bounds2D | null {
  const raw = JSON.parse(
    requireRustBoardEngine().computeAllBoundsJson(JSON.stringify(strokes)),
  ) as { min_x: number; min_y: number; max_x: number; max_y: number } | null;
  return fromRustBounds(raw);
}

export function pointInPolygon(pt: Point2D, polygon: Point2D[]): boolean {
  return requireRustBoardEngine().pointInPolygonJson(
    JSON.stringify({ x: pt.x, y: pt.y, pressure: 0.5 }),
    JSON.stringify(polygon.map((p) => ({ x: p.x, y: p.y, pressure: 0.5 }))),
  );
}

export function hitTestStroke(
  worldPoint: Point2D,
  stroke: BoardCanvasStroke,
  tolerance = 10,
): boolean {
  return requireRustBoardEngine().hitTestStrokeJson(
    JSON.stringify({ x: worldPoint.x, y: worldPoint.y, pressure: 0.5 }),
    JSON.stringify(stroke),
    tolerance,
  );
}

export function findTopmostStrokeAt(
  worldPoint: Point2D,
  strokes: BoardCanvasStroke[],
  tolerance = 10,
): BoardCanvasStroke | null {
  const id = requireRustBoardEngine().findTopmostStrokeAtJson(
    JSON.stringify({ x: worldPoint.x, y: worldPoint.y, pressure: 0.5 }),
    JSON.stringify(strokes),
    tolerance,
  );
  if (!id) return null;
  return strokes.find((s) => s.id === id) ?? null;
}

export function selectStrokesInLasso(
  strokes: BoardCanvasStroke[],
  lasso: Point2D[],
): string[] {
  return JSON.parse(
    requireRustBoardEngine().selectInLassoJson(
      JSON.stringify(strokes),
      JSON.stringify(lasso.map((p) => ({ x: p.x, y: p.y, pressure: 0.5 }))),
    ),
  ) as string[];
}

export function selectStrokesInRect(
  rect: Bounds2D,
  strokes: BoardCanvasStroke[],
): string[] {
  return JSON.parse(
    requireRustBoardEngine().selectInRectJson(
      JSON.stringify(strokes),
      JSON.stringify(toRustBounds(rect)),
    ),
  ) as string[];
}

export function translateStroke(
  stroke: BoardCanvasStroke,
  dx: number,
  dy: number,
): BoardCanvasStroke {
  return JSON.parse(
    requireRustBoardEngine().translateStrokeJson(JSON.stringify(stroke), dx, dy),
  ) as BoardCanvasStroke;
}

export function scaleStroke(
  stroke: BoardCanvasStroke,
  anchor: Point2D,
  scaleX: number,
  scaleY: number,
): BoardCanvasStroke {
  return JSON.parse(
    requireRustBoardEngine().scaleStrokeJson(
      JSON.stringify(stroke),
      JSON.stringify({ x: anchor.x, y: anchor.y, pressure: 0.5 }),
      scaleX,
      scaleY,
    ),
  ) as BoardCanvasStroke;
}

export function eraseWholeStrokes(
  strokes: BoardCanvasStroke[],
  path: Point2D[],
  radius: number,
): BoardCanvasStroke[] {
  return JSON.parse(
    requireRustBoardEngine().eraseWholeJson(
      JSON.stringify(strokes),
      JSON.stringify(path.map((p) => ({ x: p.x, y: p.y, pressure: 0.5 }))),
      radius,
    ),
  ) as BoardCanvasStroke[];
}

export function eraseStrokesPartially(
  segStart: Point2D,
  segEnd: Point2D,
  radius: number,
  strokes: BoardCanvasStroke[],
): { changed: boolean; nextStrokes: BoardCanvasStroke[] } {
  return JSON.parse(
    requireRustBoardEngine().erasePartialJson(
      JSON.stringify({ x: segStart.x, y: segStart.y, pressure: 0.5 }),
      JSON.stringify({ x: segEnd.x, y: segEnd.y, pressure: 0.5 }),
      radius,
      JSON.stringify(strokes),
    ),
  ) as { changed: boolean; nextStrokes: BoardCanvasStroke[] };
}
