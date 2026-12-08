import type { BoardStrokeKind } from "@/shared/domain";
import type { Point2D } from "../viewport-transform";

export interface RecognizedSmartShape {
  kind: Exclude<BoardStrokeKind, "freehand" | "text">;
  points: [Point2D, Point2D];
  confidence: number;
}

function polylineLength(pts: Point2D[]): number {
  let len = 0;
  for (let i = 1; i < pts.length; i++) {
    len += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  }
  return len;
}

function getBounds(pts: Point2D[]) {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of pts) {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  }
  return {
    minX,
    minY,
    maxX,
    maxY,
    w: maxX - minX,
    h: maxY - minY,
    diag: Math.hypot(maxX - minX, maxY - minY),
  };
}

function resamplePolyline(pts: Point2D[], spacing: number): Point2D[] {
  if (pts.length < 2 || spacing <= 0) return pts;
  const out: Point2D[] = [{ x: pts[0].x, y: pts[0].y }];
  let acc = 0;
  let prev = pts[0];

  for (let i = 1; i < pts.length; i++) {
    const curr = pts[i];
    let d = Math.hypot(curr.x - prev.x, curr.y - prev.y);
    while (acc + d >= spacing && d > 1e-6) {
      const t = (spacing - acc) / d;
      const nx = prev.x + t * (curr.x - prev.x);
      const ny = prev.y + t * (curr.y - prev.y);
      const np = { x: nx, y: ny };
      out.push(np);
      prev = np;
      d = Math.hypot(curr.x - prev.x, curr.y - prev.y);
      acc = 0;
    }
    acc += d;
    prev = curr;
  }
  const last = pts[pts.length - 1];
  const tail = out[out.length - 1];
  if (Math.hypot(last.x - tail.x, last.y - tail.y) > spacing * 0.35) {
    out.push({ x: last.x, y: last.y });
  }
  return out;
}

function perpDistToLine(p: Point2D, a: Point2D, b: Point2D): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy);
  if (len < 1e-6) return Math.hypot(p.x - a.x, p.y - a.y);
  return Math.abs(dy * p.x - dx * p.y + b.x * a.y - b.y * a.x) / len;
}

function snapLineEndpoints(start: Point2D, end: Point2D): [Point2D, Point2D] {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const len = Math.hypot(dx, dy);
  const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
  const snapTargets = [0, 45, 90, 135, 180, -45, -90, -135, -180];
  for (const target of snapTargets) {
    if (Math.abs(angleDeg - target) <= 6) {
      const rad = (target * Math.PI) / 180;
      return [
        { x: start.x, y: start.y },
        { x: start.x + Math.cos(rad) * len, y: start.y + Math.sin(rad) * len },
      ];
    }
  }
  return [
    { x: start.x, y: start.y },
    { x: end.x, y: end.y },
  ];
}

/**
 * Taubin Algebraic Circle Fit (1991) — closed-form, unbiased circle fit.
 */
function fitCircleTaubin(pts: Point2D[]): {
  cx: number;
  cy: number;
  r: number;
  rmsRatio: number;
} | null {
  const n = pts.length;
  if (n < 6) return null;

  let meanX = 0;
  let meanY = 0;
  for (const p of pts) {
    meanX += p.x;
    meanY += p.y;
  }
  meanX /= n;
  meanY /= n;

  let mxx = 0;
  let myy = 0;
  let mxy = 0;
  let mxz = 0;
  let myz = 0;
  let mzz = 0;

  for (const p of pts) {
    const xi = p.x - meanX;
    const yi = p.y - meanY;
    const zi = xi * xi + yi * yi;
    mxy += xi * yi;
    mxx += xi * xi;
    myy += yi * yi;
    mxz += xi * zi;
    myz += yi * zi;
    mzz += zi * zi;
  }

  mxx /= n;
  myy /= n;
  mxy /= n;
  mxz /= n;
  myz /= n;
  mzz /= n;

  const mz = mxx + myy;
  const covXY = mxx * myy - mxy * mxy;
  const varZ = mzz - mz * mz;
  const a3 = 4 * mz;
  const a2 = -3 * mz * mz - mzz;
  const a1 = varZ * mz + 4 * covXY * mz - mxz * mxz - myz * myz;
  const a0 =
    mxz * (mxz * myy - myz * mxy) +
    myz * (myz * mxx - mxz * mxy) -
    varZ * covXY;
  const a22 = a2 + a2;
  const a33 = a3 + a3 + a3;

  let x = 0;
  let y = a0;
  for (let iter = 0; iter < 20; iter++) {
    const dy = a1 + x * (a22 + a33 * x);
    if (Math.abs(dy) < 1e-12) break;
    const xNew = x - y / dy;
    if (!Number.isFinite(xNew) || Math.abs(xNew - x) < 1e-9) {
      x = xNew;
      break;
    }
    x = xNew;
    y = a0 + x * (a1 + x * (a2 + x * a3));
  }

  const det = x * x - x * mz + covXY;
  if (Math.abs(det) < 1e-9) return null;

  const xCenter = (mxz * (myy - x) - myz * mxy) / (2 * det);
  const yCenter = (myz * (mxx - x) - mxz * mxy) / (2 * det);
  const rSq = xCenter * xCenter + yCenter * yCenter + mz;
  if (rSq <= 0 || !Number.isFinite(rSq)) return null;

  const r = Math.sqrt(rSq);
  const cx = xCenter + meanX;
  const cy = yCenter + meanY;

  let sumSq = 0;
  for (const p of pts) {
    const err = Math.hypot(p.x - cx, p.y - cy) - r;
    sumSq += err * err;
  }
  const rmsRatio = Math.sqrt(sumSq / n) / Math.max(1, r);

  return { cx, cy, r, rmsRatio };
}

