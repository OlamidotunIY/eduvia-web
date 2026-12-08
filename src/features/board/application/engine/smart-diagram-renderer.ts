import type { BoardCanvasStroke, BoardDiagramMeta } from "@/shared/domain";
import type { Point2D } from "./viewport-transform";

function unitVec(from: Point2D, to: Point2D): { x: number; y: number; len: number } {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const len = Math.hypot(dx, dy);
  if (len < 1e-4) return { x: 1, y: 0, len: 0 };
  return { x: dx / len, y: dy / len, len };
}

function drawLabel(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  color: string,
  fontSize = 13,
): void {
  ctx.save();
  ctx.font = `600 ${fontSize}px "Cambria Math", Cambria, "Times New Roman", serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.restore();
}

function formatVarLabel(symbol: string, variables: Record<string, string>): string {
  const val = variables[symbol]?.trim();
  return val ? `${symbol} = ${val}` : symbol;
}

/**
 * Draw automatic 90-degree corner square, two acute angle arcs (θ, φ),
 * and outward side labels (a, b, c) for any right-angle triangle in any orientation.
 */
export function renderRightTriangleAnnotations(
  ctx: CanvasRenderingContext2D,
  vertices: [Point2D, Point2D, Point2D],
  meta: BoardDiagramMeta,
  color: string,
  strokeWidth: number,
): void {
  if (meta.showLabels === false) return;
  const rIdx = meta.rightAngleVertexIndex ?? 1;
  const R = vertices[rIdx];
  const A = vertices[(rIdx + 1) % 3];
  const B = vertices[(rIdx + 2) % 3];

  const uA = unitVec(R, A);
  const uB = unitVec(R, B);
  const minLeg = Math.min(uA.len, uB.len);
  if (minLeg < 26) return;

  const vars = meta.variables ?? {};
  const [symA, symB] = meta.angleSymbols ?? ["θ", "φ"];

  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.2, strokeWidth * 0.72);
  ctx.setLineDash([]);

  // 1. Crisp 90-degree right-angle square inside vertex R
  const sq = Math.max(9, Math.min(18, minLeg * 0.17));
  const p1 = { x: R.x + uA.x * sq, y: R.y + uA.y * sq };
  const p2 = {
    x: R.x + (uA.x + uB.x) * sq,
    y: R.y + (uA.y + uB.y) * sq,
  };
  const p3 = { x: R.x + uB.x * sq, y: R.y + uB.y * sq };
  ctx.beginPath();
  ctx.moveTo(p1.x, p1.y);
  ctx.lineTo(p2.x, p2.y);
  ctx.lineTo(p3.x, p3.y);
  ctx.stroke();

  // 2. Acute angle arcs + reactive labels at A (θ) and B (φ)
  const drawAngleArc = (
    vertex: Point2D,
    other1: Point2D,
    other2: Point2D,
    symbol: string,
  ) => {
    const v1 = unitVec(vertex, other1);
    const v2 = unitVec(vertex, other2);
    const arcR = Math.max(14, Math.min(26, Math.min(v1.len, v2.len) * 0.24));
    const a1 = Math.atan2(v1.y, v1.x);
    const a2 = Math.atan2(v2.y, v2.x);

    // Choose the shorter interior arc direction
    let delta = a2 - a1;
    while (delta > Math.PI) delta -= Math.PI * 2;
    while (delta < -Math.PI) delta += Math.PI * 2;
    const anticlockwise = delta < 0;

    ctx.beginPath();
    ctx.arc(vertex.x, vertex.y, arcR, a1, a2, anticlockwise);
    ctx.stroke();

    // Place symbol neatly along interior angle bisector
    const midAngle = a1 + delta / 2;
    const labelDist = arcR + 15;
    const lx = vertex.x + Math.cos(midAngle) * labelDist;
    const ly = vertex.y + Math.sin(midAngle) * labelDist;
    drawLabel(ctx, formatVarLabel(symbol, vars), lx, ly, color, 13);
  };

  drawAngleArc(A, R, B, symA);
  drawAngleArc(B, R, A, symB);

  // 3. Side labels (a = leg R-A, b = leg R-B, c = hypotenuse A-B) placed outside edges
  const centroid = {
    x: (R.x + A.x + B.x) / 3,
    y: (R.y + A.y + B.y) / 3,
  };

  const drawSideLabel = (p: Point2D, q: Point2D, symbol: string) => {
    const mx = (p.x + q.x) / 2;
    const my = (p.y + q.y) / 2;
    const u = unitVec(p, q);
    if (u.len < 34) return;
    // Two candidate normals; pick the one pointing AWAY from the centroid
    let nx = -u.y;
    let ny = u.x;
    if (nx * (mx - centroid.x) + ny * (my - centroid.y) < 0) {
      nx = -nx;
      ny = -ny;
    }
    const offset = 15;
    drawLabel(
      ctx,
      formatVarLabel(symbol, vars),
      mx + nx * offset,
      my + ny * offset,
      color,
      13,
    );
  };

  drawSideLabel(R, A, "a");
  drawSideLabel(R, B, "b");
  drawSideLabel(A, B, "c");

  ctx.restore();
}

/**
 * Draw dashed altitude line + 90-deg foot square + reactive 'h' and 'b' labels
 * for a Triangle with Height diagram.
 */
export function renderTriangleHeightAnnotations(
  ctx: CanvasRenderingContext2D,
  minX: number,
  minY: number,
  maxX: number,
  maxY: number,
  meta: BoardDiagramMeta | undefined,
  color: string,
  strokeWidth: number,
): void {
  if (meta?.showLabels === false) return;
  const w = maxX - minX;
  const h = maxY - minY;
  if (w < 30 || h < 24) return;

  const cx = (minX + maxX) / 2;
  const vars = meta?.variables ?? {};

  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.2, strokeWidth * 0.72);

  // Dashed perpendicular height line
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.moveTo(cx, minY);
  ctx.lineTo(cx, maxY);
  ctx.stroke();

  // Crisp 90-deg square at foot of altitude
  ctx.setLineDash([]);
  const sq = Math.max(8, Math.min(14, Math.min(w, h) * 0.14));
  ctx.beginPath();
  ctx.moveTo(cx, maxY - sq);
  ctx.lineTo(cx + sq, maxY - sq);
  ctx.lineTo(cx + sq, maxY);
  ctx.stroke();

  drawLabel(ctx, formatVarLabel("h", vars), cx + 18, (minY + maxY) / 2, color, 13);
  drawLabel(ctx, formatVarLabel("b", vars), cx, maxY + 15, color, 13);
  ctx.restore();
}

export function renderTriangleAnnotations(
  ctx: CanvasRenderingContext2D,
  vertices: [Point2D, Point2D, Point2D],
  meta: BoardDiagramMeta,
  color: string,
): void {
  if (meta.showLabels === false) return;
  const vars = meta.variables ?? {};
  const centroid = {
    x: (vertices[0].x + vertices[1].x + vertices[2].x) / 3,
    y: (vertices[0].y + vertices[1].y + vertices[2].y) / 3,
  };
  const labels = ["a", "b", "c"];
  for (let i = 0; i < 3; i++) {
    const p = vertices[i];
    const q = vertices[(i + 1) % 3];
    const u = unitVec(p, q);
    if (u.len < 32) continue;
    const mx = (p.x + q.x) / 2;
    const my = (p.y + q.y) / 2;
    let nx = -u.y;
    let ny = u.x;
    if (nx * (mx - centroid.x) + ny * (my - centroid.y) < 0) {
      nx = -nx;
      ny = -ny;
    }
    drawLabel(ctx, formatVarLabel(labels[i], vars), mx + nx * 15, my + ny * 15, color, 13);
  }
}

export function renderRectangleAnnotations(
  ctx: CanvasRenderingContext2D,
  minX: number,
  minY: number,
  maxX: number,
  maxY: number,
  meta: BoardDiagramMeta,
  color: string,
): void {
  if (meta.showLabels === false) return;
  const w = maxX - minX;
  const h = maxY - minY;
  if (w < 24 || h < 24) return;
  const vars = meta.variables ?? {};
  drawLabel(ctx, formatVarLabel("l", vars), (minX + maxX) / 2, maxY + 15, color, 13);
  drawLabel(ctx, formatVarLabel("w", vars), maxX + 18, (minY + maxY) / 2, color, 13);
}

export function renderCircleAnnotations(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  meta: BoardDiagramMeta,
  color: string,
  strokeWidth: number,
): void {
  if (meta.showLabels === false || r < 18) return;
  const vars = meta.variables ?? {};
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(1.2, strokeWidth * 0.72);

  // Center dot
  ctx.beginPath();
  ctx.arc(cx, cy, 2.5, 0, Math.PI * 2);
  ctx.fill();

  // Dashed radius line
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + r, cy);
  ctx.stroke();

  ctx.setLineDash([]);
  drawLabel(ctx, formatVarLabel("r", vars), cx + r * 0.5, cy - 12, color, 13);
  ctx.restore();
}

/**
 * Render a crisp textbook-grade vector math/science/set symbol inside the stroke's bounding box.
 */
export function renderVectorSymbol(
  ctx: CanvasRenderingContext2D,
  stroke: BoardCanvasStroke,
  color: string,
): void {
  const sym = stroke.symbol ?? "";
  if (!sym || stroke.points.length < 2) return;

  const first = stroke.points[0];
  const last = stroke.points[stroke.points.length - 1];
  const minX = Math.min(first.x, last.x);
  const minY = Math.min(first.y, last.y);
  const maxX = Math.max(first.x, last.x);
  const maxY = Math.max(first.y, last.y);
  const w = Math.max(14, maxX - minX);
  const h = Math.max(14, maxY - minY);
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;

  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // Custom geometric 6-ray asterisk '*' so it always looks razor-sharp at any size
  if (sym === "*") {
    const r = Math.max(7, Math.min(w, h) * 0.48);
    ctx.lineWidth = Math.max(1.8, stroke.strokeWidth * 0.9);
    for (let i = 0; i < 3; i++) {
      const a = Math.PI / 2 + (i * Math.PI) / 3;
      ctx.beginPath();
      ctx.moveTo(cx - Math.cos(a) * r, cy - Math.sin(a) * r);
      ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  const fontSize = Math.max(20, Math.min(96, Math.round(Math.max(w, h) * 0.95)));
  ctx.font = `500 ${fontSize}px "Cambria Math", Cambria, "STIX Two Math", "Times New Roman", serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(sym, cx, cy);
  ctx.restore();
}
