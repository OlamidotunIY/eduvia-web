import type { BoardCanvasStroke } from "@/shared/domain";
import { computeStrokeBounds } from "../stroke-renderer";
import type { Point2D } from "../viewport-transform";

/**
 * On-Device $P/$Q Point-Cloud Multi-Stroke Symbol Recognizer
 * Scale-invariant, translation-invariant, stroke-order-invariant recognition for
 * Math, Physics, Chemistry, and Set notation symbols.
 */

export interface RecognizedSymbolCandidate {
  symbol: string;
  label: string;
  score: number; // 0..1 (higher is better)
}

interface CloudPoint {
  x: number;
  y: number;
  strokeId: number;
}

interface SymbolTemplate {
  symbol: string;
  label: string;
  cloud: CloudPoint[];
}

const CLOUD_SIZE = 32;

function resampleCloud(strokes: Point2D[][], n = CLOUD_SIZE): CloudPoint[] {
  const flat: CloudPoint[] = [];
  let totalLen = 0;

  for (let s = 0; s < strokes.length; s++) {
    const pts = strokes[s];
    for (let i = 1; i < pts.length; i++) {
      totalLen += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
    }
  }

  if (totalLen < 1e-4) {
    const first = strokes[0]?.[0] ?? { x: 0, y: 0 };
    return Array.from({ length: n }, () => ({ x: first.x, y: first.y, strokeId: 0 }));
  }

  const interval = totalLen / (n - 1);
  let acc = 0;

  for (let s = 0; s < strokes.length; s++) {
    const pts = strokes[s];
    if (pts.length === 0) continue;
    if (flat.length === 0) {
      flat.push({ x: pts[0].x, y: pts[0].y, strokeId: s });
    }
    let prev = pts[0];
    for (let i = 1; i < pts.length; i++) {
      const curr = pts[i];
      let d = Math.hypot(curr.x - prev.x, curr.y - prev.y);
      while (acc + d >= interval && d > 1e-6 && flat.length < n) {
        const t = (interval - acc) / d;
        const nx = prev.x + t * (curr.x - prev.x);
        const ny = prev.y + t * (curr.y - prev.y);
        flat.push({ x: nx, y: ny, strokeId: s });
        prev = { x: nx, y: ny };
        d = Math.hypot(curr.x - prev.x, curr.y - prev.y);
        acc = 0;
      }
      acc += d;
      prev = curr;
    }
  }

  while (flat.length < n) {
    const tail = flat[flat.length - 1] ?? { x: 0, y: 0, strokeId: 0 };
    flat.push({ ...tail });
  }

  return normalizeCloud(flat.slice(0, n));
}

function normalizeCloud(pts: CloudPoint[]): CloudPoint[] {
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
  const scale = Math.max(1e-4, maxX - minX, maxY - minY);
  let cx = 0;
  let cy = 0;
  const scaled = pts.map((p) => {
    const x = (p.x - minX) / scale;
    const y = (p.y - minY) / scale;
    cx += x;
    cy += y;
    return { x, y, strokeId: p.strokeId };
  });
  cx /= scaled.length;
  cy /= scaled.length;
  return scaled.map((p) => ({
    x: p.x - cx,
    y: p.y - cy,
    strokeId: p.strokeId,
  }));
}

function cloudDistance(a: CloudPoint[], b: CloudPoint[], start: number): number {
  const n = a.length;
  const matched = new Array<boolean>(n).fill(false);
  let sum = 0;
  let i = start;
  let count = 0;

  do {
    let bestIdx = -1;
    let bestDist = Infinity;
    for (let j = 0; j < n; j++) {
      if (matched[j]) continue;
      const d = Math.hypot(a[i].x - b[j].x, a[i].y - b[j].y);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = j;
      }
    }
    if (bestIdx >= 0) {
      matched[bestIdx] = true;
      const weight = 1 - count / n;
      sum += weight * bestDist;
    }
    i = (i + 1) % n;
    count += 1;
  } while (i !== start);

  return sum;
}

function greedyCloudMatch(a: CloudPoint[], b: CloudPoint[]): number {
  const n = a.length;
  const step = Math.max(1, Math.floor(Math.pow(n, 0.5)));
  let min = Infinity;
  for (let i = 0; i < n; i += step) {
    const d1 = cloudDistance(a, b, i);
    const d2 = cloudDistance(b, a, i);
    if (d1 < min) min = d1;
    if (d2 < min) min = d2;
  }
  return min;
}

