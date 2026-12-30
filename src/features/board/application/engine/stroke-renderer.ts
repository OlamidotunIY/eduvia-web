import { getStroke } from "perfect-freehand";
import type { BoardCanvasStroke, BoardSurfaceStyle } from "@/shared/domain";
import {
  renderCircleAnnotations,
  renderRectangleAnnotations,
  renderRightTriangleAnnotations,
  renderTriangleAnnotations,
  renderTriangleHeightAnnotations,
  renderVectorSymbol,
} from "./smart-diagram-renderer";
import { resolveColorViaEngine } from "./board-engine.adapter";
import type { Point2D, ViewportState } from "./viewport-transform";

export const BOARD_INK_PALETTE = [
  "#0f172a", // Ink Slate
  "#2563eb", // Cobalt Blue
  "#dc2626", // Crimson
  "#16a34a", // Emerald
  "#9333ea", // Violet
  "#ea580c", // Amber Orange
  "#eab308", // Highlighter Yellow
  "#ffffff", // White (for dark mode)
] as const;

export interface Bounds2D {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export function resolveStrokeColor(
  stroke: BoardCanvasStroke,
  isDarkTheme: boolean,
  surfaceStyle?: BoardSurfaceStyle,
): string {
  const fromWasm = resolveColorViaEngine(
    stroke.color,
    stroke.colorIndex,
    surfaceStyle ?? "whiteboard",
    isDarkTheme,
  );
  if (fromWasm) return fromWasm;

  const isDarkSurface =
    surfaceStyle === "blackboard" ||
    (isDarkTheme && surfaceStyle !== "whiteboard" && surfaceStyle !== "notebook");
  const chosen =
    stroke.color ??
    BOARD_INK_PALETTE[stroke.colorIndex] ??
    BOARD_INK_PALETTE[0];
  if (isDarkSurface && chosen.toLowerCase() === "#0f172a") return "#f8fafc";
  if (!isDarkSurface && chosen.toLowerCase() === "#ffffff") return "#0f172a";
  return chosen;
}

export function computeStrokeBounds(stroke: BoardCanvasStroke): Bounds2D | null {
  if (!stroke.points.length) return null;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const pt of stroke.points) {
    if (pt.x < minX) minX = pt.x;
    if (pt.y < minY) minY = pt.y;
    if (pt.x > maxX) maxX = pt.x;
    if (pt.y > maxY) maxY = pt.y;
  }

  const pad = Math.max(4, stroke.strokeWidth);
  return {
    minX: minX - pad,
    minY: minY - pad,
    maxX: maxX + pad,
    maxY: maxY + pad,
  };
}

export function computeAllBounds(strokes: BoardCanvasStroke[]): Bounds2D | null {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const stroke of strokes) {
    const b = computeStrokeBounds(stroke);
    if (!b) continue;
    if (b.minX < minX) minX = b.minX;
    if (b.minY < minY) minY = b.minY;
    if (b.maxX > maxX) maxX = b.maxX;
    if (b.maxY > maxY) maxY = b.maxY;
  }

  if (!Number.isFinite(minX)) return null;
  return { minX, minY, maxX, maxY };
}

export function renderSurfaceBackground(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  viewport: ViewportState,
  surfaceStyle: BoardSurfaceStyle,
  isDarkTheme: boolean,
): void {
  ctx.save();
  const isBoardBlack = surfaceStyle === "blackboard";
  const isBoardWhite = surfaceStyle === "whiteboard" || surfaceStyle === "notebook";
  ctx.fillStyle = isBoardBlack
    ? "#0b1512"
    : isBoardWhite
      ? "#ffffff"
      : isDarkTheme
        ? "#090d16"
        : "#ffffff";
  ctx.fillRect(0, 0, width, height);

  if (
    surfaceStyle === "blank" ||
    surfaceStyle === "whiteboard" ||
    surfaceStyle === "blackboard"
  ) {
    ctx.restore();
    return;
  }

  const step = 32 * viewport.zoom;
  if (step < 8) {
    ctx.restore();
    return;
  }

  const offsetX = ((viewport.panX % step) + step) % step;
  const offsetY = ((viewport.panY % step) + step) % step;

  ctx.strokeStyle =
    isDarkTheme && !isBoardWhite
      ? "rgba(148, 163, 184, 0.14)"
      : "rgba(100, 116, 139, 0.18)";
  ctx.lineWidth = 1;

  if (surfaceStyle === "notebook") {
    ctx.beginPath();
    for (let y = offsetY; y < height; y += step) {
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
    }
    ctx.stroke();
  } else if (surfaceStyle === "grid") {
    ctx.beginPath();
    for (let x = offsetX; x < width; x += step) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
    }
    for (let y = offsetY; y < height; y += step) {
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
    }
    ctx.stroke();
  }

  ctx.restore();
}

