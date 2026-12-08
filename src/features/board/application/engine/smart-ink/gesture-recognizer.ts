import type { BoardCanvasStroke } from "@/shared/domain";
import { computeStrokeBounds, type Bounds2D } from "../stroke-renderer";
import type { Point2D } from "../viewport-transform";

export interface PendingStrikeState {
  strokeId: string;
  targetIds: string[];
  angleDeg: number;
  timestampMs: number;
}

export type InkGestureResult =
  | {
      type: "delete";
      /** IDs of all strokes to remove (the struck-through word strokes + the strike stroke(s)) */
      removeIds: Set<string>;
    }
  | {
      type: "underline";
      /** Replaced clean, perfectly horizontal uniform underline stroke */
      stroke: BoardCanvasStroke;
    }
  | {
      type: "adjusted_stroke";
      /** Auto-adjusted character stroke (e.g. crisp horizontal base of a serif '1') */
      stroke: BoardCanvasStroke;
    }
  | {
      type: "pending_strike";
      pending: PendingStrikeState;
    }
  | { type: "none" };

function segmentsIntersect(
  a: Point2D,
  b: Point2D,
  c: Point2D,
  d: Point2D,
): boolean {
  const ccw = (p1: Point2D, p2: Point2D, p3: Point2D) =>
    (p3.y - p1.y) * (p2.x - p1.x) > (p2.y - p1.y) * (p3.x - p1.x);
  return ccw(a, c, d) !== ccw(b, c, d) && ccw(a, b, c) !== ccw(a, b, d);
}

function strokeIntersectsStroke(
  a: BoardCanvasStroke,
  b: BoardCanvasStroke,
  boundsA: Bounds2D,
  boundsB: Bounds2D,
): boolean {
  if (
    boundsA.maxX < boundsB.minX ||
    boundsA.minX > boundsB.maxX ||
    boundsA.maxY < boundsB.minY ||
    boundsA.minY > boundsB.maxY
  ) {
    return false;
  }

  const ptsA = a.points;
  const ptsB = b.points;
  if (ptsA.length < 2 || ptsB.length < 2) return false;

  const stepA = Math.max(1, Math.floor(ptsA.length / 36));
  const stepB = Math.max(1, Math.floor(ptsB.length / 36));

  for (let i = 0; i < ptsA.length - 1; i += stepA) {
    const a1 = ptsA[i];
    const a2 = ptsA[Math.min(ptsA.length - 1, i + stepA)];
    for (let j = 0; j < ptsB.length - 1; j += stepB) {
      const b1 = ptsB[j];
      const b2 = ptsB[Math.min(ptsB.length - 1, j + stepB)];
      if (segmentsIntersect(a1, a2, b1, b2)) {
        return true;
      }
    }
  }
  return false;
}

function countSharpReversals(points: Point2D[]): number {
  if (points.length < 6) return 0;

  const coarse: Point2D[] = [points[0]];
  for (let i = 1; i < points.length; i++) {
    const prev = coarse[coarse.length - 1];
    if (Math.hypot(points[i].x - prev.x, points[i].y - prev.y) >= 8) {
      coarse.push(points[i]);
    }
  }
  if (coarse.length < 4) return 0;

  let reversals = 0;
  let prevDx = coarse[1].x - coarse[0].x;
  let prevDy = coarse[1].y - coarse[0].y;

  for (let i = 2; i < coarse.length; i++) {
    const dx = coarse[i].x - coarse[i - 1].x;
    const dy = coarse[i].y - coarse[i - 1].y;
    const l1 = Math.hypot(prevDx, prevDy);
    const l2 = Math.hypot(dx, dy);
    if (l1 > 4 && l2 > 4) {
      const cosA = (prevDx * dx + prevDy * dy) / (l1 * l2);
      if (cosA < -0.55) {
        reversals += 1;
      }
    }
    prevDx = dx;
    prevDy = dy;
  }
  return reversals;
}