function arcPts(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  startDeg: number,
  endDeg: number,
  steps = 16,
): Point2D[] {
  const out: Point2D[] = [];
  for (let i = 0; i <= steps; i++) {
    const a = ((startDeg + ((endDeg - startDeg) * i) / steps) * Math.PI) / 180;
    out.push({ x: cx + Math.cos(a) * rx, y: cy + Math.sin(a) * ry });
  }
  return out;
}

function p(coords: Array<[number, number]>): Point2D[] {
  return coords.map(([x, y]) => ({ x, y }));
}

const RAW_TEMPLATES: Array<{
  symbol: string;
  label: string;
  strokes: Point2D[][];
}> = [
  {
    symbol: "*",
    label: "Asterisk",
    strokes: [
      p([[0.5, 0.05], [0.5, 0.95]]),
      p([[0.12, 0.28], [0.88, 0.72]]),
      p([[0.88, 0.28], [0.12, 0.72]]),
    ],
  },
  {
    symbol: "{",
    label: "Left Brace",
    strokes: [
      p([
        [0.75, 0.05],
        [0.5, 0.12],
        [0.48, 0.42],
        [0.25, 0.5],
        [0.48, 0.58],
        [0.5, 0.88],
        [0.75, 0.95],
      ]),
    ],
  },
  {
    symbol: "}",
    label: "Right Brace",
    strokes: [
      p([
        [0.25, 0.05],
        [0.5, 0.12],
        [0.52, 0.42],
        [0.75, 0.5],
        [0.52, 0.58],
        [0.5, 0.88],
        [0.25, 0.95],
      ]),
    ],
  },
  {
    symbol: "θ",
    label: "Theta",
    strokes: [arcPts(0.5, 0.5, 0.28, 0.44, 0, 360, 20), p([[0.22, 0.5], [0.78, 0.5]])],
  },
  {
    symbol: "α",
    label: "Alpha",
    strokes: [
      p([
        [0.85, 0.2],
        [0.65, 0.55],
        [0.42, 0.82],
        [0.2, 0.72],
        [0.18, 0.35],
        [0.42, 0.22],
        [0.68, 0.52],
        [0.88, 0.82],
      ]),
    ],
  },
  {
    symbol: "β",
    label: "Beta",
    strokes: [
      p([
        [0.25, 0.95],
        [0.28, 0.15],
        [0.58, 0.12],
        [0.7, 0.28],
        [0.45, 0.46],
        [0.75, 0.6],
        [0.68, 0.82],
        [0.32, 0.82],
      ]),
    ],
  },
  {
    symbol: "λ",
    label: "Lambda",
    strokes: [p([[0.22, 0.1], [0.52, 0.5], [0.82, 0.92]]), p([[0.52, 0.5], [0.2, 0.92]])],
  },
  {
    symbol: "π",
    label: "Pi",
    strokes: [
      p([[0.12, 0.25], [0.88, 0.25]]),
      p([[0.34, 0.25], [0.32, 0.88]]),
      p([[0.68, 0.25], [0.7, 0.88]]),
    ],
  },
  {
    symbol: "Δ",
    label: "Delta",
    strokes: [p([[0.5, 0.1], [0.9, 0.88], [0.1, 0.88], [0.5, 0.1]])],
  },
  {
    symbol: "Σ",
    label: "Sigma",
    strokes: [p([[0.82, 0.12], [0.18, 0.12], [0.55, 0.5], [0.18, 0.88], [0.82, 0.88]])],
  },
  {
    symbol: "Ω",
    label: "Omega",
    strokes: [
      p([[0.15, 0.86], [0.36, 0.86]]),
      arcPts(0.5, 0.48, 0.34, 0.36, 130, 410, 18),
      p([[0.64, 0.86], [0.85, 0.86]]),
    ],
  },
  {
    symbol: "∞",
    label: "Infinity",
    strokes: [
      p([
        [0.5, 0.5],
        [0.25, 0.25],
        [0.1, 0.5],
        [0.25, 0.75],
        [0.5, 0.5],
        [0.75, 0.25],
        [0.9, 0.5],
        [0.75, 0.75],
        [0.5, 0.5],
      ]),
    ],
  },
  {
    symbol: "√",
    label: "Square Root",
    strokes: [p([[0.08, 0.55], [0.22, 0.55], [0.36, 0.9], [0.55, 0.14], [0.94, 0.14]])],
  },
  {
    symbol: "∫",
    label: "Integral",
    strokes: [
      p([[0.72, 0.12], [0.55, 0.08], [0.5, 0.5], [0.45, 0.92], [0.28, 0.88]]),
    ],
  },
  {
    symbol: "∠",
    label: "Angle",
    strokes: [p([[0.82, 0.2], [0.16, 0.82], [0.86, 0.82]])],
  },
  {
    symbol: "⊥",
    label: "Perpendicular",
    strokes: [p([[0.5, 0.14], [0.5, 0.84]]), p([[0.14, 0.84], [0.86, 0.84]])],
  },
  {
    symbol: "≈",
    label: "Approx",
    strokes: [
      p([[0.12, 0.38], [0.35, 0.25], [0.65, 0.48], [0.88, 0.35]]),
      p([[0.12, 0.68], [0.35, 0.55], [0.65, 0.78], [0.88, 0.65]]),
    ],
  },
  {
    symbol: "≠",
    label: "Not Equal",
    strokes: [
      p([[0.14, 0.38], [0.86, 0.38]]),
      p([[0.14, 0.66], [0.86, 0.66]]),
      p([[0.7, 0.14], [0.3, 0.88]]),
    ],
  },
  {
    symbol: "⇌",
    label: "Equilibrium",
    strokes: [
      p([[0.1, 0.38], [0.9, 0.38], [0.74, 0.22]]),
      p([[0.9, 0.66], [0.1, 0.66], [0.26, 0.82]]),
    ],
  },
];