/**
 * ShortStraw Corner Finder (Wolin, Eoff & Hammond, SBIM 2008).
 * Finds true geometric vertices along a resampled hand-drawn polyline.
 */
function findShortStrawCorners(resampled: Point2D[]): number[] {
  const n = resampled.length;
  if (n < 8) return [0, n - 1];

  const w = 3;
  const straws: number[] = new Array(n).fill(0);
  for (let i = w; i < n - w; i++) {
    straws[i] = Math.hypot(
      resampled[i + w].x - resampled[i - w].x,
      resampled[i + w].y - resampled[i - w].y,
    );
  }

  const validStraws = straws.slice(w, n - w).sort((a, b) => a - b);
  const median = validStraws[Math.floor(validStraws.length / 2)] ?? 0;
  const threshold = median * 0.94;

  const corners: number[] = [0];
  let i = w;
  while (i < n - w) {
    if (straws[i] < threshold) {
      let localMin = Infinity;
      let localMinIdx = i;
      while (i < n - w && straws[i] < threshold) {
        if (straws[i] < localMin) {
          localMin = straws[i];
          localMinIdx = i;
        }
        i += 1;
      }
      corners.push(localMinIdx);
    } else {
      i += 1;
    }
  }
  corners.push(n - 1);

  // Post-process: drop collinear false corners
  const filtered: number[] = [corners[0]];
  for (let k = 1; k < corners.length - 1; k++) {
    const prev = resampled[filtered[filtered.length - 1]];
    const curr = resampled[corners[k]];
    const next = resampled[corners[k + 1]];
    const direct = Math.hypot(next.x - prev.x, next.y - prev.y);
    const via =
      Math.hypot(curr.x - prev.x, curr.y - prev.y) +
      Math.hypot(next.x - curr.x, next.y - curr.y);
    if (via > 1e-4 && direct / via < 0.94) {
      filtered.push(corners[k]);
    }
  }
  filtered.push(corners[corners.length - 1]);
  return filtered;
}

/**
 * Layer 2 Smart Shape Recognizer:
 * Classifies a freehand stroke (typically on Draw-and-Hold) into:
 * Line, Circle, Ellipse, Triangle, Rectangle/Square, Diamond, Pentagon, or Hexagon.
 */
