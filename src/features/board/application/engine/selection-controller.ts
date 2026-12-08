import type { BoardCanvasStroke } from "@/shared/domain";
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

/**
 * Partial / Area Eraser: splits freehand strokes wherever points fall within `radius`
 * of `worldPoint`, leaving untouched parts intact as crisp vector strokes.
 * Non-freehand shapes/text are removed when hit.
 */
export function eraseStrokesPartially(
  worldPoint: Point2D,
  radius: number,
  strokes: BoardCanvasStroke[],
): { changed: boolean; nextStrokes: BoardCanvasStroke[] } {
  let changed = false;
  const nextStrokes: BoardCanvasStroke[] = [];

  for (const stroke of strokes) {
    const b = computeStrokeBounds(stroke);
    if (
      !b ||
      worldPoint.x < b.minX - radius ||
      worldPoint.x > b.maxX + radius ||
      worldPoint.y < b.minY - radius ||
      worldPoint.y > b.maxY + radius
    ) {
      nextStrokes.push(stroke);
      continue;
    }

    const kind = stroke.kind ?? "freehand";
    if (kind !== "freehand") {
      if (hitTestStroke(worldPoint, stroke, radius)) {
        changed = true;
      } else {
        nextStrokes.push(stroke);
      }
      continue;
    }

    // Subdivide long segments so fast strokes can still be cleanly sliced in the middle
    const expanded: typeof stroke.points = [];
    const maxSeg = Math.max(4, radius * 0.45);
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

    const eraseR = radius + stroke.strokeWidth * 0.5;
    const chunks: Array<typeof stroke.points> = [];
    let currentChunk: typeof stroke.points = [];
    let removedAny = false;

    for (const pt of expanded) {
      const dist = Math.hypot(pt.x - worldPoint.x, pt.y - worldPoint.y);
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
