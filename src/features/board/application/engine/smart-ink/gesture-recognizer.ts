import type { BoardCanvasStroke } from "@/shared/domain";
import { computeStrokeBounds, type Bounds2D } from "../stroke-renderer";
import type { Point2D } from "../viewport-transform";

export interface PendingStrikeState {
  strokeId: string;
  targetIds: string[];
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
      type: "pending_strike";
      pending: PendingStrikeState;
    }
  | { type: "none" };

function segmentsIntersect(a: Point2D, b: Point2D, c: Point2D, d: Point2D): boolean {
  const ccw = (p1: Point2D, p2: Point2D, p3: Point2D) =>
    (p3.y - p1.y) * (p2.x - p1.x) > (p2.y - p1.y) * (p3.x - p1.x);
  return (
    ccw(a, c, d) !== ccw(b, c, d) && ccw(a, b, c) !== ccw(a, b, d)
  );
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

  // Sample dense strokes for fast exact segment intersection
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

/**
 * Count sharp direction reversals (~130+ deg turns) in a freehand stroke
 * to detect a continuous back-and-forth double strike / scribble-out.
 */
function countSharpReversals(points: Point2D[]): number {
  if (points.length < 6) return 0;

  // Subsample to ~8px stride so micro-jitter never counts as a reversal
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
      const d = Math.abs(dy * p.x - dx * p.y + last.x * first.y - last.y * first.x) / chord;
      if (d > maxDev) maxDev = d;
    }
  }

  const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
  return { chord, pathLen, maxDev, angleDeg };
}

/**
 * Expand a set of directly struck strokes to include neighboring strokes of the same word
 * that lie inside the strike's horizontal/vertical span on the same text line.
 */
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
    const vertOverlap =
      Math.min(maxY, b.maxY) - Math.max(minY, b.minY) > 4;
    if (horizInside && vertOverlap) {
      result.add(s.id);
    }
  }

  return Array.from(result);
}

/**
 * Analyze a newly completed freehand stroke for:
 * 1. Continuous back-and-forth Double-Strike / Scribble-through -> Delete struck strokes
 * 2. Two consecutive quick strikes across the same strokes (horizontal or vertical) -> Delete struck strokes
 * 3. Clean horizontal line directly beneath existing strokes -> Snap to uniform crisp Underline
 */
export function evaluateInkGesture(
  newStroke: BoardCanvasStroke,
  existingStrokes: BoardCanvasStroke[],
  pendingStrike: PendingStrikeState | null,
  nowMs: number,
): InkGestureResult {
  if ((newStroke.kind ?? "freehand") !== "freehand" || newStroke.points.length < 4) {
    return { type: "none" };
  }

  const newBounds = computeStrokeBounds(newStroke);
  if (!newBounds) return { type: "none" };
  const newW = newBounds.maxX - newBounds.minX;
  const newH = newBounds.maxY - newBounds.minY;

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

  // 1. Continuous single-stroke Double-Strike / Scribble-Out (e.g., back-and-forth across a word)
  if (reversals >= 2 && intersected.length >= 1 && Math.max(newW, newH) >= 22) {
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

  // 2. Check if this is a straight strike stroke (horizontal, vertical, or diagonal)
  const { chord, pathLen, maxDev, angleDeg } = measureLinearity(newStroke.points);
  const isStraightStroke =
    chord >= 22 && pathLen / chord < 1.25 && maxDev / chord < 0.14;

  if (isStraightStroke && intersected.length >= 1) {
    // Check if the strike crosses through the interior body (NOT merely grazing the bottom like an underline)
    const struckBodies = intersected.filter((s) => {
      const b = computeStrokeBounds(s);
      if (!b) return false;
      const h = Math.max(8, b.maxY - b.minY);
      const strikeMidY = (newBounds.minY + newBounds.maxY) / 2;
      // If horizontal strike, must pass above the bottom 15% of the letter body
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

      // Did the user just make a 1st strike on these same strokes within the last 1.8s?
      if (
        pendingStrike &&
        nowMs - pendingStrike.timestampMs <= 1800 &&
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

      // First strike — record as pending; requires a 2nd strike to confirm delete
      return {
        type: "pending_strike",
        pending: {
          strokeId: newStroke.id,
          targetIds: struckIds,
          timestampMs: nowMs,
        },
      };
    }
  }

  // 3. Smart Underline Detection:
  // A single mostly-horizontal stroke sitting directly BELOW existing handwriting strokes (and NOT intersecting their body)
  const isHorizontal = Math.abs(angleDeg) <= 13 || Math.abs(angleDeg) >= 167;
  if (
    isStraightStroke &&
    isHorizontal &&
    reversals === 0 &&
    chord >= 26 &&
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
      const horizOverlap = Math.min(lineMaxX, b.maxX) - Math.max(lineMinX, b.minX);
      if (gapBelow >= -2 && gapBelow <= 28 && horizOverlap > 2) {
        coveredSpan += horizOverlap;
        if (b.maxY > lowestTextBottom) lowestTextBottom = b.maxY;
        matchedCount += 1;
      }
    }

    if (matchedCount >= 1 && coveredSpan >= Math.min(18, newW * 0.3)) {
      const snappedY =
        Number.isFinite(lowestTextBottom)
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
