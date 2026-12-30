import type { BoardCanvasStroke } from "@/shared/domain";
import {
  erasePartialViaEngine,
  selectInLassoViaEngine,
} from "./board-engine.adapter";
import { computeStrokeBounds, type Bounds2D } from "./stroke-renderer";
import type { Point2D } from "./viewport-transform";

function distanceToSegment(p: Point2D, a: Point2D, b: Point2D): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(p.x - a.x, p.y - a.y);
  let t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

export function pointInPolygon(pt: Point2D, polygon: Point2D[]): boolean {
  if (polygon.length < 3) return false;
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i].x;
    const yi = polygon[i].y;
    const xj = polygon[j].x;
    const yj = polygon[j].y;
    const intersect =
      yi > pt.y !== yj > pt.y &&
      pt.x < ((xj - xi) * (pt.y - yi)) / (yj - yi || 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export function hitTestStroke(
  worldPoint: Point2D,
  stroke: BoardCanvasStroke,
  tolerance = 10,
): boolean {
  const bounds = computeStrokeBounds(stroke);
  if (!bounds) return false;

  const pad = Math.max(tolerance, stroke.strokeWidth);
  if (
    worldPoint.x < bounds.minX - pad ||
    worldPoint.x > bounds.maxX + pad ||
    worldPoint.y < bounds.minY - pad ||
    worldPoint.y > bounds.maxY + pad
  ) {
    return false;
  }

  const kind = stroke.kind ?? "freehand";
  if (kind !== "freehand" && kind !== "line" && kind !== "dashedLine" && kind !== "arrow" && kind !== "doubleArrow") {
    return true;
  }

  if (stroke.points.length === 1) {
    return (
      Math.hypot(
        worldPoint.x - stroke.points[0].x,
        worldPoint.y - stroke.points[0].y,
      ) <= pad
    );
  }

  for (let i = 0; i < stroke.points.length - 1; i++) {
    if (
      distanceToSegment(worldPoint, stroke.points[i], stroke.points[i + 1]) <=
      pad
    ) {
      return true;
    }
  }
  return false;
}

export function findTopmostStrokeAt(
  worldPoint: Point2D,
  strokes: BoardCanvasStroke[],
  tolerance = 10,
): BoardCanvasStroke | null {
  for (let i = strokes.length - 1; i >= 0; i--) {
    if (hitTestStroke(worldPoint, strokes[i], tolerance)) {
      return strokes[i];
    }
  }
  return null;
}

export function boundsIntersect(a: Bounds2D, b: Bounds2D): boolean {
  return (
    a.minX <= b.maxX &&
    a.maxX >= b.minX &&
    a.minY <= b.maxY &&
    a.maxY >= b.minY
  );
}

export function selectStrokesInRect(
  rect: Bounds2D,
  strokes: BoardCanvasStroke[],
): string[] {
  const ids: string[] = [];
  for (const stroke of strokes) {
    const b = computeStrokeBounds(stroke);
    if (b && boundsIntersect(rect, b)) {
      ids.push(stroke.id);
    }
  }
  return ids;
}

/**
 * Freehand lasso selection: selects any stroke that has a point or bounding center
 * inside the closed freehand polygon.
 */
export function selectStrokesInLasso(
  lasso: Point2D[],
  strokes: BoardCanvasStroke[],
): string[] {
  if (lasso.length < 3) return [];
  try {
    const fromWasm = selectInLassoViaEngine(strokes, lasso);
    if (fromWasm) return fromWasm;
  } catch {
    // Fall back to TS path if WASM deserialization rejects a legacy stroke shape
  }

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const pt of lasso) {
    if (pt.x < minX) minX = pt.x;
    if (pt.y < minY) minY = pt.y;
    if (pt.x > maxX) maxX = pt.x;
    if (pt.y > maxY) maxY = pt.y;
  }
  const lassoBounds: Bounds2D = { minX, minY, maxX, maxY };

  const ids: string[] = [];
  for (const stroke of strokes) {
    const b = computeStrokeBounds(stroke);
    if (!b || !boundsIntersect(lassoBounds, b)) continue;

    const center: Point2D = {
      x: (b.minX + b.maxX) / 2,
      y: (b.minY + b.maxY) / 2,
    };
    if (pointInPolygon(center, lasso)) {
      ids.push(stroke.id);
      continue;
    }

    // Check individual stroke points (sampled for speed on dense strokes)
    const step = Math.max(1, Math.floor(stroke.points.length / 40));
    let hit = false;
    for (let i = 0; i < stroke.points.length; i += step) {
      if (pointInPolygon(stroke.points[i], lasso)) {
        hit = true;
        break;
      }
    }
    if (hit) ids.push(stroke.id);
  }
  return ids;
}

