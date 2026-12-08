import type { BoardCanvasStroke } from "@/shared/domain";

export interface SmartPoint {
  x: number;
  y: number;
  pressure?: number;
}

function perpDistance(p: SmartPoint, a: SmartPoint, b: SmartPoint): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-6) return Math.hypot(p.x - a.x, p.y - a.y);
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

/**
 * Ramer–Douglas–Peucker polyline simplification (preserves sharp corners while stripping micro-jitter).
 */
export function simplifyRdp(points: SmartPoint[], epsilon: number): SmartPoint[] {
  if (points.length <= 2) return points;

  let maxDist = 0;
  let splitIdx = 0;
  const first = points[0];
  const last = points[points.length - 1];

  for (let i = 1; i < points.length - 1; i++) {
    const d = perpDistance(points[i], first, last);
    if (d > maxDist) {
      maxDist = d;
      splitIdx = i;
    }
  }

  if (maxDist > epsilon) {
    const left = simplifyRdp(points.slice(0, splitIdx + 1), epsilon);
    const right = simplifyRdp(points.slice(splitIdx), epsilon);
    return [...left.slice(0, -1), ...right];
  }

  return [first, last];
}

/**
 * Centripetal Catmull–Rom spline interpolation (alpha = 0.5).
 * Mathematically guaranteed not to produce cusps or self-intersecting loops.
 */
function catmullRomPoint(
  p0: SmartPoint,
  p1: SmartPoint,
  p2: SmartPoint,
  p3: SmartPoint,
  t: number,
): SmartPoint {
  const alpha = 0.5;
  const dist = (a: SmartPoint, b: SmartPoint) =>
    Math.max(1e-4, Math.hypot(b.x - a.x, b.y - a.y));

  const t0 = 0;
  const t1 = t0 + Math.pow(dist(p0, p1), alpha);
  const t2 = t1 + Math.pow(dist(p1, p2), alpha);
  const t3 = t2 + Math.pow(dist(p2, p3), alpha);

  const u = t1 + t * (t2 - t1);

  const lerpCoord = (
    v0: number,
    v1: number,
    v2: number,
    v3: number,
  ): number => {
    const A1 = ((t1 - u) / (t1 - t0)) * v0 + ((u - t0) / (t1 - t0)) * v1;
    const A2 = ((t2 - u) / (t2 - t1)) * v1 + ((u - t1) / (t2 - t1)) * v2;
    const A3 = ((t3 - u) / (t3 - t2)) * v2 + ((u - t2) / (t3 - t2)) * v3;

    const B1 = ((t2 - u) / (t2 - t0)) * A1 + ((u - t0) / (t2 - t0)) * A2;
    const B2 = ((t3 - u) / (t3 - t1)) * A2 + ((u - t1) / (t3 - t1)) * A3;

    return ((t2 - u) / (t2 - t1)) * B1 + ((u - t1) / (t2 - t1)) * B2;
  };

  const x = lerpCoord(p0.x, p1.x, p2.x, p3.x);
  const y = lerpCoord(p0.y, p1.y, p2.y, p3.y);

  if (p1.pressure !== undefined && p2.pressure !== undefined) {
    return { x, y, pressure: p1.pressure + (p2.pressure - p1.pressure) * t };
  }
  return { x, y };
}

/**
 * Post-stroke Smart Ink curve optimization:
 * 1. Light RDP simplification to remove digitizer micro-kinks while keeping crisp letter corners
 * 2. Centripetal Catmull–Rom smoothing on curved segments
 */
export function optimizeCompletedStroke(
  stroke: BoardCanvasStroke,
): BoardCanvasStroke {
  if ((stroke.kind ?? "freehand") !== "freehand" || stroke.points.length < 4) {
    return stroke;
  }

  const raw = stroke.points as SmartPoint[];
  const epsilon = Math.max(0.65, Math.min(1.6, stroke.strokeWidth * 0.28));
  const simplified = simplifyRdp(raw, epsilon);
  if (simplified.length < 3) {
    return { ...stroke, points: simplified };
  }

  const smooth: SmartPoint[] = [simplified[0]];
  for (let i = 0; i < simplified.length - 1; i++) {
    const p0 = simplified[Math.max(0, i - 1)];
    const p1 = simplified[i];
    const p2 = simplified[i + 1];
    const p3 = simplified[Math.min(simplified.length - 1, i + 2)];

    const segLen = Math.hypot(p2.x - p1.x, p2.y - p1.y);
    // Detect sharp corners (keep crisp angles like 'M', '4', 'V' sharp instead of rounding them out)
    const v1x = p1.x - p0.x;
    const v1y = p1.y - p0.y;
    const v2x = p2.x - p1.x;
    const v2y = p2.y - p1.y;
    const len1 = Math.hypot(v1x, v1y);
    const len2 = Math.hypot(v2x, v2y);
    const cosAngle =
      len1 > 1e-3 && len2 > 1e-3 ? (v1x * v2x + v1y * v2y) / (len1 * len2) : 1;

    if (segLen < 3 || cosAngle < 0.2) {
      smooth.push(p2);
      continue;
    }

    const subdivisions = Math.min(5, Math.max(2, Math.ceil(segLen / 7)));
    for (let s = 1; s <= subdivisions; s++) {
      smooth.push(catmullRomPoint(p0, p1, p2, p3, s / subdivisions));
    }
  }

  return {
    ...stroke,
    points: smooth,
  };
}
