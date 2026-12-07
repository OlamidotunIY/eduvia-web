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
): string {
  if (stroke.color) return stroke.color;
  const fallback =
    BOARD_INK_PALETTE[stroke.colorIndex] ?? BOARD_INK_PALETTE[0];
  if (isDarkTheme && fallback === "#0f172a") return "#f8fafc";
  if (!isDarkTheme && fallback === "#ffffff") return "#0f172a";
  return fallback;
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
  ctx.fillStyle = isDarkTheme ? "#090d16" : "#ffffff";
  ctx.fillRect(0, 0, width, height);

  if (surfaceStyle === "blank") {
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

  ctx.strokeStyle = isDarkTheme
    ? "rgba(148, 163, 184, 0.14)"
    : "rgba(100, 116, 139, 0.16)";
  ctx.fillStyle = isDarkTheme
    ? "rgba(148, 163, 184, 0.28)"
    : "rgba(100, 116, 139, 0.30)";
  ctx.lineWidth = 1;

  if (surfaceStyle === "ruled") {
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
  } else if (surfaceStyle === "dot") {
    const radius = Math.max(1, Math.min(2, viewport.zoom * 1.2));
    for (let x = offsetX; x < width; x += step) {
      for (let y = offsetY; y < height; y += step) {
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }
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

export function renderStroke(
  ctx: CanvasRenderingContext2D,
  stroke: BoardCanvasStroke,
  isDarkTheme: boolean,
  isSelected = false,
): void {
  if (!stroke.points.length) return;

  const color = resolveStrokeColor(stroke, isDarkTheme);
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
  } else if (kind === "rectangle") {
    const w = last.x - first.x;
    const h = last.y - first.y;
    if (stroke.fill) {
      ctx.save();
      ctx.globalAlpha = 0.14;
      ctx.fillRect(first.x, first.y, w, h);
      ctx.restore();
    }
    ctx.strokeRect(first.x, first.y, w, h);
  } else if (kind === "circle") {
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
    // Smooth quadratic freehand curve
    ctx.beginPath();
    ctx.moveTo(first.x, first.y);
    if (stroke.points.length === 1) {
      ctx.lineTo(first.x + 0.1, first.y + 0.1);
    } else {
      for (let i = 1; i < stroke.points.length - 1; i++) {
        const curr = stroke.points[i];
        const next = stroke.points[i + 1];
        const midX = (curr.x + next.x) / 2;
        const midY = (curr.y + next.y) / 2;
        ctx.quadraticCurveTo(curr.x, curr.y, midX, midY);
      }
      ctx.lineTo(last.x, last.y);
    }
    ctx.stroke();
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
    renderStroke(ctx, stroke, isDarkTheme, selectedIds.has(stroke.id));
  }

  if (activeStroke) {
    renderStroke(ctx, activeStroke, isDarkTheme, false);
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
