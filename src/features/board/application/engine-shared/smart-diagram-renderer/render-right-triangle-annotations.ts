/**
 * Renders full textbook-grade annotations onto any right-triangle stroke regardless of
 * rotation or vertex ordering.
 *
 * The renderer performs three coordinated passes:
 *   1. Draws the perpendicular 90° corner square anchored inside the right-angle vertex `R`.
 *   2. Draws acute angle arcs and formatted degree labels (`θ` / `φ`) at vertices `A` and `B`.
 *   3. Places rotated side values (`a`, `b`, `c`) centered along each edge alongside subtle
 *      italic trig role labels (`Adjacent`, `Opposite`, `Hypotenuse`) near their reference
 *      corners so labels never collide even on steep or small triangles.
 */
import type { BoardDiagramMeta } from "@/shared/domain";
import type { Point2D } from "../types";
import { drawLabel } from "./draw-label";
import { drawRotatedEdgeLabel } from "./draw-rotated-edge-label";
import { formatAngleDisplay } from "./format-angle-display";
import { formatLengthDisplay } from "./format-length-display";
import { unitVec } from "./unit-vec";

export function renderRightTriangleAnnotations(
  ctx: CanvasRenderingContext2D,
  vertices: [Point2D, Point2D, Point2D],
  meta: BoardDiagramMeta,
  color: string,
  strokeWidth: number,
): void {
  const rIdx = meta.rightAngleVertexIndex ?? 1; // Identify which vertex holds the 90° corner (default index 1).
  const R = vertices[rIdx]; // Extract the right-angle corner point R.
  const A = vertices[(rIdx + 1) % 3]; // Extract the first acute vertex A cycling modulo 3.
  const B = vertices[(rIdx + 2) % 3]; // Extract the second acute vertex B cycling modulo 3.

  const uA = unitVec(R, A); // Compute unit vector and leg length from R to A.
  const uB = unitVec(R, B); // Compute unit vector and leg length from R to B.
  const minLeg = Math.min(uA.len, uB.len); // Measure the shorter leg to size corner squares safely.
  if (minLeg < 26) return; // Skip annotations when the triangle is too small to stay legible.

  const vars = meta.variables ?? {}; // Read variable overrides map or default to empty object.
  const defaultUnit = meta.defaultUnit ?? "cm"; // Resolve default length unit (centimeters unless overridden).
  const [symA, symB] = meta.angleSymbols ?? ["θ", "φ"]; // Destructure acute angle symbols for vertices A and B.
  const showValues = meta.showLabels !== false; // Toggle numeric/symbolic values unless explicitly disabled.
  const showTrigRoles = meta.showTrigRoles !== false; // Toggle trig role words unless explicitly disabled.

  ctx.save(); // Snapshot canvas state before drawing overlay geometry.
  ctx.strokeStyle = color; // Match annotation strokes to the triangle's resolved ink color.
  ctx.lineWidth = Math.max(1.2, strokeWidth * 0.72); // Use a slightly thinner weight than the main perimeter.
  ctx.setLineDash([]); // Ensure corner squares and angle arcs draw as solid lines.

  const sq = Math.max(9, Math.min(18, minLeg * 0.17)); // Scale the 90° marker proportionally to leg length.
  const p1 = { x: R.x + uA.x * sq, y: R.y + uA.y * sq }; // First corner of the square along leg R -> A.
  const p2 = { x: R.x + (uA.x + uB.x) * sq, y: R.y + (uA.y + uB.y) * sq }; // Opposite interior corner of the 90° square.
  const p3 = { x: R.x + uB.x * sq, y: R.y + uB.y * sq }; // Third corner of the square along leg R -> B.
  ctx.beginPath(); // Start path for the two inner edges of the 90° marker.
  ctx.moveTo(p1.x, p1.y); // Begin at leg A intersection.
  ctx.lineTo(p2.x, p2.y); // Draw to the interior diagonal corner.
  ctx.lineTo(p3.x, p3.y); // Finish at leg B intersection.
  ctx.stroke(); // Stroke the crisp 90° corner indicator.

  if (showValues) { // Only draw angle arcs and angle labels when labels are visible.
    const drawAngleArc = ( // Local helper drawing one vertex's shortest interior arc + label.
      vertex: Point2D,
      other1: Point2D,
      other2: Point2D,
      symbol: string,
    ) => {
      const v1 = unitVec(vertex, other1); // Direction toward the first adjacent edge.
      const v2 = unitVec(vertex, other2); // Direction toward the second adjacent edge.
      const arcR = Math.max(14, Math.min(26, Math.min(v1.len, v2.len) * 0.24)); // Clamp arc radius to fit inside vertex.
      const a1 = Math.atan2(v1.y, v1.x); // Polar angle of edge 1.
      const a2 = Math.atan2(v2.y, v2.x); // Polar angle of edge 2.

      let delta = a2 - a1; // Raw signed angular sweep between edges.
      while (delta > Math.PI) delta -= Math.PI * 2; // Wrap sweeps > 180° to take the interior acute path.
      while (delta < -Math.PI) delta += Math.PI * 2; // Wrap sweeps < -180° to take the interior acute path.
      const anticlockwise = delta < 0; // Select arc winding matching the shortest signed delta.

      ctx.beginPath(); // Start path for this acute angle arc.
      ctx.arc(vertex.x, vertex.y, arcR, a1, a2, anticlockwise); // Trace the interior arc between both edges.
      ctx.stroke(); // Stroke the angle arc.

      const midAngle = a1 + delta / 2; // Bisect the interior angle to position the label cleanly.
      const labelDist = arcR + 15; // Place text slightly beyond the arc so it never touches ink.
      const lx = vertex.x + Math.cos(midAngle) * labelDist; // Compute label X along angle bisector.
      const ly = vertex.y + Math.sin(midAngle) * labelDist; // Compute label Y along angle bisector.
      drawLabel(ctx, formatAngleDisplay(symbol, vars), lx, ly, color, 13); // Render formatted degree value or symbol.
    };

    drawAngleArc(A, R, B, symA); // Draw acute angle arc and label at vertex A.
    drawAngleArc(B, R, A, symB); // Draw acute angle arc and label at vertex B.
  }

  const centroid = { // Average all vertices to locate the interior center for outward normals.
    x: (R.x + A.x + B.x) / 3, // Centroid X coordinate.
    y: (R.y + A.y + B.y) / 3, // Centroid Y coordinate.
  };

  const edges: Array<{ // Describe each edge, its length variable, and non-colliding trig role offset.
    p: Point2D;
    q: Point2D;
    sym: string;
    role: string;
    roleT: number;
  }> = [
    { p: R, q: A, sym: "a", role: "Adjacent", roleT: 0.22 }, // Adjacent leg labeled near corner R.
    { p: R, q: B, sym: "b", role: "Opposite", roleT: 0.78 }, // Opposite leg labeled near vertex B.
    { p: B, q: A, sym: "c", role: "Hypotenuse", roleT: 0.78 }, // Hypotenuse labeled near vertex A.
  ];

  for (const edge of edges) { // Iterate all three triangle edges to place labels.
    const edgeLen = unitVec(edge.p, edge.q).len; // Measure edge length to gate tiny role labels.
    if (showValues) { // Render side-length value centered along the edge when enabled.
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
      ); // Draw crisp centered side value or symbol.
    }
    if (showTrigRoles && edgeLen >= 64) { // Render small italic trig role only when edge is long enough.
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
      ); // Draw subtle role label near its non-colliding edge position.
    }
  }

  ctx.restore(); // Restore original canvas context state.
}
