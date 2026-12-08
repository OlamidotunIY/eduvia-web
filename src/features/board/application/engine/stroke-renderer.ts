import { getStroke } from "perfect-freehand";
import type { BoardCanvasStroke, BoardSurfaceStyle } from "@/shared/domain";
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

  ctx.strokeStyle = isDarkTheme && !isBoardWhite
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
  const headLen = Math.max(10, strokeWidth * 4);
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
  if (stroke.penStyle === "dashed") {
    ctx.setLineDash([8, 6]);
  }

  const first = stroke.points[0];
  const last = stroke.points[stroke.points.length - 1];

  if (kind === "text" && stroke.text) {
    const fontSize = Math.max(16, stroke.strokeWidth * 6);
    ctx.font = `500 ${fontSize}px ui-sans-serif, system-ui, sans-serif`;
    ctx.textBaseline = "top";
    const lines = stroke.text.split("\n");
    lines.forEach((line, idx) => {
      ctx.fillText(line, first.x, first.y + idx * fontSize * 1.3);
    });
  } else if (kind === "line") {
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
  } else if (kind === "rect") {
    const w = last.x - first.x;
    const h = last.y - first.y;
    if (stroke.fill) {
      ctx.save();
      ctx.globalAlpha = 0.14;
      ctx.fillRect(first.x, first.y, w, h);
      ctx.restore();
    }
    ctx.strokeRect(first.x, first.y, w, h);
  } else if (kind === "ellipse") {
    const cx = (first.x + last.x) / 2;
    const cy = (first.y + last.y) / 2;
    const rx = Math.abs(last.x - first.x) / 2;
    const ry = Math.abs(last.y - first.y) / 2;
    ctx.beginPath();
    ctx.ellipse(cx, cy, Math.max(1, rx), Math.max(1, ry), 0, 0, Math.PI * 2);
    if (stroke.fill) {
      ctx.save();
      ctx.globalAlpha = 0.14;
      ctx.fill();
      ctx.restore();
    }
    ctx.stroke();
  } else {
    // Pressure-sensitive smooth calligraphy ink via perfect-freehand
    const inputPoints = stroke.points.map((pt) => {
      const pressure = (pt as { x: number; y: number; pressure?: number }).pressure;
      return pressure !== undefined ? [pt.x, pt.y, pressure] : [pt.x, pt.y];
    });
    const hasRealPressure = stroke.points.some(
      (pt) => (pt as { pressure?: number }).pressure !== undefined,
    );
    const outline = getStroke(inputPoints, {
      size: stroke.isHighlighter
        ? Math.max(14, stroke.strokeWidth * 4)
        : Math.max(2.5, stroke.strokeWidth * 1.8),
      thinning: stroke.isHighlighter ? 0 : 0.45,
      smoothing: 0.55,
      streamline: 0.5,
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
  marqueeRect: Bounds2D | null,
  isDarkTheme: boolean,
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

  for (const stroke of strokes) {
    renderStroke(
      ctx,
      stroke,
      isDarkTheme,
      selectedIds.has(stroke.id),
      surfaceStyle,
    );
  }

  if (activeStroke) {
    renderStroke(ctx, activeStroke, isDarkTheme, false, surfaceStyle);
  }

  if (marqueeRect) {
    ctx.save();
    ctx.fillStyle = "rgba(59, 130, 246, 0.12)";
    ctx.strokeStyle = "#3b82f6";
    ctx.lineWidth = 1.25 / viewport.zoom;
    ctx.setLineDash([4 / viewport.zoom, 4 / viewport.zoom]);
    const w = marqueeRect.maxX - marqueeRect.minX;
    const h = marqueeRect.maxY - marqueeRect.minY;
    ctx.fillRect(marqueeRect.minX, marqueeRect.minY, w, h);
    ctx.strokeRect(marqueeRect.minX, marqueeRect.minY, w, h);
    ctx.restore();
  }

  ctx.restore();
}