export function recognizeSmartShape(
  rawPoints: Point2D[],
): RecognizedSmartShape | null {
  if (rawPoints.length < 6) return null;

  const bounds = getBounds(rawPoints);
  if (bounds.diag < 28) return null;

  const totalLen = polylineLength(rawPoints);
  if (totalLen < 28) return null;

  const first = rawPoints[0];
  const last = rawPoints[rawPoints.length - 1];
  const chord = Math.hypot(last.x - first.x, last.y - first.y);

  // 1. Straight Line check (Total deviation + path-to-chord ratio)
  if (chord > 24 && totalLen / chord < 1.15) {
    let maxDev = 0;
    for (const pt of rawPoints) {
      const d = perpDistToLine(pt, first, last);
      if (d > maxDev) maxDev = d;
    }
    if (maxDev / chord < 0.085) {
      return {
        kind: "line",
        points: snapLineEndpoints(first, last),
        confidence: 1 - maxDev / chord,
      };
    }
  }

  // Closed-shape checks require endpoints to be reasonably close
  const isClosed = chord < Math.max(36, bounds.diag * 0.36);
  if (!isClosed) return null;

  const spacing = Math.max(4, bounds.diag / 40);
  const resampled = resamplePolyline(rawPoints, spacing);

  // 2. Circle / Ellipse check via Taubin fit + normalized ellipse residual
  const circleFit = fitCircleTaubin(resampled);
  const aspect =
    Math.max(bounds.w, bounds.h) / Math.max(1, Math.min(bounds.w, bounds.h));

  if (circleFit && circleFit.rmsRatio < 0.14 && aspect < 1.28) {
    return {
      kind: "ellipse",
      points: [
        { x: circleFit.cx - circleFit.r, y: circleFit.cy - circleFit.r },
        { x: circleFit.cx + circleFit.r, y: circleFit.cy + circleFit.r },
      ],
      confidence: 1 - circleFit.rmsRatio,
    };
  }

  // Check elongated ellipse fit against bounding box center/radii
  if (bounds.w > 18 && bounds.h > 18) {
    const cx = (bounds.minX + bounds.maxX) / 2;
    const cy = (bounds.minY + bounds.maxY) / 2;
    const rx = bounds.w / 2;
    const ry = bounds.h / 2;
    let sumSq = 0;
    for (const p of resampled) {
      const nx = (p.x - cx) / rx;
      const ny = (p.y - cy) / ry;
      const err = Math.hypot(nx, ny) - 1;
      sumSq += err * err;
    }
    const ellipseRms = Math.sqrt(sumSq / resampled.length);
    if (ellipseRms < 0.15) {
      return {
        kind: "ellipse",
        points: [
          { x: bounds.minX, y: bounds.minY },
          { x: bounds.maxX, y: bounds.maxY },
        ],
        confidence: 1 - ellipseRms,
      };
    }
  }

  // 3. Polygon classification via ShortStraw corners
  const cornerIdxs = findShortStrawCorners(resampled);
  // Since the shape is closed, first & last corner represent the same vertex
  const vertexCount = Math.max(0, cornerIdxs.length - 1);

  if (vertexCount === 3) {
    return {
      kind: "triangle",
      points: [
        { x: bounds.minX, y: bounds.minY },
        { x: bounds.maxX, y: bounds.maxY },
      ],
      confidence: 0.88,
    };
  }

  if (vertexCount === 4) {
    // Distinguish Diamond vs Rectangle: check if vertices sit near midpoints of bounding-box edges
    const verts = cornerIdxs.slice(0, 4).map((idx) => resampled[idx]);
    const cx = (bounds.minX + bounds.maxX) / 2;
    const cy = (bounds.minY + bounds.maxY) / 2;
    let diamondScore = 0;
    for (const v of verts) {
      const nearMidX = Math.abs(v.x - cx) < bounds.w * 0.22;
      const nearMidY = Math.abs(v.y - cy) < bounds.h * 0.22;
      if (nearMidX || nearMidY) diamondScore += 1;
    }
    if (diamondScore >= 3) {
      return {
        kind: "diamond",
        points: [
          { x: bounds.minX, y: bounds.minY },
          { x: bounds.maxX, y: bounds.maxY },
        ],
        confidence: 0.85,
      };
    }

    // Snap near-square rectangles to an exact square
    if (aspect < 1.16) {
      const side = (bounds.w + bounds.h) / 2;
      return {
        kind: "rect",
        points: [
          { x: cx - side / 2, y: cy - side / 2 },
          { x: cx + side / 2, y: cy + side / 2 },
        ],
        confidence: 0.9,
      };
    }

    return {
      kind: "rect",
      points: [
        { x: bounds.minX, y: bounds.minY },
        { x: bounds.maxX, y: bounds.maxY },
      ],
      confidence: 0.9,
    };
  }

  if (vertexCount === 5) {
    return {
      kind: "pentagon",
      points: [
        { x: bounds.minX, y: bounds.minY },
        { x: bounds.maxX, y: bounds.maxY },
      ],
      confidence: 0.82,
    };
  }

  if (vertexCount === 6) {
    return {
      kind: "hexagon",
      points: [
        { x: bounds.minX, y: bounds.minY },
        { x: bounds.maxX, y: bounds.maxY },
      ],
      confidence: 0.82,
    };
  }

  return null;
}
