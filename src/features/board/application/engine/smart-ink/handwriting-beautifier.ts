import type { BoardCanvasStroke, BoardSurfaceStyle } from "@/shared/domain";
import { computeStrokeBounds } from "../stroke-renderer";

interface StrokeMetrics {
  stroke: BoardCanvasStroke;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  width: number;
  height: number;
  centerX: number;
  centerY: number;
}

const NOTEBOOK_LINE_STEP = 32;

function measureStroke(stroke: BoardCanvasStroke): StrokeMetrics | null {
  const b = computeStrokeBounds(stroke);
  if (!b) return null;
  return {
    stroke,
    minX: b.minX,
    maxX: b.maxX,
    minY: b.minY,
    maxY: b.maxY,
    width: b.maxX - b.minX,
    height: b.maxY - b.minY,
    centerX: (b.minX + b.maxX) / 2,
    centerY: (b.minY + b.maxY) / 2,
  };
}

/**
 * Group freehand handwriting strokes into horizontal text lines by vertical overlap.
 */
function clusterIntoLines(items: StrokeMetrics[]): StrokeMetrics[][] {
  if (items.length === 0) return [];
  const sorted = [...items].sort((a, b) => a.centerY - b.centerY);
  const lines: StrokeMetrics[][] = [];

  for (const item of sorted) {
    let placed = false;
    for (const line of lines) {
      let lineMinY = Infinity;
      let lineMaxY = -Infinity;
      for (const m of line) {
        if (m.minY < lineMinY) lineMinY = m.minY;
        if (m.maxY > lineMaxY) lineMaxY = m.maxY;
      }
      const overlap =
        Math.min(lineMaxY, item.maxY) - Math.max(lineMinY, item.minY);
      const minH = Math.max(12, Math.min(lineMaxY - lineMinY, item.height));
      if (overlap > -minH * 0.28) {
        line.push(item);
        placed = true;
        break;
      }
    }
    if (!placed) {
      lines.push([item]);
    }
  }

  return lines.map((line) => line.sort((a, b) => a.minX - b.minX));
}

/**
 * Robust median-slope (Theil–Sen) baseline fit across the lower extrema of strokes in a line.
 * Immune to outliers like punctuation, dots on 'i', or descenders ('g', 'y', 'p').
 */
function estimateLineBaseline(line: StrokeMetrics[]): {
  slope: number;
  anchorX: number;
  anchorY: number;
} {
  const ys = line.map((m) => m.maxY).sort((a, b) => a - b);
  const xs = line.map((m) => m.centerX).sort((a, b) => a - b);
  const anchorY = ys[Math.floor(ys.length * 0.55)] ?? line[0].maxY;
  const anchorX = xs[Math.floor(xs.length / 2)] ?? line[0].centerX;

  if (line.length < 3) {
    return { slope: 0, anchorX, anchorY };
  }

  const slopes: number[] = [];
  for (let i = 0; i < line.length; i++) {
    for (let j = i + 1; j < line.length; j++) {
      const dx = line[j].centerX - line[i].centerX;
      if (Math.abs(dx) < 16) continue;
      const s = (line[j].maxY - line[i].maxY) / dx;
      if (Math.abs(s) < 0.35) {
        slopes.push(s);
      }
    }
  }

  if (slopes.length === 0) {
    return { slope: 0, anchorX, anchorY };
  }
  slopes.sort((a, b) => a - b);
  return {
    slope: slopes[Math.floor(slopes.length / 2)],
    anchorX,
    anchorY,
  };
}

/**
 * Estimate dominant writing slant angle (radians) from downward/upward pen segments.
 */
function estimateSlantAngle(line: StrokeMetrics[]): number {
  let sumWeightedAngle = 0;
  let totalWeight = 0;

  for (const m of line) {
    const pts = m.stroke.points;
    for (let i = 1; i < pts.length; i++) {
      const dx = pts[i].x - pts[i - 1].x;
      const dy = pts[i].y - pts[i - 1].y;
      const len = Math.hypot(dx, dy);
      if (len < 1.5 || Math.abs(dy) < Math.abs(dx) * 1.1) continue;
      // Angle relative to vertical
      const angle = Math.atan2(dx, Math.abs(dy)) * (dy < 0 ? 1 : -1);
      if (Math.abs(angle) < 0.65) {
        sumWeightedAngle += angle * len;
        totalWeight += len;
      }
    }
  }

  return totalWeight > 0 ? sumWeightedAngle / totalWeight : 0;
}

/**
 * Layer 3 Smart Ink Handwriting Beautifier:
 * Gently straightens drifting baselines, snaps to notebook rule lines when on Notebook surface,
 * regularizes excessive slant wobble, and balances cramped/excessive inter-word gaps —
 * preserving the writer's natural personal handwriting style.
 */
