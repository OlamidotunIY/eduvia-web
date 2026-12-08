import type { BoardCanvasStroke, BoardSurfaceStyle } from "@/shared/domain";
import { computeStrokeBounds } from "../stroke-renderer";

interface MeasuredStroke {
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

interface TokenCluster {
  strokes: MeasuredStroke[];
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  width: number;
  height: number;
  centerY: number;
}

interface ParsedListLine {
  allStrokes: MeasuredStroke[];
  marker: TokenCluster;
  body: MeasuredStroke[];
  minY: number;
  maxY: number;
  height: number;
  baselineY: number;
  bodyMinX: number;
}

const NOTEBOOK_LINE_STEP = 32;

function measure(stroke: BoardCanvasStroke): MeasuredStroke | null {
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

function groupIntoLines(items: MeasuredStroke[]): MeasuredStroke[][] {
  if (items.length === 0) return [];
  const sorted = [...items].sort((a, b) => a.centerY - b.centerY);
  const lines: MeasuredStroke[][] = [];

  for (const item of sorted) {
    let placed = false;
    for (const line of lines) {
      let minY = Infinity;
      let maxY = -Infinity;
      for (const m of line) {
        if (m.minY < minY) minY = m.minY;
        if (m.maxY > maxY) maxY = m.maxY;
      }
      const overlap = Math.min(maxY, item.maxY) - Math.max(minY, item.minY);
      const minH = Math.max(10, Math.min(maxY - minY, item.height));
      if (overlap > -minH * 0.22) {
        line.push(item);
        placed = true;
        break;
      }
    }
    if (!placed) {
      lines.push([item]);
    }
  }

  return lines
    .map((line) => line.sort((a, b) => a.minX - b.minX))
    .sort((a, b) => {
      const ay = a.reduce((s, m) => s + m.centerY, 0) / a.length;
      const by = b.reduce((s, m) => s + m.centerY, 0) / b.length;
      return ay - by;
    });
}

function makeCluster(strokes: MeasuredStroke[]): TokenCluster {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const s of strokes) {
    if (s.minX < minX) minX = s.minX;
    if (s.maxX > maxX) maxX = s.maxX;
    if (s.minY < minY) minY = s.minY;
    if (s.maxY > maxY) maxY = s.maxY;
  }
  return {
    strokes,
    minX,
    maxX,
    minY,
    maxY,
    width: maxX - minX,
    height: maxY - minY,
    centerY: (minY + maxY) / 2,
  };
}

/**
 * Try to parse a line as `[marker] [gap] [body]`.
 * Recognizes ANY numbering system (`1.`, `2)`, `(a)`, `iii.`, `I.`) and ANY bullet design
 * (`•`, `○`, `-`, `*`, `->`, `□`, etc.) purely from compact prefix geometry + post-marker gap.
 */
function parseListLine(line: MeasuredStroke[]): ParsedListLine | null {
  if (line.length < 2) return null;

  let minY = Infinity;
  let maxY = -Infinity;
  for (const m of line) {
    if (m.minY < minY) minY = m.minY;
    if (m.maxY > maxY) maxY = m.maxY;
  }
  const lineH = Math.max(14, maxY - minY);
  const maxMarkerWidth = Math.max(44, lineH * 2.6);
  const minMarkerGap = Math.max(8, lineH * 0.34);

  // Build horizontal token clusters left-to-right
  const clusters: TokenCluster[] = [];
  let current: MeasuredStroke[] = [line[0]];
  let currMaxX = line[0].maxX;

  for (let i = 1; i < line.length; i++) {
    const m = line[i];
    if (m.minX <= currMaxX + Math.max(5, lineH * 0.22)) {
      current.push(m);
      if (m.maxX > currMaxX) currMaxX = m.maxX;
    } else {
      clusters.push(makeCluster(current));
      current = [m];
      currMaxX = m.maxX;
    }
  }
  clusters.push(makeCluster(current));

  if (clusters.length < 2) return null;

  // Check if the first 1 or 2 tiny clusters form a marker (e.g. `1` + `.`, or `(` + `a` + `)`, or `•`)
  let markerClusterCount = 1;
  let combined = clusters[0];

  // Merge a tiny punctuation cluster like `.` or `)` immediately after a digit/letter
  if (clusters.length >= 3) {
    const c1 = clusters[1];
    const gap01 = c1.minX - combined.maxX;
    const isTinyPunct = c1.width <= lineH * 0.45 && gap01 <= lineH * 0.45;
    if (isTinyPunct && c1.maxX - combined.minX <= maxMarkerWidth) {
      combined = makeCluster([...combined.strokes, ...c1.strokes]);
      markerClusterCount = 2;
    }
  }

  const nextCluster = clusters[markerClusterCount];
  if (!nextCluster) return null;

  const gapAfterMarker = nextCluster.minX - combined.maxX;
  const isCompactMarker =
    combined.width <= maxMarkerWidth &&
    combined.strokes.length <= 5 &&
    gapAfterMarker >= minMarkerGap;

  if (!isCompactMarker) return null;

  const body = clusters
    .slice(markerClusterCount)
    .flatMap((c) => c.strokes);
  if (body.length === 0) return null;

  const bodyYs = body.map((s) => s.maxY).sort((a, b) => a - b);
  const baselineY = bodyYs[Math.floor(bodyYs.length * 0.6)] ?? maxY;
  const bodyMinX = Math.min(...body.map((s) => s.minX));

  return {
    allStrokes: line,
    marker: combined,
    body,
    minY,
    maxY,
    height: lineH,
    baselineY,
    bodyMinX,
  };
}

function translatePoints(
  stroke: BoardCanvasStroke,
  dx: number,
  dy: number,
): BoardCanvasStroke {
  return {
    ...stroke,
    points: stroke.points.map((pt) => ({
      ...pt,
      x: pt.x + dx,
      y: pt.y + dy,
    })),
  };
}

/**
 * Smart List & Bullet Point Alignment:
 * - Detects stacked numbered lists (1., 2., 3., a), i., etc.) and bullet lists (•, -, ○, *, ->, □)
 * - Preserves nested indentation levels (main list vs indented sub-items)
 * - Aligns all markers cleanly on a vertical left margin
 * - Aligns the start of every item's text body on a crisp uniform tab column
 * - Centers tiny bullet dots/dashes vertically with their item's text body
 * - Gently evens vertical row spacing (and snaps to Notebook rule lines when on Notebook surface)
 */
export function alignSmartLists(
  strokes: BoardCanvasStroke[],
  focusIds?: ReadonlySet<string>,
  surfaceStyle?: BoardSurfaceStyle,
): BoardCanvasStroke[] {
  const freehand: MeasuredStroke[] = [];
  for (const s of strokes) {
    if ((s.kind ?? "freehand") !== "freehand") continue;
    const m = measure(s);
    if (m && m.height <= 160 && m.width <= 420) {
      freehand.push(m);
    }
  }

  if (freehand.length < 4) return strokes;

  const rawLines = groupIntoLines(freehand);
  const parsed: Array<ParsedListLine | null> = rawLines.map(parseListLine);

  // Group vertically consecutive parsed list lines into list blocks
  const listBlocks: ParsedListLine[][] = [];
  let currentBlock: ParsedListLine[] = [];

  for (const item of parsed) {
    if (!item) {
      if (currentBlock.length >= 2) {
        listBlocks.push(currentBlock);
      }
      currentBlock = [];
      continue;
    }

    if (currentBlock.length === 0) {
      currentBlock.push(item);
      continue;
    }

    const prev = currentBlock[currentBlock.length - 1];
    const verticalGap = item.minY - prev.maxY;
    const avgH = (prev.height + item.height) / 2;
    const horizMarginDiff = Math.abs(item.marker.minX - prev.marker.minX);

    if (verticalGap <= Math.max(76, avgH * 2.8) && horizMarginDiff <= 110) {
      currentBlock.push(item);
    } else {
      if (currentBlock.length >= 2) {
        listBlocks.push(currentBlock);
      }
      currentBlock = [item];
    }
  }
  if (currentBlock.length >= 2) {
    listBlocks.push(currentBlock);
  }

  if (listBlocks.length === 0) return strokes;

  const updatedById = new Map<string, BoardCanvasStroke>();

  for (const block of listBlocks) {
    // If focusIds is provided, only align list blocks that contain at least one focused stroke
    if (focusIds && focusIds.size > 0) {
      const touchesFocus = block.some((line) =>
        line.allStrokes.some((m) => focusIds.has(m.stroke.id)),
      );
      if (!touchesFocus) continue;
    }

    // Detect indentation levels within the list block (cluster marker.minX within 26px buckets)
    const indentAnchors: number[] = [];
    const lineLevelIdx: number[] = [];

    for (const line of block) {
      let matchedLevel = -1;
      for (let li = 0; li < indentAnchors.length; li++) {
        if (Math.abs(line.marker.minX - indentAnchors[li]) <= 26) {
          matchedLevel = li;
          break;
        }
      }
      if (matchedLevel === -1) {
        matchedLevel = indentAnchors.length;
        indentAnchors.push(line.marker.minX);
      }
      lineLevelIdx.push(matchedLevel);
    }

    // Sort indent levels left-to-right and snap clean indent spacing (root = first item's X, sub = +30px steps)
    const sortedLevels = indentAnchors
      .map((x, idx) => ({ x, idx }))
      .sort((a, b) => a.x - b.x);
    const rootX = sortedLevels[0].x;
    const targetMarkerXByLevel = new Map<number, number>();
    sortedLevels.forEach((lvl, rank) => {
      targetMarkerXByLevel.set(lvl.idx, rootX + rank * 30);
    });

    // Compute clean consistent body tab column per indent level
    const maxMarkerWidthByLevel = new Map<number, number>();
    block.forEach((line, idx) => {
      const lvl = lineLevelIdx[idx];
      const prevW = maxMarkerWidthByLevel.get(lvl) ?? 0;
      if (line.marker.width > prevW) {
        maxMarkerWidthByLevel.set(lvl, line.marker.width);
      }
    });

    // Compute clean vertical row pitch for >= 3 items
    const rowDiffs: number[] = [];
    for (let i = 1; i < block.length; i++) {
      rowDiffs.push(block[i].baselineY - block[i - 1].baselineY);
    }
    rowDiffs.sort((a, b) => a - b);
    const medianPitch =
      rowDiffs[Math.floor(rowDiffs.length / 2)] ?? NOTEBOOK_LINE_STEP;
    const targetPitch =
      surfaceStyle === "notebook"
        ? Math.max(
            NOTEBOOK_LINE_STEP,
            Math.round(medianPitch / NOTEBOOK_LINE_STEP) * NOTEBOOK_LINE_STEP,
          )
        : medianPitch;

    const firstBaselineY =
      surfaceStyle === "notebook"
        ? Math.round(block[0].baselineY / NOTEBOOK_LINE_STEP) *
            NOTEBOOK_LINE_STEP -
          2
        : block[0].baselineY;

    block.forEach((line, idx) => {
      const lvl = lineLevelIdx[idx];
      const targetMarkerX = targetMarkerXByLevel.get(lvl) ?? line.marker.minX;
      const maxMarkerW = maxMarkerWidthByLevel.get(lvl) ?? line.marker.width;
      const tabGap = Math.max(12, line.height * 0.48);
      const targetBodyX = targetMarkerX + maxMarkerW + tabGap;

      // Vertical nudge: keep first row anchored, gently even subsequent row baselines
      const idealBaselineY = firstBaselineY + idx * targetPitch;
      const dyLine =
        block.length >= 2
          ? (idealBaselineY - line.baselineY) * 0.65
          : 0;

      // Align marker horizontally on the left margin
      const dxMarker = targetMarkerX - line.marker.minX;

      // Center tiny single-stroke bullet dots/dashes vertically to match the body's vertical middle
      const bodyMinY = Math.min(...line.body.map((b) => b.minY));
      const bodyMaxY = Math.max(...line.body.map((b) => b.maxY));
      const bodyMidY = (bodyMinY + bodyMaxY) / 2;
      const isTinyBullet =
        line.marker.strokes.length === 1 &&
        line.marker.height <= Math.max(12, line.height * 0.45) &&
        line.marker.width <= 24;
      const dyMarkerExtra = isTinyBullet
        ? (bodyMidY - line.marker.centerY) * 0.75
        : 0;

      for (const m of line.marker.strokes) {
        const current = updatedById.get(m.stroke.id) ?? m.stroke;
        updatedById.set(
          m.stroke.id,
          translatePoints(current, dxMarker, dyLine + dyMarkerExtra),
        );
      }

      // Align item text body cleanly onto the uniform tab column
      const dxBody = targetBodyX - line.bodyMinX;
      for (const b of line.body) {
        const current = updatedById.get(b.stroke.id) ?? b.stroke;
        updatedById.set(b.stroke.id, translatePoints(current, dxBody, dyLine));
      }
    });
  }

  if (updatedById.size === 0) return strokes;
  return strokes.map((s) => updatedById.get(s.id) ?? s);
}