function drawArrowHead(
  ctx: CanvasRenderingContext2D,
  from: Point2D,
  to: Point2D,
  strokeWidth: number,
): void {
  const angle = Math.atan2(to.y - from.y, to.x - from.x);
  const headLen = Math.max(10, strokeWidth * 3.8);
  ctx.beginPath();
  ctx.moveTo(to.x, to.y);
  ctx.lineTo(
    to.x - headLen * Math.cos(angle - Math.PI / 6),
    to.y - headLen * Math.sin(angle - Math.PI / 6),
  );
  ctx.moveTo(to.x, to.y);
  ctx.lineTo(
    to.x - headLen * Math.cos(angle + Math.PI / 6),
    to.y - headLen * Math.sin(angle + Math.PI / 6),
  );
  ctx.stroke();
}

function drawRegularPolygon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  sides: number,
  startAngle = -Math.PI / 2,
): void {
  ctx.beginPath();
  for (let i = 0; i < sides; i++) {
    const a = startAngle + (i * Math.PI * 2) / sides;
    const x = cx + Math.cos(a) * rx;
    const y = cy + Math.sin(a) * ry;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function drawStarPolygon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  points = 5,
): void {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / points;
    const scale = i % 2 === 0 ? 1 : 0.44;
    const x = cx + Math.cos(a) * rx * scale;
    const y = cy + Math.sin(a) * ry * scale;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function applyOptionalFill(ctx: CanvasRenderingContext2D, fill?: boolean): void {
  if (!fill) return;
  ctx.save();
  ctx.globalAlpha = 0.16;
  ctx.fill();
  ctx.restore();
}

function getSvgPathFromStroke(points: number[][]): string {
  if (!points.length) return "";
  const d: (string | number)[] = [];
  const [first, ...rest] = points;
  d.push("M", first[0], first[1], "Q");
  for (let i = 0; i < rest.length; i++) {
    const curr = rest[i];
    const next = rest[(i + 1) % rest.length];
    d.push(curr[0], curr[1], (curr[0] + next[0]) / 2, (curr[1] + next[1]) / 2);
  }
  d.push("Z");
  return d.join(" ");
}

export function renderStroke(
  ctx: CanvasRenderingContext2D,
  stroke: BoardCanvasStroke,
  isDarkTheme: boolean,
  isSelected = false,
  surfaceStyle?: BoardSurfaceStyle,
): void {
  if (!stroke.points.length) return;

  const color = resolveStrokeColor(stroke, isDarkTheme, surfaceStyle);
  const kind = stroke.kind ?? "freehand";

  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(1, stroke.strokeWidth);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (stroke.isHighlighter) {
    ctx.globalAlpha = 0.34;
    ctx.lineWidth = Math.max(10, stroke.strokeWidth * 3.5);
  }
  if (stroke.penStyle === "dashed" || kind === "dashedLine") {
    ctx.setLineDash([8, 6]);
  }

  const first = stroke.points[0];
  const last = stroke.points[stroke.points.length - 1];
  const minX = Math.min(first.x, last.x);
  const minY = Math.min(first.y, last.y);
  const maxX = Math.max(first.x, last.x);
  const maxY = Math.max(first.y, last.y);
  const w = maxX - minX;
  const h = maxY - minY;
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;

  if (kind === "symbol" && stroke.symbol) {
    renderVectorSymbol(ctx, stroke, color);
  } else if (kind === "text" && stroke.text) {
    const fontSize = Math.max(16, stroke.strokeWidth * 6);
    ctx.font = `500 ${fontSize}px ui-sans-serif, system-ui, sans-serif`;
    ctx.textBaseline = "top";
    const lines = stroke.text.split("\n");
    lines.forEach((line, idx) => {
      ctx.fillText(line, first.x, first.y + idx * fontSize * 1.3);
    });
  } else if (kind === "line" || kind === "dashedLine") {
    ctx.beginPath();
    ctx.moveTo(first.x, first.y);
    ctx.lineTo(last.x, last.y);
    ctx.stroke();
  } else if (kind === "arrow") {
    ctx.beginPath();
    ctx.moveTo(first.x, first.y);
    ctx.lineTo(last.x, last.y);
    ctx.stroke();
    drawArrowHead(ctx, first, last, stroke.strokeWidth);
  } else if (kind === "doubleArrow") {
    ctx.beginPath();
    ctx.moveTo(first.x, first.y);
    ctx.lineTo(last.x, last.y);
    ctx.stroke();
    drawArrowHead(ctx, first, last, stroke.strokeWidth);
    drawArrowHead(ctx, last, first, stroke.strokeWidth);
  } else if (kind === "rect") {
    ctx.beginPath();
    ctx.rect(minX, minY, w, h);
    applyOptionalFill(ctx, stroke.fill);
    ctx.stroke();
    if (stroke.diagramMeta?.diagramType === "rectangle") {
      renderRectangleAnnotations(ctx, minX, minY, maxX, maxY, stroke.diagramMeta, color);
    }
  } else if (kind === "roundedRect") {
    const r = Math.min(18, Math.min(w, h) * 0.22);
    ctx.beginPath();
    ctx.roundRect(minX, minY, w, h, r);
    applyOptionalFill(ctx, stroke.fill);
    ctx.stroke();
  } else if (kind === "ellipse") {
    const rx = Math.max(1, w / 2);
    const ry = Math.max(1, h / 2);
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    applyOptionalFill(ctx, stroke.fill);
    ctx.stroke();
    if (
      stroke.diagramMeta?.diagramType === "circle" &&
      Math.abs(rx - ry) <= Math.max(rx, ry) * 0.12
    ) {
      renderCircleAnnotations(
        ctx,
        cx,
        cy,
        (rx + ry) / 2,
        stroke.diagramMeta,
        color,
        stroke.strokeWidth,
      );
    }
  } else if (kind === "triangle") {
    const verts: [Point2D, Point2D, Point2D] = [
      { x: cx, y: minY },
      { x: maxX, y: maxY },
      { x: minX, y: maxY },
    ];
    ctx.beginPath();
    ctx.moveTo(verts[0].x, verts[0].y);
    ctx.lineTo(verts[1].x, verts[1].y);
    ctx.lineTo(verts[2].x, verts[2].y);
    ctx.closePath();
    applyOptionalFill(ctx, stroke.fill);
    ctx.stroke();
    if (stroke.diagramMeta?.diagramType === "triangle") {
      renderTriangleAnnotations(ctx, verts, stroke.diagramMeta, color);
    }
  } else if (kind === "rightTriangle") {
    const verts: [Point2D, Point2D, Point2D] = [
      { x: minX, y: minY },
      { x: minX, y: maxY },
      { x: maxX, y: maxY },
    ];
    ctx.beginPath();
    ctx.moveTo(verts[0].x, verts[0].y);
    ctx.lineTo(verts[1].x, verts[1].y);
    ctx.lineTo(verts[2].x, verts[2].y);
    ctx.closePath();
    applyOptionalFill(ctx, stroke.fill);
    ctx.stroke();
    renderRightTriangleAnnotations(
      ctx,
      verts,
      stroke.diagramMeta ?? {
        diagramType: "rightTriangle",
        contextId: stroke.id,
        rightAngleVertexIndex: 1,
        angleSymbols: ["θ", "φ"],
        variables: {},
      },
      color,
      stroke.strokeWidth,
    );
  } else if (kind === "triangleHeight") {
    ctx.beginPath();
    ctx.moveTo(cx, minY);
    ctx.lineTo(maxX, maxY);
    ctx.lineTo(minX, maxY);
    ctx.closePath();
    applyOptionalFill(ctx, stroke.fill);
    ctx.stroke();
    renderTriangleHeightAnnotations(
      ctx,
      minX,
      minY,
      maxX,
      maxY,
      stroke.diagramMeta,
      color,
      stroke.strokeWidth,
    );
  } else if (kind === "diamond") {
    ctx.beginPath();
    ctx.moveTo(cx, minY);
    ctx.lineTo(maxX, cy);
    ctx.lineTo(cx, maxY);
    ctx.lineTo(minX, cy);
    ctx.closePath();
    applyOptionalFill(ctx, stroke.fill);
    ctx.stroke();
  } else if (kind === "pentagon") {
    drawRegularPolygon(ctx, cx, cy, Math.max(1, w / 2), Math.max(1, h / 2), 5);
    applyOptionalFill(ctx, stroke.fill);
    ctx.stroke();
  } else if (kind === "hexagon") {
    drawRegularPolygon(ctx, cx, cy, Math.max(1, w / 2), Math.max(1, h / 2), 6, 0);
    applyOptionalFill(ctx, stroke.fill);
    ctx.stroke();
  } else if (kind === "star") {
    drawStarPolygon(ctx, cx, cy, Math.max(1, w / 2), Math.max(1, h / 2), 5);
    applyOptionalFill(ctx, stroke.fill);
    ctx.stroke();
  } else if (kind === "parallelogram") {
    const skew = w * 0.22;
    ctx.beginPath();
    ctx.moveTo(minX + skew, minY);
    ctx.lineTo(maxX, minY);
    ctx.lineTo(maxX - skew, maxY);
    ctx.lineTo(minX, maxY);
    ctx.closePath();
    applyOptionalFill(ctx, stroke.fill);
    ctx.stroke();
  } else if (kind === "trapezoid") {
    const inset = w * 0.2;
    ctx.beginPath();
    ctx.moveTo(minX + inset, minY);
    ctx.lineTo(maxX - inset, minY);
    ctx.lineTo(maxX, maxY);
    ctx.lineTo(minX, maxY);
    ctx.closePath();
    applyOptionalFill(ctx, stroke.fill);
    ctx.stroke();
  } else if (kind === "polygon" && stroke.points.length >= 3) {
    ctx.beginPath();
    ctx.moveTo(stroke.points[0].x, stroke.points[0].y);
    for (let i = 1; i < stroke.points.length; i++) {
      ctx.lineTo(stroke.points[i].x, stroke.points[i].y);
    }
    ctx.closePath();
    applyOptionalFill(ctx, stroke.fill);
    ctx.stroke();
    if (
      stroke.points.length === 3 &&
      stroke.diagramMeta?.diagramType === "rightTriangle"
    ) {
      renderRightTriangleAnnotations(
        ctx,
        [stroke.points[0], stroke.points[1], stroke.points[2]],
        stroke.diagramMeta,
        color,
        stroke.strokeWidth,
      );
    } else if (
      stroke.points.length === 3 &&
      stroke.diagramMeta?.diagramType === "triangle"
    ) {
      renderTriangleAnnotations(
        ctx,
        [stroke.points[0], stroke.points[1], stroke.points[2]],
        stroke.diagramMeta,
        color,
      );
    }
  } else if (kind === "axes") {
    // 2D Cartesian X/Y axes with arrowheads
    ctx.beginPath();
    ctx.moveTo(minX, cy);
    ctx.lineTo(maxX, cy);
    ctx.moveTo(cx, maxY);
    ctx.lineTo(cx, minY);
    ctx.stroke();
    drawArrowHead(ctx, { x: minX, y: cy }, { x: maxX, y: cy }, stroke.strokeWidth);
    drawArrowHead(ctx, { x: cx, y: maxY }, { x: cx, y: minY }, stroke.strokeWidth);
  } else if (kind === "speechBubble") {
    const bodyH = h * 0.78;
    const r = Math.min(14, Math.min(w, bodyH) * 0.25);
    ctx.beginPath();
    ctx.moveTo(minX + r, minY);
    ctx.lineTo(maxX - r, minY);
    ctx.quadraticCurveTo(maxX, minY, maxX, minY + r);
    ctx.lineTo(maxX, minY + bodyH - r);
    ctx.quadraticCurveTo(maxX, minY + bodyH, maxX - r, minY + bodyH);
    ctx.lineTo(minX + w * 0.38, minY + bodyH);
    ctx.lineTo(minX + w * 0.18, maxY);
    ctx.lineTo(minX + w * 0.22, minY + bodyH);
    ctx.lineTo(minX + r, minY + bodyH);
    ctx.quadraticCurveTo(minX, minY + bodyH, minX, minY + bodyH - r);
    ctx.lineTo(minX, minY + r);
    ctx.quadraticCurveTo(minX, minY, minX + r, minY);
    ctx.closePath();
    applyOptionalFill(ctx, stroke.fill);
    ctx.stroke();
  } else if (stroke.penStyle === "handwriting") {
    // Crisp, legible vector handwriting strokes without perfect-freehand blob inflation
    const pts = stroke.points;
    ctx.beginPath();
    if (pts.length === 1) {
      ctx.arc(pts[0].x, pts[0].y, Math.max(1, stroke.strokeWidth * 0.55), 0, Math.PI * 2);
      ctx.fill();
    } else if (pts.length === 2) {
      ctx.moveTo(pts[0].x, pts[0].y);
      ctx.lineTo(pts[1].x, pts[1].y);
      ctx.stroke();
    } else {
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length - 1; i++) {
        const midX = (pts[i].x + pts[i + 1].x) / 2;
        const midY = (pts[i].y + pts[i + 1].y) / 2;
        ctx.quadraticCurveTo(pts[i].x, pts[i].y, midX, midY);
      }
      const last = pts[pts.length - 1];
      ctx.lineTo(last.x, last.y);
      ctx.stroke();
    }
  } else {
    // Pressure-sensitive smooth ink via perfect-freehand tuned per pen style
    const inputPoints = stroke.points.map((pt) => {
      const pressure = (pt as { x: number; y: number; pressure?: number }).pressure;
      return pressure !== undefined ? [pt.x, pt.y, pressure] : [pt.x, pt.y];
    });
    const hasRealPressure = stroke.points.some(
      (pt) => (pt as { pressure?: number }).pressure !== undefined,
    );

    const penStyle = stroke.penStyle ?? "ballpoint";
    const isFountain = penStyle === "fountain";
    const isPencil = penStyle === "pencil";

    if (isPencil) {
      ctx.globalAlpha = 0.72;
    }

    const outline = getStroke(inputPoints, {
      size: stroke.isHighlighter
        ? Math.max(14, stroke.strokeWidth * 4)
        : isFountain
          ? Math.max(2.6, stroke.strokeWidth * 2.1)
          : isPencil
            ? Math.max(1.8, stroke.strokeWidth * 1.45)
            : Math.max(1.8, stroke.strokeWidth * 1.65),
      thinning: stroke.isHighlighter
        ? 0
        : isFountain
          ? 0.72
          : isPencil
            ? 0.28
            : 0.16,
      smoothing: isFountain ? 0.65 : isPencil ? 0.32 : 0.62,
      streamline: isFountain ? 0.56 : isPencil ? 0.34 : 0.42,
      start: isFountain ? { taper: 14, cap: true } : { cap: true },
      end: isFountain ? { taper: 20, cap: true } : { cap: true },
      simulatePressure: !hasRealPressure,
    });
    const pathData = getSvgPathFromStroke(outline);
    if (pathData) {
      ctx.fill(new Path2D(pathData));
    }
  }

  if (isSelected) {
    const bounds = computeStrokeBounds(stroke);
    if (bounds) {
      ctx.setLineDash([4, 4]);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = "#3b82f6";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(
        bounds.minX,
        bounds.minY,
        bounds.maxX - bounds.minX,
        bounds.maxY - bounds.minY,
      );
    }
  }

  ctx.restore();
}

export function renderBoardFrame(
  ctx: CanvasRenderingContext2D,
  cssWidth: number,
  cssHeight: number,
  dpr: number,
  viewport: ViewportState,
  surfaceStyle: BoardSurfaceStyle,
  strokes: BoardCanvasStroke[],
  activeStroke: BoardCanvasStroke | null,
  selectedIds: ReadonlySet<string>,
  activeLassoPoints: Point2D[] | null,
  isDarkTheme: boolean,
  committedLassoPoints: Point2D[] | null = null,
): void {
  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  renderSurfaceBackground(
    ctx,
    cssWidth,
    cssHeight,
    viewport,
    surfaceStyle,
    isDarkTheme,
  );

  // World-space transform
  ctx.translate(viewport.panX, viewport.panY);
  ctx.scale(viewport.zoom, viewport.zoom);

  const hasCommittedLasso = Boolean(
    committedLassoPoints && committedLassoPoints.length >= 3,
  );

  for (const stroke of strokes) {
    renderStroke(
      ctx,
      stroke,
      isDarkTheme,
      // When a freehand area lasso is active, render the unified lasso area instead of per-stroke boxes
      hasCommittedLasso ? false : selectedIds.has(stroke.id),
      surfaceStyle,
    );
  }

  if (activeStroke) {
    renderStroke(ctx, activeStroke, isDarkTheme, false, surfaceStyle);
  }

  const lassoToDraw =
    activeLassoPoints && activeLassoPoints.length > 1
      ? activeLassoPoints
      : hasCommittedLasso
        ? committedLassoPoints
        : null;

  if (lassoToDraw && lassoToDraw.length > 1) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(lassoToDraw[0].x, lassoToDraw[0].y);
    for (let i = 1; i < lassoToDraw.length; i++) {
      ctx.lineTo(lassoToDraw[i].x, lassoToDraw[i].y);
    }
    ctx.closePath();
    ctx.fillStyle = hasCommittedLasso && !activeLassoPoints
      ? "rgba(59, 130, 246, 0.09)"
      : "rgba(59, 130, 246, 0.12)";
    ctx.fill();
    ctx.strokeStyle = "#3b82f6";
    ctx.lineWidth = (hasCommittedLasso && !activeLassoPoints ? 1.75 : 1.5) / viewport.zoom;
    ctx.setLineDash([6 / viewport.zoom, 4 / viewport.zoom]);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}