function sampleLine(a: Point2D, b: Point2D, step = 4): Point2D[] {
  const dist = Math.hypot(b.x - a.x, b.y - a.y);
  const count = Math.max(2, Math.ceil(dist / step));
  const pts: Point2D[] = [];
  for (let i = 0; i <= count; i++) {
    const t = i / count;
    pts.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
  }
  return pts;
}

function sampleClosedPolygon(verts: Point2D[], step = 4): Point2D[] {
  const out: Point2D[] = [];
  for (let i = 0; i < verts.length; i++) {
    const seg = sampleLine(verts[i], verts[(i + 1) % verts.length], step);
    if (i > 0) seg.shift();
    out.push(...seg);
  }
  return out;
}

/**
 * Convert any geometric shape stroke into a dense outline polyline so Area Eraser
 * erases ONLY the exact patch touched by the duster (instead of deleting the whole shape!).
 */
function sampleShapeToOutline(stroke: BoardCanvasStroke, step = 4): Point2D[] | null {
  const kind = stroke.kind ?? "freehand";
  if (kind === "text" || kind === "symbol" || stroke.points.length < 2) {
    return null;
  }

  if (kind === "polygon" && stroke.points.length >= 3) {
    return sampleClosedPolygon(stroke.points, step);
  }

  const first = stroke.points[0];
  const last = stroke.points[stroke.points.length - 1];
  const minX = Math.min(first.x, last.x);
  const minY = Math.min(first.y, last.y);
  const maxX = Math.max(first.x, last.x);
  const maxY = Math.max(first.y, last.y);
  const w = maxX - minX;
  const h = maxY - minY;
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;

  if (kind === "line" || kind === "dashedLine" || kind === "arrow" || kind === "doubleArrow") {
    return sampleLine(first, last, step);
  }
  if (kind === "rect" || kind === "roundedRect") {
    return sampleClosedPolygon(
      [
        { x: minX, y: minY },
        { x: maxX, y: minY },
        { x: maxX, y: maxY },
        { x: minX, y: maxY },
      ],
      step,
    );
  }
  if (kind === "triangle" || kind === "triangleHeight") {
    return sampleClosedPolygon(
      [
        { x: cx, y: minY },
        { x: maxX, y: maxY },
        { x: minX, y: maxY },
      ],
      step,
    );
  }
  if (kind === "rightTriangle") {
    return sampleClosedPolygon(
      [
        { x: minX, y: minY },
        { x: minX, y: maxY },
        { x: maxX, y: maxY },
      ],
      step,
    );
  }
  if (kind === "diamond") {
    return sampleClosedPolygon(
      [
        { x: cx, y: minY },
        { x: maxX, y: cy },
        { x: cx, y: maxY },
        { x: minX, y: cy },
      ],
      step,
    );
  }
  if (kind === "parallelogram") {
    const skew = w * 0.22;
    return sampleClosedPolygon(
      [
        { x: minX + skew, y: minY },
        { x: maxX, y: minY },
        { x: maxX - skew, y: maxY },
        { x: minX, y: maxY },
      ],
      step,
    );
  }
  if (kind === "trapezoid") {
    const inset = w * 0.2;
    return sampleClosedPolygon(
      [
        { x: minX + inset, y: minY },
        { x: maxX - inset, y: minY },
        { x: maxX, y: maxY },
        { x: minX, y: maxY },
      ],
      step,
    );
  }
  if (kind === "pentagon" || kind === "hexagon") {
    const sides = kind === "pentagon" ? 5 : 6;
    const startAngle = kind === "pentagon" ? -Math.PI / 2 : 0;
    const verts: Point2D[] = [];
    for (let i = 0; i < sides; i++) {
      const a = startAngle + (i * Math.PI * 2) / sides;
      verts.push({ x: cx + Math.cos(a) * (w / 2), y: cy + Math.sin(a) * (h / 2) });
    }
    return sampleClosedPolygon(verts, step);
  }
  if (kind === "ellipse") {
    const rx = Math.max(1, w / 2);
    const ry = Math.max(1, h / 2);
    const approxPerim = Math.PI * (3 * (rx + ry) - Math.sqrt((3 * rx + ry) * (rx + 3 * ry)));
    const steps = Math.max(24, Math.ceil(approxPerim / step));
    const pts: Point2D[] = [];
    for (let i = 0; i <= steps; i++) {
      const a = (i * Math.PI * 2) / steps;
      pts.push({ x: cx + Math.cos(a) * rx, y: cy + Math.sin(a) * ry });
    }
    return pts;
  }

  return null;
}

