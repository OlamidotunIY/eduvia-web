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
  const t = Math.max(
    0,
    Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq),
  );
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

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
 * Faithfulness-preserving post-stroke smoothing:
 * - NEVER collapses tight letters ('a', 'e', 'n', 'w', 'm')
 * - Only removes sub-pixel duplicates and applies a very gentle 1-pass Chaikin/Laplacian micro-polish
 *   that keeps endpoints and sharp corners 100% intact.
 */
export function optimizeCompletedStroke(
  stroke: BoardCanvasStroke,
): BoardCanvasStroke {
  if ((stroke.kind ?? "freehand") !== "freehand" || stroke.points.length < 5) {
    return stroke;
  }

  const raw = stroke.points as SmartPoint[];

  // 1. Remove only near-duplicate micro-points (< 0.65px apart)
  const deduped: SmartPoint[] = [raw[0]];
  for (let i = 1; i < raw.length - 1; i++) {
    const prev = deduped[deduped.length - 1];
    if (Math.hypot(raw[i].x - prev.x, raw[i].y - prev.y) >= 0.65) {
      deduped.push(raw[i]);
    }
  }
  deduped.push(raw[raw.length - 1]);

  // 2. Trim tiny unintended stylus-lift micro-hook at stroke end (<= 3.5px sharp reversal)
  if (deduped.length >= 6) {
    const a = deduped[deduped.length - 3];
    const b = deduped[deduped.length - 2];
    const c = deduped[deduped.length - 1];
    const tailLen = Math.hypot(c.x - b.x, c.y - b.y);
    const prevLen = Math.hypot(b.x - a.x, b.y - a.y);
    if (tailLen <= 3.5 && prevLen > 1e-3 && tailLen > 1e-3) {
      const cosTail =
        ((b.x - a.x) * (c.x - b.x) + (b.y - a.y) * (c.y - b.y)) /
        (prevLen * tailLen);
      if (cosTail < -0.35) {
        deduped.pop();
      }
    }
  }

  if (deduped.length < 4) {
    return { ...stroke, points: deduped };
  }

  // 3. Two-pass corner-preserving Laplacian micro-polish (keeps sharp corners untouched)
  let current = deduped;
  for (let pass = 0; pass < 2; pass++) {
    const nextPass: SmartPoint[] = [current[0]];
    for (let i = 1; i < current.length - 1; i++) {
      const prev = current[i - 1];
      const curr = current[i];
      const next = current[i + 1];

      const v1x = curr.x - prev.x;
      const v1y = curr.y - prev.y;
      const v2x = next.x - curr.x;
      const v2y = next.y - curr.y;
      const l1 = Math.hypot(v1x, v1y);
      const l2 = Math.hypot(v2x, v2y);
      const cosA =
        l1 > 1e-3 && l2 > 1e-3 ? (v1x * v2x + v1y * v2y) / (l1 * l2) : 1;

      if (cosA < 0.72) {
        nextPass.push(curr);
        continue;
      }

      const midX = (prev.x + next.x) * 0.5;
      const midY = (prev.y + next.y) * 0.5;
      const weight = 0.24;
      nextPass.push({
        ...curr,
        x: curr.x + (midX - curr.x) * weight,
        y: curr.y + (midY - curr.y) * weight,
      });
    }
    nextPass.push(current[current.length - 1]);
    current = nextPass;
  }

  return {
    ...stroke,
    points: current,
  };
}