function measureLinearity(points: Point2D[]): {
  chord: number;
  pathLen: number;
  maxDev: number;
  angleDeg: number;
} {
  const first = points[0];
  const last = points[points.length - 1];
  const dx = last.x - first.x;
  const dy = last.y - first.y;
  const chord = Math.hypot(dx, dy);

  let pathLen = 0;
  for (let i = 1; i < points.length; i++) {
    pathLen += Math.hypot(
      points[i].x - points[i - 1].x,
      points[i].y - points[i - 1].y,
    );
  }

  let maxDev = 0;
  if (chord > 1e-4) {
    for (const p of points) {
      const d =
        Math.abs(dy * p.x - dx * p.y + last.x * first.y - last.y * first.x) /
        chord;
      if (d > maxDev) maxDev = d;
    }
  }

  const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
  return { chord, pathLen, maxDev, angleDeg };
}

/**
 * Compute minimal angle difference between two line orientations (ignoring direction 180 deg flip).
 */
function lineOrientationDiffDeg(aDeg: number, bDeg: number): number {
  let diff = Math.abs(aDeg - bDeg) % 180;
  if (diff > 90) diff = 180 - diff;
  return diff;
}

function expandToStruckWord(
  directTargets: BoardCanvasStroke[],
  strikeBounds: Bounds2D,
  existingStrokes: BoardCanvasStroke[],
  excludeId: string,
): string[] {
  const result = new Set<string>(directTargets.map((s) => s.id));
  if (directTargets.length === 0) return [];

  let minY = Infinity;
  let maxY = -Infinity;
  for (const t of directTargets) {
    const b = computeStrokeBounds(t);
    if (!b) continue;
    if (b.minY < minY) minY = b.minY;
    if (b.maxY > maxY) maxY = b.maxY;
  }

  for (const s of existingStrokes) {
    if (s.id === excludeId || result.has(s.id)) continue;
    if ((s.kind ?? "freehand") !== "freehand") continue;
    const b = computeStrokeBounds(s);
    if (!b) continue;
    const horizInside =
      b.maxX >= strikeBounds.minX - 4 && b.minX <= strikeBounds.maxX + 4;
    const vertOverlap = Math.min(maxY, b.maxY) - Math.max(minY, b.minY) > 4;
    if (horizInside && vertOverlap) {
      result.add(s.id);
    }
  }

  return Array.from(result);
}

/**
 * Detect if the user just drew the horizontal base foot of a serif digit '1'
 * (short horizontal stroke right at the bottom of a single tall vertical/slanted stem).
 * Returns a cleanly centered, perfectly horizontal base stroke so '1' looks crisp
 * and is NEVER mistaken for an underline.
 */
function tryAdjustDigitOneBase(
  newStroke: BoardCanvasStroke,
  newBounds: Bounds2D,
  chord: number,
  angleDeg: number,
  existingStrokes: BoardCanvasStroke[],
): BoardCanvasStroke | null {
  const isHoriz = Math.abs(angleDeg) <= 18 || Math.abs(angleDeg) >= 162;
  if (!isHoriz || chord < 6 || chord > 38) return null;

  const recent = existingStrokes[existingStrokes.length - 1];
  if (!recent || recent.id === newStroke.id) return null;
  if ((recent.kind ?? "freehand") !== "freehand") return null;

  const stemBounds = computeStrokeBounds(recent);
  if (!stemBounds) return null;
  const stemW = stemBounds.maxX - stemBounds.minX;
  const stemH = stemBounds.maxY - stemBounds.minY;

  // Stem of '1' is taller than it is wide (vertical stroke with optional top flag)
  if (stemH < 14 || stemW > stemH * 0.9) return null;

  const baseY = (newBounds.minY + newBounds.maxY) / 2;
  const baseCenterX = (newBounds.minX + newBounds.maxX) / 2;
  const stemBottomX =
    recent.points[recent.points.length - 1]?.x ??
    (stemBounds.minX + stemBounds.maxX) / 2;

  const nearStemBottomY =
    baseY >= stemBounds.maxY - Math.max(8, stemH * 0.25) &&
    baseY <= stemBounds.maxY + 12;
  const nearStemX = Math.abs(baseCenterX - stemBottomX) <= Math.max(16, chord * 0.7);

  if (!nearStemBottomY || !nearStemX) return null;

  const halfW = Math.max(6, Math.min(18, Math.max(chord * 0.5, stemH * 0.28)));
  const cleanY = stemBounds.maxY - Math.max(1, newStroke.strokeWidth * 0.5);

  return {
    ...newStroke,
    kind: "line",
    penStyle: undefined,
    points: [
      { x: stemBottomX - halfW, y: cleanY },
      { x: stemBottomX + halfW, y: cleanY },
    ],
  };
}