const COMPILED_TEMPLATES: SymbolTemplate[] = RAW_TEMPLATES.map((t) => ({
  symbol: t.symbol,
  label: t.label,
  cloud: resampleCloud(t.strokes, CLOUD_SIZE),
}));

/**
 * Recognize a handwritten symbol (1 or more strokes) and return top-ranked candidates.
 */
export function recognizeHandwrittenSymbol(
  strokes: BoardCanvasStroke[],
  topK = 4,
): RecognizedSymbolCandidate[] {
  const polylines = strokes
    .map((s) => s.points)
    .filter((pts) => pts.length >= 2);
  if (polylines.length === 0) return [];

  const candidateCloud = resampleCloud(polylines, CLOUD_SIZE);
  const scored: RecognizedSymbolCandidate[] = COMPILED_TEMPLATES.map((tpl) => {
    const dist = greedyCloudMatch(candidateCloud, tpl.cloud);
    // Map empirical $P cloud distance (~1.5 best -> ~10 worst) into 0..1 confidence
    const score = Math.max(0, Math.min(1, 1 - (dist - 1.2) / 9.5));
    return {
      symbol: tpl.symbol,
      label: tpl.label,
      score,
    };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, topK);
}

/**
 * Recognize a single-stroke symbol on Draw-and-Hold (e.g. '{', '}', 'Σ', 'α', 'β', '∞', '√', '∫', 'Ω', '∠').
 * Only returns a match when confidence is high (>= 0.68) so normal handwriting is never disturbed.
 */
export function recognizeSingleStrokeSymbol(
  points: Point2D[],
): { symbol: string; bounds: { minX: number; minY: number; maxX: number; maxY: number } } | null {
  if (points.length < 6) return null;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const pt of points) {
    if (pt.x < minX) minX = pt.x;
    if (pt.y < minY) minY = pt.y;
    if (pt.x > maxX) maxX = pt.x;
    if (pt.y > maxY) maxY = pt.y;
  }
  const diag = Math.hypot(maxX - minX, maxY - minY);
  if (diag < 18 || diag > 220) return null;

  const singleStrokeSymbols = new Set([
    "{",
    "}",
    "Σ",
    "α",
    "β",
    "∞",
    "√",
    "∫",
    "Ω",
    "∠",
  ]);

  const candidateCloud = resampleCloud([points], CLOUD_SIZE);
  let bestSymbol: string | null = null;
  let bestScore = 0;

  for (const tpl of COMPILED_TEMPLATES) {
    if (!singleStrokeSymbols.has(tpl.symbol)) continue;
    const dist = greedyCloudMatch(candidateCloud, tpl.cloud);
    const score = Math.max(0, Math.min(1, 1 - (dist - 1.2) / 9.5));
    if (score > bestScore) {
      bestScore = score;
      bestSymbol = tpl.symbol;
    }
  }

  if (!bestSymbol || bestScore < 0.64) return null;
  return { symbol: bestSymbol, bounds: { minX, minY, maxX, maxY } };
}