/**
 * Smooth Capsule Area Eraser:
 * Sweeps continuously from `segStart` to `segEnd` (zero skipped gaps on fast swipes!)
 * and slices ONLY the touched portion of freehand strokes AND geometric shapes!
 */
export function eraseStrokesPartially(
  segStart: Point2D,
  segEnd: Point2D,
  radius: number,
  strokes: BoardCanvasStroke[],
): { changed: boolean; nextStrokes: BoardCanvasStroke[] } {
  try {
    const fromWasm = erasePartialViaEngine(segStart, segEnd, radius, strokes);
    if (fromWasm) return fromWasm;
  } catch {
    // Fall back to TS path if WASM deserialization rejects a legacy stroke shape
  }
  let changed = false;
  const nextStrokes: BoardCanvasStroke[] = [];

  const sweepMinX = Math.min(segStart.x, segEnd.x) - radius;
  const sweepMaxX = Math.max(segStart.x, segEnd.x) + radius;
  const sweepMinY = Math.min(segStart.y, segEnd.y) - radius;
  const sweepMaxY = Math.max(segStart.y, segEnd.y) + radius;

  for (const stroke of strokes) {
    const b = computeStrokeBounds(stroke);
    if (
      !b ||
      sweepMaxX < b.minX ||
      sweepMinX > b.maxX ||
      sweepMaxY < b.minY ||
      sweepMinY > b.maxY
    ) {
      nextStrokes.push(stroke);
      continue;
    }

    const kind = stroke.kind ?? "freehand";
    let sourcePoints: typeof stroke.points;

    if (kind === "freehand") {
      // Subdivide long segments so fast freehand strokes slice cleanly anywhere
      const expanded: typeof stroke.points = [];
      const maxSeg = Math.max(3, Math.min(6, radius * 0.35));
      for (let i = 0; i < stroke.points.length; i++) {
        const curr = stroke.points[i];
        expanded.push(curr);
        if (i < stroke.points.length - 1) {
          const next = stroke.points[i + 1];
          const dist = Math.hypot(next.x - curr.x, next.y - curr.y);
          if (dist > maxSeg) {
            const steps = Math.ceil(dist / maxSeg);
            for (let s = 1; s < steps; s++) {
              const t = s / steps;
              expanded.push({
                ...curr,
                x: curr.x + (next.x - curr.x) * t,
                y: curr.y + (next.y - curr.y) * t,
              });
            }
          }
        }
      }
      sourcePoints = expanded;
    } else {
      const outline = sampleShapeToOutline(stroke, Math.max(3, Math.min(5, radius * 0.3)));
      if (!outline) {
        // Text / Vector symbol glyph
        if (
          hitTestStroke(segEnd, stroke, radius) ||
          hitTestStroke(segStart, stroke, radius)
        ) {
          changed = true;
        } else {
          nextStrokes.push(stroke);
        }
        continue;
      }
      sourcePoints = outline;
    }

    const eraseR = radius + stroke.strokeWidth * 0.45;
    const chunks: Array<typeof stroke.points> = [];
    let currentChunk: typeof stroke.points = [];
    let removedAny = false;

    for (const pt of sourcePoints) {
      const dist = distanceToSegment(pt, segStart, segEnd);
      if (dist <= eraseR) {
        removedAny = true;
        if (currentChunk.length >= 2) {
          chunks.push(currentChunk);
        }
        currentChunk = [];
      } else {
        currentChunk.push(pt);
      }
    }
    if (currentChunk.length >= 2) {
      chunks.push(currentChunk);
    }

    if (!removedAny) {
      nextStrokes.push(stroke);
    } else {
      changed = true;
      chunks.forEach((pts, idx) => {
        nextStrokes.push({
          ...stroke,
          id: idx === 0 ? stroke.id : crypto.randomUUID(),
          kind: "freehand",
          diagramMeta: undefined,
          fill: undefined,
          points: pts,
        });
      });
    }
  }

  return { changed, nextStrokes };
}

export function translateStroke(
  stroke: BoardCanvasStroke,
  dx: number,
  dy: number,
): BoardCanvasStroke {
  return {
    ...stroke,
    points: stroke.points.map((pt) => ({
      ...pt,
      x: pt.x + dx,
      y: pt.y + dy,
    })),
  };
}
