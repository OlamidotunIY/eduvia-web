import type { BoardStrokeKind } from "@/shared/domain";
import type { Point2D } from "../viewport-transform";

export interface RecognizedSmartShape {
  kind: Exclude<BoardStrokeKind, "freehand" | "text">;
  points: Point2D[];
  confidence: number;
  /** Set when a snapped triangle has a detected 90-degree corner */
  rightAngleVertexIndex?: number;
  /** True when an ellipse is a near-perfect circle */
  isCircle?: boolean;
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

function polygonArea(pts: Point2D[]): number {
  let area = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    area += a.x * b.y - b.x * a.y;
  }
  return Math.abs(area) * 0.5;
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
      const np = {
        x: prev.x + t * (curr.x - prev.x),
        y: prev.y + t * (curr.y - prev.y),
      };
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
 * Clean up a 3-vertex triangle while preserving its EXACT drawn orientation
 * (right-angled facing left/right/up/down, isosceles, equilateral, or scalene).
 */
function regularizeTriangleVertices(
  rawVerts: [Point2D, Point2D, Point2D],
): { verts: Point2D[]; rightAngleVertexIndex?: number } {
  const verts = rawVerts.map((v) => ({ x: v.x, y: v.y }));

  // 1. Snap nearly horizontal or vertical edges cleanly
  for (let i = 0; i < 3; i++) {
    const a = verts[i];
    const b = verts[(i + 1) % 3];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const angleDeg = Math.abs((Math.atan2(dy, dx) * 180) / Math.PI);
    if (angleDeg < 8 || angleDeg > 172) {
      const avgY = (a.y + b.y) / 2;
      a.y = avgY;
      b.y = avgY;
    } else if (Math.abs(angleDeg - 90) < 8) {
      const avgX = (a.x + b.x) / 2;
      a.x = avgX;
      b.x = avgX;
    }
  }

  // 2. If any corner is close to 90 deg (within 15 deg), enforce a crisp 90 deg right angle
  let rightAngleVertexIndex: number | undefined;
  for (let i = 0; i < 3; i++) {
    const prev = verts[(i + 2) % 3];
    const curr = verts[i];
    const next = verts[(i + 1) % 3];
    const v1x = prev.x - curr.x;
    const v1y = prev.y - curr.y;
    const v2x = next.x - curr.x;
    const v2y = next.y - curr.y;
    const l1 = Math.hypot(v1x, v1y);
    const l2 = Math.hypot(v2x, v2y);
    if (l1 < 8 || l2 < 8) continue;
    const cosA = (v1x * v2x + v1y * v2y) / (l1 * l2);
    const deg = (Math.acos(Math.max(-1, Math.min(1, cosA))) * 180) / Math.PI;
    if (Math.abs(deg - 90) <= 15) {
      const ux = v1x / l1;
      const uy = v1y / l1;
      const perpX = -uy;
      const perpY = ux;
      const proj = v2x * perpX + v2y * perpY;
      next.x = curr.x + perpX * proj;
      next.y = curr.y + perpY * proj;
      rightAngleVertexIndex = i;
      break;
    }
  }

  return { verts, rightAngleVertexIndex };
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

  // Drop collinear false corners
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

function hasSelfIntersection(pts: Point2D[]): boolean {
  if (pts.length < 6) return false;
  const ccw = (a: Point2D, b: Point2D, c: Point2D) =>
    (c.y - a.y) * (b.x - a.x) > (b.y - a.y) * (c.x - a.x);
  const segsCross = (a: Point2D, b: Point2D, c: Point2D, d: Point2D) =>
    ccw(a, c, d) !== ccw(b, c, d) && ccw(a, b, c) !== ccw(a, b, d);

  for (let i = 0; i < pts.length - 3; i++) {
    for (let j = i + 2; j < pts.length - 1; j++) {
      // Ignore endpoint closure (first segment meeting last segment)
      if (i === 0 && j >= pts.length - 3) continue;
      if (segsCross(pts[i], pts[i + 1], pts[j], pts[j + 1])) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Measure average perpendicular deviation of resampled points from the straight edges
 * connecting detected polygon corners. Rejects curvy letters like '3', 'α', '∞' from
 * ever being misclassified as pentagons, triangles, or rectangles.
 */
function meanPolygonEdgeError(resampled: Point2D[], cornerIdxs: number[]): number {
  let totalErr = 0;
  let count = 0;
  for (let k = 0; k < cornerIdxs.length - 1; k++) {
    const start = cornerIdxs[k];
    const end = cornerIdxs[k + 1];
    const a = resampled[start];
    const b = resampled[end];
    for (let i = start + 1; i < end; i++) {
      totalErr += perpDistToLine(resampled[i], a, b);
      count += 1;
    }
  }
  return count > 0 ? totalErr / count : 0;
}

/**
 * Layer 2 Smart Shape Recognizer:
 * - Strictly requires closed, non-self-intersecting paths for shapes (so '3', 'α', '∞', '{' NEVER become polygons!)
 * - Verifies straight-edge fidelity for triangles, rectangles, diamonds, pentagons, hexagons
 * - Preserves exact triangle geometry (right-angle in any orientation, isosceles, scalene)
 */
export function recognizeSmartShape(
  rawPoints: Point2D[],
): RecognizedSmartShape | null {
  if (rawPoints.length < 6) return null;

  const bounds = getBounds(rawPoints);
  if (bounds.diag < 34) return null;

  const totalLen = polylineLength(rawPoints);
  if (totalLen < 34) return null;

  const first = rawPoints[0];
  const last = rawPoints[rawPoints.length - 1];
  const chord = Math.hypot(last.x - first.x, last.y - first.y);

  // 1. Straight Line
  if (chord > 28 && totalLen / chord < 1.14) {
    let maxDev = 0;
    for (const pt of rawPoints) {
      const d = perpDistToLine(pt, first, last);
      if (d > maxDev) maxDev = d;
    }
    if (maxDev / chord < 0.08) {
      return {
        kind: "line",
        points: snapLineEndpoints(first, last),
        confidence: 1 - maxDev / chord,
      };
    }
  }

  // Closed-shape checks: must genuinely close (end gap <= 24% of diag)
  const isClosed = chord < Math.min(26, bounds.diag * 0.24);
  if (!isClosed) return null;

  const spacing = Math.max(4, bounds.diag / 40);
  const resampled = resamplePolyline(rawPoints, spacing);

  // Self-intersecting strokes ('α', '∞', figure-8s) are NEVER geometric polygons or circles!
  if (hasSelfIntersection(resampled)) return null;

  const cornerIdxs = findShortStrawCorners(resampled);
  const vertexCount = Math.max(0, cornerIdxs.length - 1);
  const edgeErrRatio = meanPolygonEdgeError(resampled, cornerIdxs) / bounds.diag;

  const bboxArea = Math.max(1, bounds.w * bounds.h);
  const fillRatio = polygonArea(resampled) / bboxArea;
  const aspect =
    Math.max(bounds.w, bounds.h) / Math.max(1, Math.min(bounds.w, bounds.h));
  const cx = (bounds.minX + bounds.maxX) / 2;
  const cy = (bounds.minY + bounds.maxY) / 2;

  // 2. Triangles (3 clear corners + straight sides)
  if (vertexCount === 3 && edgeErrRatio < 0.065) {
    const v0 = resampled[cornerIdxs[0]];
    const v1 = resampled[cornerIdxs[1]];
    const v2 = resampled[cornerIdxs[2]];
    const { verts: snappedVerts, rightAngleVertexIndex } =
      regularizeTriangleVertices([v0, v1, v2]);
    return {
      kind: "polygon",
      points: snappedVerts,
      confidence: 0.9,
      rightAngleVertexIndex,
    };
  }

  // 3. Rectangles / Squares / Diamonds (4 corners with straight edges OR high rectangular fill)
  if ((vertexCount === 4 && edgeErrRatio < 0.07) || fillRatio > 0.85) {
    if (vertexCount === 4) {
      const verts = cornerIdxs.slice(0, 4).map((idx) => resampled[idx]);
      let diamondScore = 0;
      for (const v of verts) {
        const nearMidX = Math.abs(v.x - cx) < bounds.w * 0.22;
        const nearMidY = Math.abs(v.y - cy) < bounds.h * 0.22;
        if (nearMidX || nearMidY) diamondScore += 1;
      }
      if (diamondScore >= 3 && fillRatio < 0.68) {
        return {
          kind: "diamond",
          points: [
            { x: bounds.minX, y: bounds.minY },
            { x: bounds.maxX, y: bounds.maxY },
          ],
          confidence: 0.86,
        };
      }
    }

    if (fillRatio >= 0.78) {
      if (aspect < 1.15) {
        const side = (bounds.w + bounds.h) / 2;
        return {
          kind: "rect",
          points: [
            { x: cx - side / 2, y: cy - side / 2 },
            { x: cx + side / 2, y: cy + side / 2 },
          ],
          confidence: 0.92,
        };
      }
      return {
        kind: "rect",
        points: [
          { x: bounds.minX, y: bounds.minY },
          { x: bounds.maxX, y: bounds.maxY },
        ],
        confidence: 0.92,
      };
    }
  }

  // 4. Circle / Ellipse via Taubin fit + strict normalized ellipse RMS
  const circleFit = fitCircleTaubin(resampled);
  if (circleFit && circleFit.rmsRatio < 0.105 && aspect < 1.24) {
    return {
      kind: "ellipse",
      points: [
        { x: circleFit.cx - circleFit.r, y: circleFit.cy - circleFit.r },
        { x: circleFit.cx + circleFit.r, y: circleFit.cy + circleFit.r },
      ],
      confidence: 1 - circleFit.rmsRatio,
      isCircle: true,
    };
  }

  if (bounds.w > 18 && bounds.h > 18) {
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
    if (ellipseRms < 0.095) {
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

  // 5. Higher polygons (Pentagon / Hexagon) ONLY when edges are genuinely straight
  if (vertexCount === 5 && edgeErrRatio < 0.05) {
    return {
      kind: "pentagon",
      points: [
        { x: bounds.minX, y: bounds.minY },
        { x: bounds.maxX, y: bounds.maxY },
      ],
      confidence: 0.85,
    };
  }

  if (vertexCount === 6 && edgeErrRatio < 0.05) {
    return {
      kind: "hexagon",
      points: [
        { x: bounds.minX, y: bounds.minY },
        { x: bounds.maxX, y: bounds.maxY },
      ],
      confidence: 0.85,
    };
  }

  return null;
}