function makeSymbolReplacement(
  group: BoardCanvasStroke[],
  symbol: string,
): { replaceIds: Set<string>; symbolStroke: BoardCanvasStroke } {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const s of group) {
    const b = computeStrokeBounds(s);
    if (!b) continue;
    if (b.minX < minX) minX = b.minX;
    if (b.minY < minY) minY = b.minY;
    if (b.maxX > maxX) maxX = b.maxX;
    if (b.maxY > maxY) maxY = b.maxY;
  }
  const ref = group[group.length - 1];
  return {
    replaceIds: new Set(group.map((s) => s.id)),
    symbolStroke: {
      ...ref,
      id: crypto.randomUUID(),
      kind: "symbol",
      symbol,
      penStyle: undefined,
      points: [
        { x: minX, y: minY },
        { x: maxX, y: maxY },
      ],
    },
  };
}

function strokeAngleDeg(s: BoardCanvasStroke): number {
  const a = s.points[0];
  const b = s.points[s.points.length - 1];
  let deg = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
  if (deg < 0) deg += 180;
  return deg;
}

function isStraightSegment(s: BoardCanvasStroke): boolean {
  if (s.points.length < 2) return false;
  const a = s.points[0];
  const b = s.points[s.points.length - 1];
  const chord = Math.hypot(b.x - a.x, b.y - a.y);
  if (chord < 6) return false;
  let len = 0;
  for (let i = 1; i < s.points.length; i++) {
    len += Math.hypot(
      s.points[i].x - s.points[i - 1].x,
      s.points[i].y - s.points[i - 1].y,
    );
  }
  return len / chord < 1.32;
}

/**
 * Automatic multi-stroke symbol recognizer on pen-up:
 * Recognizes compact, unmistakable multi-stroke symbols:
 * - '*' (3 crossing strokes at distinct angles)
 * - 'θ' (closed loop + horizontal middle bar)
 * - '≠' (2 parallel horizontal bars + diagonal slash)
 * - 'π' (horizontal top bar + 2 vertical legs underneath)
 */