export function beautifyHandwritingStrokes(
  strokes: BoardCanvasStroke[],
  targetIds?: ReadonlySet<string>,
  surfaceStyle?: BoardSurfaceStyle,
  blendStrength = 0.65,
): BoardCanvasStroke[] {
  const candidates: StrokeMetrics[] = [];
  for (const stroke of strokes) {
    if (targetIds && !targetIds.has(stroke.id)) continue;
    if ((stroke.kind ?? "freehand") !== "freehand") continue;
    const m = measureStroke(stroke);
    // Ignore huge drawings/sketches (> 180px tall) — only align handwriting-scale strokes
    if (m && m.height <= 180 && m.width <= 380) {
      candidates.push(m);
    }
  }

  if (candidates.length < 2) return strokes;

  const lines = clusterIntoLines(candidates);
  const transformedById = new Map<string, BoardCanvasStroke>();

  for (const line of lines) {
    if (line.length < 2) continue;

    const { slope, anchorX, anchorY } = estimateLineBaseline(line);
    const tiltAngle = Math.atan(slope);
    // Gently rotate drifting line back toward horizontal
    const correctRot = -tiltAngle * blendStrength;
    const cosR = Math.cos(correctRot);
    const sinR = Math.sin(correctRot);

    // Optional snap to nearest Notebook ruled line (32px grid)
    const targetBaselineY =
      surfaceStyle === "notebook"
        ? Math.round(anchorY / NOTEBOOK_LINE_STEP) * NOTEBOOK_LINE_STEP - 2
        : anchorY;
    const baselineShiftY = (targetBaselineY - anchorY) * blendStrength;

    // Gentle slant regularization toward a clean slight natural slant (~4 deg)
    const dominantSlant = estimateSlantAngle(line);
    const targetSlant = Math.max(-0.14, Math.min(0.14, dominantSlant * 0.45));
    const shearX = Math.tan((targetSlant - dominantSlant) * 0.45 * blendStrength);

    // Compute median stroke height to detect & gently harmonize outliers
    const heights = line.map((m) => m.height).sort((a, b) => a - b);
    const medianH = Math.max(12, heights[Math.floor(heights.length / 2)] ?? 24);

    // Group strokes into overlapping character clusters for gentle spacing harmony
    const clusters: StrokeMetrics[][] = [];
    for (const m of line) {
      const prevCluster = clusters[clusters.length - 1];
      if (!prevCluster) {
        clusters.push([m]);
        continue;
      }
      const prevMaxX = Math.max(...prevCluster.map((c) => c.maxX));
      if (m.minX <= prevMaxX + medianH * 0.12) {
        prevCluster.push(m);
      } else {
        clusters.push([m]);
      }
    }

    // Gently pull excessively wide single-word gaps slightly closer while keeping clear word spaces
    let cumulativeShiftX = 0;
    const clusterShiftX = new Map<string, number>();
    for (let ci = 0; ci < clusters.length; ci++) {
      if (ci > 0) {
        const prevMaxX = Math.max(...clusters[ci - 1].map((c) => c.maxX));
        const currMinX = Math.min(...clusters[ci].map((c) => c.minX));
        const gap = currMinX - prevMaxX;
        const maxNiceWordGap = medianH * 1.15;
        if (gap > maxNiceWordGap && gap < medianH * 2.4) {
          cumulativeShiftX -= (gap - maxNiceWordGap) * 0.45 * blendStrength;
        }
      }
      for (const m of clusters[ci]) {
        clusterShiftX.set(m.stroke.id, cumulativeShiftX);
      }
    }

    for (const m of line) {
      const dxCluster = clusterShiftX.get(m.stroke.id) ?? 0;
      const nextPoints = m.stroke.points.map((pt) => {
        // 1. Rotate around line anchor to remove baseline drift
        const rx = pt.x - anchorX;
        const ry = pt.y - anchorY;
        const rotX = anchorX + rx * cosR - ry * sinR;
        const rotY = anchorY + rx * sinR + ry * cosR;

        // 2. Apply gentle slant shear around baseline
        const dyFromBase = rotY - anchorY;
        const shearedX = rotX - dyFromBase * shearX + dxCluster;
        const finalY = rotY + baselineShiftY;

        return {
          ...pt,
          x: shearedX,
          y: finalY,
        };
      });

      transformedById.set(m.stroke.id, {
        ...m.stroke,
        points: nextPoints,
      });
    }
  }

  if (transformedById.size === 0) return strokes;
  return strokes.map((s) => transformedById.get(s.id) ?? s);
}
