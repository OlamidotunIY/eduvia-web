import type { BoardCanvasPoint } from '@/shared/domain';

export interface SmartInkResult {
  points: BoardCanvasPoint[];
  snappedShape: 'none' | 'line' | 'circle' | 'rectangle' | 'triangle' | 'arrow';
}

function dist(a: BoardCanvasPoint, b: BoardCanvasPoint): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

function pointToLineDistance(
  p: BoardCanvasPoint,
  a: BoardCanvasPoint,
  b: BoardCanvasPoint,
): number {
  const len = dist(a, b);
  if (len === 0) return dist(p, a);
  return Math.abs((b.y - a.y) * p.x - (b.x - a.x) * p.y + b.x * a.y - b.y * a.x) / len;
}

function smoothCatmullRom(points: BoardCanvasPoint[]): BoardCanvasPoint[] {
  if (points.length < 3) return points;
  const result: BoardCanvasPoint[] = [points[0]];

  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];

    const midX =
      0.5 *
      (2 * p1.x +
        (-p0.x + p2.x) * 0.5 +
        (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * 0.25 +
        (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * 0.125);
    const midY =
      0.5 *
      (2 * p1.y +
        (-p0.y + p2.y) * 0.5 +
        (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * 0.25 +
        (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * 0.125);

    result.push({ ...p1, x: midX, y: midY });
    result.push(p2);
  }
  return result;
}

/**
 * Automatic 60fps geometric smart ink (default on pen release):
 * - Snaps crisp straight lines or closed circles/rectangles when geometry matches tightly.
 * - Otherwise applies smooth Catmull-Rom curve interpolation.
 */
export function applyGeometricSmartInk(points: BoardCanvasPoint[]): SmartInkResult {
  if (points.length < 4) {
    return { points, snappedShape: 'none' };
  }

  const first = points[0];
  const last = points[points.length - 1];
  const directLen = dist(first, last);

  // 1. Straight-line check
  if (directLen > 0.025) {
    let maxDev = 0;
    for (const p of points) {
      const d = pointToLineDistance(p, first, last);
      if (d > maxDev) maxDev = d;
    }
    if (maxDev / directLen < 0.045) {
      return {
        points: [first, last],
        snappedShape: 'line',
      };
    }
  }

  // Compute bounding box
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const p of points) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }
  const w = maxX - minX;
  const h = maxY - minY;
  const diag = Math.hypot(w, h);

  // 2. Closed-shape checks (circle / rectangle)
  if (diag > 0.04 && dist(first, last) / diag < 0.22) {
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    const radii = points.map((p) => Math.hypot(p.x - cx, p.y - cy));
    const meanR = radii.reduce((acc, r) => acc + r, 0) / radii.length;
    const radialVariance =
      radii.reduce((acc, r) => acc + Math.abs(r - meanR), 0) / radii.length;

    const aspect = w > 0 && h > 0 ? Math.min(w, h) / Math.max(w, h) : 0;
    if (meanR > 0 && radialVariance / meanR < 0.14 && aspect > 0.72) {
      const circlePts: BoardCanvasPoint[] = [];
      const segments = 36;
      for (let i = 0; i <= segments; i++) {
        const theta = (i / segments) * Math.PI * 2;
        circlePts.push({
          ...first,
          x: cx + meanR * Math.cos(theta),
          y: cy + meanR * Math.sin(theta),
        });
      }
      return { points: circlePts, snappedShape: 'circle' };
    }

    // Rectangle check: points hug bounding box edges
    let edgeMisses = 0;
    const tol = diag * 0.08;
    for (const p of points) {
      const nearEdge =
        Math.abs(p.x - minX) < tol ||
        Math.abs(p.x - maxX) < tol ||
        Math.abs(p.y - minY) < tol ||
        Math.abs(p.y - maxY) < tol;
      if (!nearEdge) edgeMisses++;
    }
    if (edgeMisses / points.length < 0.15) {
      return {
        points: [
          { ...first, x: minX, y: minY },
          { ...first, x: maxX, y: minY },
          { ...first, x: maxX, y: maxY },
          { ...first, x: minX, y: maxY },
          { ...first, x: minX, y: minY },
        ],
        snappedShape: 'rectangle',
      };
    }
  }

  return {
    points: smoothCatmullRom(points),
    snappedShape: 'none',
  };
}