export function tryAutoRecognizeMultiStrokeSymbol(
  newStroke: BoardCanvasStroke,
  existingStrokes: BoardCanvasStroke[],
): { replaceIds: Set<string>; symbolStroke: BoardCanvasStroke } | null {
  if ((newStroke.kind ?? "freehand") !== "freehand" || newStroke.points.length < 2) {
    return null;
  }

  const bNew = computeStrokeBounds(newStroke);
  if (!bNew) return null;
  const wNew = bNew.maxX - bNew.minX;
  const hNew = bNew.maxY - bNew.minY;
  const lenNew = Math.hypot(wNew, hNew);
  if (lenNew < 8 || lenNew > 74) return null;

  const cxNew = (bNew.minX + bNew.maxX) / 2;
  const cyNew = (bNew.minY + bNew.maxY) / 2;
  const tail = existingStrokes.slice(-4).filter(
    (s) => s.id !== newStroke.id && (s.kind ?? "freehand") === "freehand",
  );

  // 1. Theta 'θ': previous stroke is a compact closed oval, new stroke is a horizontal bar across its middle
  const prev = tail[tail.length - 1];
  if (prev && isStraightSegment(newStroke)) {
    const aNew = strokeAngleDeg(newStroke);
    const isHorizNew = aNew <= 22 || aNew >= 158;
    const bPrev = computeStrokeBounds(prev);
    if (isHorizNew && bPrev && prev.points.length >= 8) {
      const wP = bPrev.maxX - bPrev.minX;
      const hP = bPrev.maxY - bPrev.minY;
      const pFirst = prev.points[0];
      const pLast = prev.points[prev.points.length - 1];
      const endGap = Math.hypot(pLast.x - pFirst.x, pLast.y - pFirst.y);
      const diagP = Math.hypot(wP, hP);
      const isClosedOval =
        diagP >= 14 &&
        diagP <= 76 &&
        endGap <= diagP * 0.42 &&
        hP >= wP * 0.72;
      const barThroughMiddle =
        cyNew >= bPrev.minY + hP * 0.25 &&
        cyNew <= bPrev.maxY - hP * 0.25 &&
        Math.abs(cxNew - (bPrev.minX + bPrev.maxX) / 2) <= Math.max(10, wP * 0.4) &&
        wNew >= wP * 0.55 &&
        wNew <= wP * 1.65;
      if (isClosedOval && barThroughMiddle) {
        return makeSymbolReplacement([prev, newStroke], "θ");
      }
    }
  }

  // Gather compact nearby straight strokes for 3-stroke symbols (*, ≠, π)
  const nearby: BoardCanvasStroke[] = [];
  for (const s of tail) {
    const b = computeStrokeBounds(s);
    if (!b) continue;
    const len = Math.hypot(b.maxX - b.minX, b.maxY - b.minY);
    if (len < 8 || len > 74) continue;
    const cx = (b.minX + b.maxX) / 2;
    const cy = (b.minY + b.maxY) / 2;
    if (Math.hypot(cx - cxNew, cy - cyNew) <= Math.max(22, lenNew * 0.75)) {
      nearby.push(s);
    }
  }

  if (nearby.length < 2) return null;
  const group3 = [...nearby.slice(-2), newStroke];

  if (group3.every(isStraightSegment)) {
    const angles = group3.map(strokeAngleDeg);
    const bounds3 = group3.map((s) => computeStrokeBounds(s)!);

    // 2. Asterisk '*': 3 compact straight strokes crossing near the same center at 3 distinct angles (>= 28 deg apart)
    const centersClose = bounds3.every((b) => {
      const cx = (b.minX + b.maxX) / 2;
      const cy = (b.minY + b.maxY) / 2;
      return Math.hypot(cx - cxNew, cy - cyNew) <= Math.max(14, lenNew * 0.48);
    });
    let allAnglesDistinct = true;
    for (let i = 0; i < 3; i++) {
      for (let j = i + 1; j < 3; j++) {
        let diff = Math.abs(angles[i] - angles[j]) % 180;
        if (diff > 90) diff = 180 - diff;
        if (diff < 28) allAnglesDistinct = false;
      }
    }
    if (centersClose && allAnglesDistinct) {
      return makeSymbolReplacement(group3, "*");
    }

    // 3. Not-Equal '≠': 2 roughly horizontal parallel bars + 1 diagonal slash crossing them
    const horizIdxs = angles
      .map((a, i) => ({ a, i }))
      .filter(({ a }) => a <= 20 || a >= 160)
      .map(({ i }) => i);
    if (horizIdxs.length === 2) {
      const slashIdx = [0, 1, 2].find((i) => !horizIdxs.includes(i))!;
      const slashAngle = angles[slashIdx];
      if (slashAngle >= 35 && slashAngle <= 145) {
        const bH1 = bounds3[horizIdxs[0]];
        const bH2 = bounds3[horizIdxs[1]];
        const yGap = Math.abs(
          (bH1.minY + bH1.maxY) / 2 - (bH2.minY + bH2.maxY) / 2,
        );
        if (yGap >= 4 && yGap <= 28) {
          return makeSymbolReplacement(group3, "≠");
        }
      }
    }

    // 4. Pi 'π': 1 horizontal top bar + 2 roughly vertical legs beneath it
    if (horizIdxs.length === 1) {
      const topIdx = horizIdxs[0];
      const legIdxs = [0, 1, 2].filter((i) => i !== topIdx);
      const bothLegsVert = legIdxs.every(
        (i) => angles[i] >= 65 && angles[i] <= 115,
      );
      if (bothLegsVert) {
        const bTop = bounds3[topIdx];
        const bL1 = bounds3[legIdxs[0]];
        const bL2 = bounds3[legIdxs[1]];
        const topY = (bTop.minY + bTop.maxY) / 2;
        const legsBelowTop =
          bL1.maxY > topY + 8 &&
          bL2.maxY > topY + 8 &&
          Math.abs(
            (bL1.minX + bL1.maxX) / 2 - (bL2.minX + bL2.maxX) / 2,
          ) >= 6;
        if (legsBelowTop) {
          return makeSymbolReplacement(group3, "π");
        }
      }
    }
  }

  return null;
}

export const tryAutoRecognizeAsterisk = tryAutoRecognizeMultiStrokeSymbol;