/**
 * Analyze a newly completed freehand stroke for:
 * 1. Serif '1' base auto-adjustment (never confused with underline)
 * 2. Continuous back-and-forth Double-Strike / Scribble-Out -> Delete struck strokes
 * 3. Two consecutive parallel strikes across the same word (horizontal OR vertical) -> Delete
 *    (strictly ignores small multi-stroke symbols like '*', '+', 'x', 't', 'f', '#')
 * 4. Clean horizontal line clearly beneath a word -> Snap to uniform crisp Underline
 */
export function evaluateInkGesture(
  newStroke: BoardCanvasStroke,
  existingStrokes: BoardCanvasStroke[],
  pendingStrike: PendingStrikeState | null,
  nowMs: number,
): InkGestureResult {
  if (
    (newStroke.kind ?? "freehand") !== "freehand" ||
    newStroke.points.length < 4
  ) {
    return { type: "none" };
  }

  const newBounds = computeStrokeBounds(newStroke);
  if (!newBounds) return { type: "none" };
  const newW = newBounds.maxX - newBounds.minX;
  const newH = newBounds.maxY - newBounds.minY;

  const { chord, pathLen, maxDev, angleDeg } = measureLinearity(
    newStroke.points,
  );
  const isStraightStroke =
    chord >= 6 && pathLen / chord < 1.25 && maxDev / chord < 0.16;

  // 0. Check serif '1' base foot FIRST so writing '1' is always crisp and never becomes an underline
  if (isStraightStroke) {
    const adjustedOneBase = tryAdjustDigitOneBase(
      newStroke,
      newBounds,
      chord,
      angleDeg,
      existingStrokes,
    );
    if (adjustedOneBase) {
      return { type: "adjusted_stroke", stroke: adjustedOneBase };
    }
  }

  // Find all existing strokes that this new stroke physically intersects
  const intersected: BoardCanvasStroke[] = [];
  for (const s of existingStrokes) {
    if (s.id === newStroke.id) continue;
    if (pendingStrike && s.id === pendingStrike.strokeId) continue;
    const b = computeStrokeBounds(s);
    if (!b) continue;
    if (strokeIntersectsStroke(newStroke, s, newBounds, b)) {
      intersected.push(s);
    }
  }

  const reversals = countSharpReversals(newStroke.points);

  // 1. Continuous single-stroke Double-Strike / Scribble-Out (back-and-forth across a word)
  if (reversals >= 2 && intersected.length >= 1 && Math.max(newW, newH) >= 32) {
    const wordIds = expandToStruckWord(
      intersected,
      newBounds,
      existingStrokes,
      newStroke.id,
    );
    return {
      type: "delete",
      removeIds: new Set([...wordIds, newStroke.id]),
    };
  }

  // 2. Two consecutive parallel strikes across a word (horizontal === or vertical //)
  // Guard against tiny multi-stroke characters ('*', '+', 'x', 't', 'f', '#'):
  // - Strike must be >= 38px long
  // - Must cross either >= 2 strokes OR a stroke wider than 26px (not a tiny single bullet stem)
  // - Second strike must be roughly parallel to the first strike (within 38 deg) —
  //   which naturally excludes '*' (whose strokes intersect at ~60 deg / 90 deg!)
  const isLongStrike =
    chord >= 38 && pathLen / chord < 1.22 && maxDev / chord < 0.14;

  if (isLongStrike && intersected.length >= 1) {
    const struckBodies = intersected.filter((s) => {
      const b = computeStrokeBounds(s);
      if (!b) return false;
      const h = Math.max(8, b.maxY - b.minY);
      const strikeMidY = (newBounds.minY + newBounds.maxY) / 2;
      const isHoriz = Math.abs(angleDeg) < 25 || Math.abs(angleDeg) > 155;
      if (isHoriz && strikeMidY > b.maxY - h * 0.15) {
        return false;
      }
      return true;
    });

    if (struckBodies.length >= 1) {
      const struckIds = expandToStruckWord(
        struckBodies,
        newBounds,
        existingStrokes,
        newStroke.id,
      );

      // Compute combined width of struck target to prevent deleting a tiny single symbol like '*' or '+'
      let tMinX = Infinity;
      let tMaxX = -Infinity;
      for (const s of struckBodies) {
        const b = computeStrokeBounds(s);
        if (!b) continue;
        if (b.minX < tMinX) tMinX = b.minX;
        if (b.maxX > tMaxX) tMaxX = b.maxX;
      }
      const targetSpanW = Number.isFinite(tMinX) ? tMaxX - tMinX : 0;
      const isSubstantialTarget = struckIds.length >= 2 || targetSpanW >= 26;

      if (isSubstantialTarget) {
        if (
          pendingStrike &&
          nowMs - pendingStrike.timestampMs <= 1800 &&
          lineOrientationDiffDeg(angleDeg, pendingStrike.angleDeg) <= 38 &&
          struckIds.some((id) => pendingStrike.targetIds.includes(id))
        ) {
          return {
            type: "delete",
            removeIds: new Set([
              ...pendingStrike.targetIds,
              ...struckIds,
              pendingStrike.strokeId,
              newStroke.id,
            ]),
          };
        }

        return {
          type: "pending_strike",
          pending: {
            strokeId: newStroke.id,
            targetIds: struckIds,
            angleDeg,
            timestampMs: nowMs,
          },
        };
      }
    }
  }

  // 3. Smart Underline Detection:
  // A clean horizontal line (>= 44px) clearly BELOW a word (>= 2 strokes OR >= 38px text span),
  // never triggered by a single narrow digit like '1'.
  const isHorizontal = Math.abs(angleDeg) <= 13 || Math.abs(angleDeg) >= 167;
  if (
    isStraightStroke &&
    isHorizontal &&
    reversals === 0 &&
    chord >= 44 &&
    intersected.length === 0
  ) {
    const lineY = (newBounds.minY + newBounds.maxY) / 2;
    const lineMinX = newBounds.minX;
    const lineMaxX = newBounds.maxX;

    let coveredSpan = 0;
    let lowestTextBottom = -Infinity;
    let matchedCount = 0;

    for (const s of existingStrokes) {
      if (s.id === newStroke.id) continue;
      if ((s.kind ?? "freehand") !== "freehand") continue;
      const b = computeStrokeBounds(s);
      if (!b) continue;
      const gapBelow = lineY - b.maxY;
      const horizOverlap =
        Math.min(lineMaxX, b.maxX) - Math.max(lineMinX, b.minX);
      if (gapBelow >= 1 && gapBelow <= 28 && horizOverlap > 2) {
        coveredSpan += horizOverlap;
        if (b.maxY > lowestTextBottom) lowestTextBottom = b.maxY;
        matchedCount += 1;
      }
    }

    if (
      (matchedCount >= 2 || coveredSpan >= 38) &&
      coveredSpan >= Math.min(26, newW * 0.35)
    ) {
      const snappedY = Number.isFinite(lowestTextBottom)
        ? Math.max(lowestTextBottom + 5, lineY)
        : lineY;
      return {
        type: "underline",
        stroke: {
          ...newStroke,
          kind: "line",
          penStyle: undefined,
          strokeWidth: Math.max(2, Math.min(3, newStroke.strokeWidth)),
          points: [
            { x: lineMinX, y: snappedY },
            { x: lineMaxX, y: snappedY },
          ],
        },
      };
    }
  }

  return { type: "none" };
}
