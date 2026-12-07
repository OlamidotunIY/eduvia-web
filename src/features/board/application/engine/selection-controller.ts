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

  if (
    stroke.kind === "rectangle" ||
    stroke.kind === "circle" ||
    stroke.kind === "text"
  ) {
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
    if (distanceToSegment(worldPoint, stroke.points[i], stroke.points[i + 1]) <= pad) {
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
