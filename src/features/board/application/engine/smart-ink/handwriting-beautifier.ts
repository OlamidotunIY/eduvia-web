import type { BoardCanvasStroke, BoardSurfaceStyle } from "@/shared/domain";
import { beautifyViaEngine } from "../board-engine.adapter";
import { computeStrokeBounds } from "../stroke-renderer";
import { alignSmartLists } from "./list-aligner";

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
      if (overlap > -minH * 0.25) {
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

function estimateLineBaseline(line: StrokeMetrics[]): {
  slope: number;
  anchorX: number;
  anchorY: number;
} {
  const ys = line.map((m) => m.maxY).sort((a, b) => a - b);
  const xs = line.map((m) => m.centerX).sort((a, b) => a - b);
  const anchorY = ys[Math.floor(ys.length * 0.55)] ?? line[0].maxY;
  const anchorX = xs[Math.floor(xs.length / 2)] ?? line[0].centerX;

  if (line.length < 4) {
    return { slope: 0, anchorX, anchorY };
  }

  const slopes: number[] = [];
  for (let i = 0; i < line.length; i++) {
    for (let j = i + 1; j < line.length; j++) {
      const dx = line[j].centerX - line[i].centerX;
      if (Math.abs(dx) < 24) continue;
      const s = (line[j].maxY - line[i].maxY) / dx;
      if (Math.abs(s) < 0.28) {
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
 * Faithfulness-preserving Layer 3 Handwriting Alignment:
 * - Rigidly rotates & aligns the WHOLE line onto a straight horizontal baseline (and Notebook rule line)
 * - NEVER shears, squishes, or pulls multi-stroke letters apart so every letter stays 100% recognizable!
 */
export function beautifyHandwritingStrokes(
  strokes: BoardCanvasStroke[],
  targetIds?: ReadonlySet<string>,
  surfaceStyle?: BoardSurfaceStyle,
  blendStrength = 0.65,
): BoardCanvasStroke[] {
  try {
    const fromWasm = beautifyViaEngine(
      strokes,
      targetIds ? Array.from(targetIds) : undefined,
      surfaceStyle ?? "whiteboard",
      blendStrength,
    );
    if (fromWasm) return fromWasm;
  } catch {
    // Fall back to TS path if WASM rejects a legacy stroke shape
  }
  const candidates: StrokeMetrics[] = [];
  for (const stroke of strokes) {
    if (targetIds && !targetIds.has(stroke.id)) continue;
    if ((stroke.kind ?? "freehand") !== "freehand") continue;
    const m = measureStroke(stroke);
    if (m && m.height <= 160 && m.width <= 360) {
      candidates.push(m);
    }
  }

  if (candidates.length < 2) return strokes;
  if (candidates.length < 3) {
    return alignSmartLists(strokes, targetIds, surfaceStyle);
  }

  const lines = clusterIntoLines(candidates);
  const transformedById = new Map<string, BoardCanvasStroke>();

  for (const line of lines) {
    if (line.length < 3) continue;

    const { slope, anchorX, anchorY } = estimateLineBaseline(line);
    const tiltAngle = Math.atan(slope);
    // Rigid rotation of the entire line (preserves every letter's exact geometry!)
    const correctRot = -tiltAngle * blendStrength;
    const cosR = Math.cos(correctRot);
    const sinR = Math.sin(correctRot);

    const targetBaselineY =
      surfaceStyle === "notebook"
        ? Math.round(anchorY / NOTEBOOK_LINE_STEP) * NOTEBOOK_LINE_STEP - 2
        : anchorY;
    const baselineShiftY = (targetBaselineY - anchorY) * blendStrength;

    // Skip tiny imperceptible shifts
    if (Math.abs(correctRot) < 0.008 && Math.abs(baselineShiftY) < 1.5) {
      continue;
    }

    for (const m of line) {
      const nextPoints = m.stroke.points.map((pt) => {
        const rx = pt.x - anchorX;
        const ry = pt.y - anchorY;
        return {
          ...pt,
          x: anchorX + rx * cosR - ry * sinR,
          y: anchorY + rx * sinR + ry * cosR + baselineShiftY,
        };
      });

      transformedById.set(m.stroke.id, {
        ...m.stroke,
        points: nextPoints,
      });
    }
  }

  const baselineAligned =
    transformedById.size === 0
      ? strokes
      : strokes.map((s) => transformedById.get(s.id) ?? s);

  return alignSmartLists(baselineAligned, targetIds, surfaceStyle);
}
