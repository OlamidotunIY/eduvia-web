import type { BoardCanvasStroke, BoardDiagramMeta } from "@/shared/domain";
import type { Point2D } from "./viewport-transform";

function unitVec(
  from: Point2D,
  to: Point2D,
): { x: number; y: number; len: number } {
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
  alpha = 1,
): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `600 ${fontSize}px "Cambria Math", Cambria, "Times New Roman", serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.restore();
}

/**
 * Draw text rotated cleanly parallel to an edge at parametric position `t` (0..1 from p to q),
 * sitting cleanly along the line (always right-side-up).
 */
function drawRotatedEdgeLabel(
  ctx: CanvasRenderingContext2D,
  text: string,
  p: Point2D,
  q: Point2D,
  centroid: Point2D,
  offsetOutward: number,
  color: string,
  fontSize = 13,
  alpha = 1,
  italic = false,
  t = 0.5,
): void {
  const u = unitVec(p, q);
  if (u.len < 28) return;

  const mx = p.x + (q.x - p.x) * t;
  const my = p.y + (q.y - p.y) * t;

  // Outward unit normal pointing away from the shape's centroid
  let nx = -u.y;
  let ny = u.x;
  if (nx * (mx - centroid.x) + ny * (my - centroid.y) < 0) {
    nx = -nx;
    ny = -ny;
  }

  let angle = Math.atan2(q.y - p.y, q.x - p.x);
  if (angle > Math.PI / 2) angle -= Math.PI;
  if (angle < -Math.PI / 2) angle += Math.PI;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(mx + nx * offsetOutward, my + ny * offsetOutward);
  ctx.rotate(angle);
  ctx.font = `${italic ? "italic 500" : "600"} ${fontSize}px "Cambria Math", Cambria, "Times New Roman", serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = color;
  ctx.fillText(text, 0, 0);
  ctx.restore();
}

/**
 * Angles always show value + '°' ONLY (never 'θ = 32' or '32 degrees').
 * If no value is set yet, displays the angle symbol (e.g. 'θ').
 */
function formatAngleDisplay(
  symbol: string,
  variables: Record<string, string>,
): string {
  const raw = variables[symbol]?.trim();
  if (!raw) return symbol;
  const cleaned = raw.replace(/\s*(degrees?|deg|°)\s*$/i, "").trim();
  return cleaned ? `${cleaned}°` : symbol;
}

/**
 * Side/length values show value + unit ONLY (never 'b = 5').
 * Uses custom unit if typed (e.g. '5 m', '12 km'), otherwise appends default unit ('cm').
 * If no value is set yet, displays the variable symbol (e.g. 'a', 'b', 'c').
 */
function formatLengthDisplay(
  symbol: string,
  variables: Record<string, string>,
  defaultUnit = "cm",
): string {
  const raw = variables[symbol]?.trim();
  if (!raw) return symbol;
  // Pure numeric value -> append default unit
  if (/^-?\d+(?:\.\d+)?$/.test(raw)) {
    return defaultUnit ? `${raw} ${defaultUnit}` : raw;
  }
  return raw;
}

/**
 * Draw automatic 90-degree corner square, acute angle arcs (values in °),
 * rotated side values sitting cleanly along each edge, and optional tiny
 * trig role labels (Hypotenuse, Opposite, Adjacent) sitting along their lines.
 */
export function renderRightTriangleAnnotations(
  ctx: CanvasRenderingContext2D,
  vertices: [Point2D, Point2D, Point2D],
  meta: BoardDiagramMeta,
  color: string,
  strokeWidth: number,
): void {
  const rIdx = meta.rightAngleVertexIndex ?? 1;
  const R = vertices[rIdx];
  const A = vertices[(rIdx + 1) % 3];
  const B = vertices[(rIdx + 2) % 3];

  const uA = unitVec(R, A);
  const uB = unitVec(R, B);
  const minLeg = Math.min(uA.len, uB.len);
  if (minLeg < 26) return;

  const vars = meta.variables ?? {};
  const defaultUnit = meta.defaultUnit ?? "cm";
  const [symA, symB] = meta.angleSymbols ?? ["θ", "φ"];
  const showValues = meta.showLabels !== false;
  const showTrigRoles = meta.showTrigRoles !== false;

  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.2, strokeWidth * 0.72);
  ctx.setLineDash([]);

  // 1. Always render crisp 90-degree right-angle square inside vertex R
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

  // 2. Acute angle arcs + values (in °) at A and B
  if (showValues) {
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

      let delta = a2 - a1;
      while (delta > Math.PI) delta -= Math.PI * 2;
      while (delta < -Math.PI) delta += Math.PI * 2;
      const anticlockwise = delta < 0;

      ctx.beginPath();
      ctx.arc(vertex.x, vertex.y, arcR, a1, a2, anticlockwise);
      ctx.stroke();

      const midAngle = a1 + delta / 2;
      const labelDist = arcR + 15;
      const lx = vertex.x + Math.cos(midAngle) * labelDist;
      const ly = vertex.y + Math.sin(midAngle) * labelDist;
      drawLabel(ctx, formatAngleDisplay(symbol, vars), lx, ly, color, 13);
    };

    drawAngleArc(A, R, B, symA);
    drawAngleArc(B, R, A, symB);
  }

  // 3. Side values & tiny trig role labels (Hypotenuse, Opposite, Adjacent) sitting parallel along each edge
  const centroid = {
    x: (R.x + A.x + B.x) / 3,
    y: (R.y + A.y + B.y) / 3,
  };

  // Orientation-independent parametric placement (works for ANY right-angle triangle orientation!):
  // - Value labels sit centered (t = 0.5) along each edge
  // - Adjacent sits directly on edge R->A near the 90-deg corner R (t = 0.22)
  // - Opposite sits directly on edge R->B near the second angle φ at B (t = 0.78)
  // - Hypotenuse sits directly on edge B->A near angle θ at A (t = 0.78)
  const edges: Array<{
    p: Point2D;
    q: Point2D;
    sym: string;
    role: string;
    roleT: number;
  }> = [
    { p: R, q: A, sym: "a", role: "Adjacent", roleT: 0.22 },
    { p: R, q: B, sym: "b", role: "Opposite", roleT: 0.78 },
    { p: B, q: A, sym: "c", role: "Hypotenuse", roleT: 0.78 },
  ];

  for (const edge of edges) {
    const edgeLen = unitVec(edge.p, edge.q).len;
    if (showValues) {
      drawRotatedEdgeLabel(
        ctx,
        formatLengthDisplay(edge.sym, vars, defaultUnit),
        edge.p,
        edge.q,
        centroid,
        13,
        color,
        13,
        1,
        false,
        0.5,
      );
    }
    if (showTrigRoles && edgeLen >= 64) {
      drawRotatedEdgeLabel(
        ctx,
        edge.role,
        edge.p,
        edge.q,
        centroid,
        12,
        color,
        9.5,
        0.74,
        true,
        edge.roleT,
      );
    }
  }

  ctx.restore();
}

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
  const defaultUnit = meta?.defaultUnit ?? "cm";

  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.2, strokeWidth * 0.72);

  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.moveTo(cx, minY);
  ctx.lineTo(cx, maxY);
  ctx.stroke();

  ctx.setLineDash([]);
  const sq = Math.max(8, Math.min(14, Math.min(w, h) * 0.14));
  ctx.beginPath();
  ctx.moveTo(cx, maxY - sq);
  ctx.lineTo(cx + sq, maxY - sq);
  ctx.lineTo(cx + sq, maxY);
  ctx.stroke();

  drawLabel(
    ctx,
    formatLengthDisplay("h", vars, defaultUnit),
    cx + 20,
    (minY + maxY) / 2,
    color,
    13,
  );
  drawLabel(
    ctx,
    formatLengthDisplay("b", vars, defaultUnit),
    cx,
    maxY + 15,
    color,
    13,
  );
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
  const defaultUnit = meta.defaultUnit ?? "cm";
  const centroid = {
    x: (vertices[0].x + vertices[1].x + vertices[2].x) / 3,
    y: (vertices[0].y + vertices[1].y + vertices[2].y) / 3,
  };
  const labels = ["a", "b", "c"];
  for (let i = 0; i < 3; i++) {
    drawRotatedEdgeLabel(
      ctx,
      formatLengthDisplay(labels[i], vars, defaultUnit),
      vertices[i],
      vertices[(i + 1) % 3],
      centroid,
      14,
      color,
      13,
      1,
      false,
    );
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
  const defaultUnit = meta.defaultUnit ?? "cm";
  const centroid = { x: (minX + maxX) / 2, y: (minY + maxY) / 2 };

  drawRotatedEdgeLabel(
    ctx,
    formatLengthDisplay("l", vars, defaultUnit),
    { x: minX, y: maxY },
    { x: maxX, y: maxY },
    centroid,
    14,
    color,
    13,
    1,
    false,
  );
  drawRotatedEdgeLabel(
    ctx,
    formatLengthDisplay("w", vars, defaultUnit),
    { x: maxX, y: minY },
    { x: maxX, y: maxY },
    centroid,
    14,
    color,
    13,
    1,
    false,
  );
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
  const defaultUnit = meta.defaultUnit ?? "cm";

  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(1.2, strokeWidth * 0.72);

  ctx.beginPath();
  ctx.arc(cx, cy, 2.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + r, cy);
  ctx.stroke();

  ctx.setLineDash([]);
  drawLabel(
    ctx,
    formatLengthDisplay("r", vars, defaultUnit),
    cx + r * 0.5,
    cy - 12,
    color,
    13,
  );
  ctx.restore();
}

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
