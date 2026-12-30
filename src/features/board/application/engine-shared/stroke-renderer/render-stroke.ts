/**
 * Renders any single `BoardCanvasStroke` primitive onto a world-space Canvas2D context.
 *
 * Handles every Eduvia board primitive: symbols, plain text, lines, dashed lines, single
 * and double arrows, rectangles (with dimension annotations), rounded rects, ellipses/
 * circles (with radius annotations), triangles, right triangles (with 90° square, angle
 * arcs, and trig roles), altitude triangles, diamonds, pentagons, hexagons, stars,
 * parallelograms, trapezoids, arbitrary polygons, Cartesian axes, speech bubbles,
 * crisp vector handwriting strokes, and pressure-sensitive `perfect-freehand` ink.
 * Accepts an injectable `colorResolver` so the Rust/WASM engine and legacy TS engine
 * share this exact renderer without duplicating drawing code.
 */
import { getStroke } from "perfect-freehand";
import type { BoardCanvasStroke, BoardSurfaceStyle } from "@/shared/domain";
import {
  renderCircleAnnotations,
  renderRectangleAnnotations,
  renderRightTriangleAnnotations,
  renderTriangleAnnotations,
  renderTriangleHeightAnnotations,
  renderVectorSymbol,
} from "../smart-diagram-renderer";
import type { Point2D } from "../types";
import { applyOptionalFill } from "./apply-optional-fill";
import { computeStrokeBounds } from "./compute-stroke-bounds";
import { drawArrowHead } from "./draw-arrow-head";
import { drawRegularPolygon } from "./draw-regular-polygon";
import { drawStarPolygon } from "./draw-star-polygon";
import { getSvgPathFromStroke } from "./get-svg-path-from-stroke";
import {
  resolveStrokeColor,
  type StrokeColorResolver,
} from "./resolve-stroke-color";

export function renderStroke(
  ctx: CanvasRenderingContext2D,
  stroke: BoardCanvasStroke,
  isDarkTheme: boolean,
  isSelected = false,
  surfaceStyle?: BoardSurfaceStyle,
  colorResolver: StrokeColorResolver = resolveStrokeColor,
): void {
  if (!stroke.points.length) return; // Skip strokes with no point coordinates.

  const color = colorResolver(stroke, isDarkTheme, surfaceStyle); // Resolve contrast-safe hex color via active engine.
  const kind = stroke.kind ?? "freehand"; // Default missing kind metadata to freehand ink.

  ctx.save(); // Isolate canvas state changes to this single stroke.
  ctx.strokeStyle = color; // Set outline color for geometric and line strokes.
  ctx.fillStyle = color; // Set fill color for symbols, text, and freehand ribbons.
  ctx.lineWidth = Math.max(1, stroke.strokeWidth); // Enforce at least 1px line thickness.
  ctx.lineCap = "round"; // Give open endpoints smooth rounded caps.
  ctx.lineJoin = "round"; // Give polyline corners smooth rounded joins.

  if (stroke.isHighlighter) { // Apply wide translucent styling for highlighter strokes.
    ctx.globalAlpha = 0.34; // Make highlighter ink see-through over text underneath.
    ctx.lineWidth = Math.max(10, stroke.strokeWidth * 3.5); // Widen stroke into a broad chisel tip.
  }
  if (stroke.penStyle === "dashed" || kind === "dashedLine") { // Apply dashed stroke pattern when requested.
    ctx.setLineDash([8, 6]); // Alternate 8px dash with 6px gap.
  }

  const first = stroke.points[0]; // Read start point / first bounding-box corner.
  const last = stroke.points[stroke.points.length - 1]; // Read end point / opposite bounding-box corner.
  const minX = Math.min(first.x, last.x); // Normalized left edge of box primitives.
  const minY = Math.min(first.y, last.y); // Normalized top edge of box primitives.
  const maxX = Math.max(first.x, last.x); // Normalized right edge of box primitives.
  const maxY = Math.max(first.y, last.y); // Normalized bottom edge of box primitives.
  const w = maxX - minX; // Bounding-box width.
  const h = maxY - minY; // Bounding-box height.
  const cx = (minX + maxX) / 2; // Bounding-box horizontal center.
  const cy = (minY + maxY) / 2; // Bounding-box vertical center.

  if (kind === "symbol" && stroke.symbol) { // Render recognized math/Greek symbol glyph.
    renderVectorSymbol(ctx, stroke, color); // Delegate symbol rendering to smart-diagram-renderer.
  } else if (kind === "text" && stroke.text) { // Render multi-line plain text box.
    const fontSize = Math.max(16, stroke.strokeWidth * 6); // Derive readable font size from stroke width.
    ctx.font = `500 ${fontSize}px ui-sans-serif, system-ui, sans-serif`; // Select clean system sans font.
    ctx.textBaseline = "top"; // Anchor lines cleanly from top-left origin.
    stroke.text.split("\n").forEach((line, idx) => { // Draw each newline-separated line vertically.
      ctx.fillText(line, first.x, first.y + idx * fontSize * 1.3); // Offset each line by 1.3x line height.
    });
  } else if (kind === "line" || kind === "dashedLine") { // Render straight line or dashed segment.
    ctx.beginPath(); // Start line path.
    ctx.moveTo(first.x, first.y); // Begin at start point.
    ctx.lineTo(last.x, last.y); // End at finish point.
    ctx.stroke(); // Paint line segment.
  } else if (kind === "arrow") { // Render single-headed arrow.
    ctx.beginPath(); // Start arrow shaft path.
    ctx.moveTo(first.x, first.y); // Begin shaft at start point.
    ctx.lineTo(last.x, last.y); // End shaft at tip.
    ctx.stroke(); // Stroke shaft.
    drawArrowHead(ctx, first, last, stroke.strokeWidth); // Add chevron arrowhead at endpoint.
  } else if (kind === "doubleArrow") { // Render double-headed arrow.
    ctx.beginPath(); // Start shaft path.
    ctx.moveTo(first.x, first.y); // Start at first endpoint.
    ctx.lineTo(last.x, last.y); // Finish at second endpoint.
    ctx.stroke(); // Stroke shaft.
    drawArrowHead(ctx, first, last, stroke.strokeWidth); // Draw arrowhead at end.
    drawArrowHead(ctx, last, first, stroke.strokeWidth); // Draw opposite arrowhead at start.
  } else if (kind === "rect") { // Render rectangle with optional dimension labels.
    ctx.beginPath(); // Start rectangle path.
    ctx.rect(minX, minY, w, h); // Trace axis-aligned rectangle.
    applyOptionalFill(ctx, stroke.fill); // Fill lightly if fill option is enabled.
    ctx.stroke(); // Stroke rectangle outline.
    if (stroke.diagramMeta?.diagramType === "rectangle") { // Draw length/width annotations for math rectangles.
      renderRectangleAnnotations(ctx, minX, minY, maxX, maxY, stroke.diagramMeta, color); // Render l and w edge labels.
    }
  } else if (kind === "roundedRect") { // Render rounded rectangle.
    const r = Math.min(18, Math.min(w, h) * 0.22); // Clamp corner radius cleanly inside smaller axis.
    ctx.beginPath(); // Start rounded rectangle path.
    ctx.roundRect(minX, minY, w, h, r); // Trace rounded box contour.
    applyOptionalFill(ctx, stroke.fill); // Apply optional subtle fill.
    ctx.stroke(); // Stroke rounded border.
  } else if (kind === "ellipse") { // Render ellipse or circle with optional radius annotation.
    const rx = Math.max(1, w / 2); // Enforce positive horizontal radius.
    const ry = Math.max(1, h / 2); // Enforce positive vertical radius.
    ctx.beginPath(); // Start ellipse path.
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); // Trace full 360° ellipse.
    applyOptionalFill(ctx, stroke.fill); // Apply optional fill.
    ctx.stroke(); // Stroke ellipse perimeter.
    if (stroke.diagramMeta?.diagramType === "circle" && Math.abs(rx - ry) <= Math.max(rx, ry) * 0.12) { // Annotate near-circular diagram strokes.
      renderCircleAnnotations(ctx, cx, cy, (rx + ry) / 2, stroke.diagramMeta, color, stroke.strokeWidth); // Render center dot, radius dash, and label.
    }
  } else if (kind === "triangle") { // Render isosceles triangle with optional side labels.
    const verts: [Point2D, Point2D, Point2D] = [{ x: cx, y: minY }, { x: maxX, y: maxY }, { x: minX, y: maxY }]; // Build apex, bottom-right, bottom-left vertices.
    ctx.beginPath(); // Start triangle path.
    ctx.moveTo(verts[0].x, verts[0].y); // Move to top apex.
    ctx.lineTo(verts[1].x, verts[1].y); // Draw right side.
    ctx.lineTo(verts[2].x, verts[2].y); // Draw bottom base.
    ctx.closePath(); // Close left side back to apex.
    applyOptionalFill(ctx, stroke.fill); // Apply optional fill.
    ctx.stroke(); // Stroke triangle perimeter.
    if (stroke.diagramMeta?.diagramType === "triangle") { // Add side labels when metadata requests it.
      renderTriangleAnnotations(ctx, verts, stroke.diagramMeta, color); // Render rotated a/b/c labels.
    }
  } else if (kind === "rightTriangle") { // Render right-angle triangle with trig annotations.
    const verts: [Point2D, Point2D, Point2D] = [{ x: minX, y: minY }, { x: minX, y: maxY }, { x: maxX, y: maxY }]; // Place 90° corner at bottom-left vertex.
    ctx.beginPath(); // Start right-triangle path.
    ctx.moveTo(verts[0].x, verts[0].y); // Move to top-left vertex.
    ctx.lineTo(verts[1].x, verts[1].y); // Drop down vertical leg to 90° corner.
    ctx.lineTo(verts[2].x, verts[2].y); // Extend along horizontal base leg.
    ctx.closePath(); // Close hypotenuse back to top-left.
    applyOptionalFill(ctx, stroke.fill); // Apply optional fill.
    ctx.stroke(); // Stroke triangle outline.
    renderRightTriangleAnnotations(
      ctx,
      verts,
      stroke.diagramMeta ?? { diagramType: "rightTriangle", contextId: stroke.id, rightAngleVertexIndex: 1, angleSymbols: ["θ", "φ"], variables: {} },
      color,
      stroke.strokeWidth,
    ); // Always draw 90° square, angle arcs, and side/role labels.
  } else if (kind === "triangleHeight") { // Render triangle with internal dashed altitude.
    ctx.beginPath(); // Start triangle contour.
    ctx.moveTo(cx, minY); // Move to apex.
    ctx.lineTo(maxX, maxY); // Draw right side.
    ctx.lineTo(minX, maxY); // Draw base.
    ctx.closePath(); // Close left side.
    applyOptionalFill(ctx, stroke.fill); // Apply optional fill.
    ctx.stroke(); // Stroke triangle perimeter.
    renderTriangleHeightAnnotations(ctx, minX, minY, maxX, maxY, stroke.diagramMeta, color, stroke.strokeWidth); // Draw dashed height line, square, h, and b labels.
  } else if (kind === "diamond") { // Render 4-point diamond/rhombus.
    ctx.beginPath(); // Start diamond path.
    ctx.moveTo(cx, minY); // Top corner.
    ctx.lineTo(maxX, cy); // Right corner.
    ctx.lineTo(cx, maxY); // Bottom corner.
    ctx.lineTo(minX, cy); // Left corner.
    ctx.closePath(); // Close back to top.
    applyOptionalFill(ctx, stroke.fill); // Apply optional fill.
    ctx.stroke(); // Stroke outline.
  } else if (kind === "pentagon") { // Render regular 5-sided pentagon.
    drawRegularPolygon(ctx, cx, cy, Math.max(1, w / 2), Math.max(1, h / 2), 5); // Plot 5 vertices.
    applyOptionalFill(ctx, stroke.fill); // Apply optional fill.
    ctx.stroke(); // Stroke outline.
  } else if (kind === "hexagon") { // Render regular 6-sided hexagon.
    drawRegularPolygon(ctx, cx, cy, Math.max(1, w / 2), Math.max(1, h / 2), 6, 0); // Plot 6 flat-top vertices.
    applyOptionalFill(ctx, stroke.fill); // Apply optional fill.
    ctx.stroke(); // Stroke outline.
  } else if (kind === "star") { // Render 5-point star polygon.
    drawStarPolygon(ctx, cx, cy, Math.max(1, w / 2), Math.max(1, h / 2), 5); // Plot alternating tips and valleys.
    applyOptionalFill(ctx, stroke.fill); // Apply optional fill.
    ctx.stroke(); // Stroke outline.
  } else if (kind === "parallelogram") { // Render slanted parallelogram.
    const skew = w * 0.22; // Horizontal slant inset (22% of width).
    ctx.beginPath(); // Start parallelogram path.
    ctx.moveTo(minX + skew, minY); // Top-left shifted right.
    ctx.lineTo(maxX, minY); // Top-right.
    ctx.lineTo(maxX - skew, maxY); // Bottom-right shifted left.
    ctx.lineTo(minX, maxY); // Bottom-left.
    ctx.closePath(); // Close left slanted edge.
    applyOptionalFill(ctx, stroke.fill); // Apply optional fill.
    ctx.stroke(); // Stroke outline.
  } else if (kind === "trapezoid") { // Render symmetric trapezoid.
    const inset = w * 0.2; // Narrow top edge by 20% on each side.
    ctx.beginPath(); // Start trapezoid path.
    ctx.moveTo(minX + inset, minY); // Top-left corner.
    ctx.lineTo(maxX - inset, minY); // Top-right corner.
    ctx.lineTo(maxX, maxY); // Bottom-right corner.
    ctx.lineTo(minX, maxY); // Bottom-left corner.
    ctx.closePath(); // Close left sloped edge.
    applyOptionalFill(ctx, stroke.fill); // Apply optional fill.
    ctx.stroke(); // Stroke outline.
  } else if (kind === "polygon" && stroke.points.length >= 3) { // Render arbitrary multi-vertex polygon.
    ctx.beginPath(); // Start polygon path.
    ctx.moveTo(stroke.points[0].x, stroke.points[0].y); // Begin at first vertex.
    for (let i = 1; i < stroke.points.length; i++) { // Walk all remaining vertices.
      ctx.lineTo(stroke.points[i].x, stroke.points[i].y); // Connect consecutive vertices.
    }
    ctx.closePath(); // Close polygon contour.
    applyOptionalFill(ctx, stroke.fill); // Apply optional fill.
    ctx.stroke(); // Stroke polygon edges.
    if (stroke.points.length === 3 && stroke.diagramMeta?.diagramType === "rightTriangle") { // Render right-triangle annotations if snapped from ink.
      renderRightTriangleAnnotations(ctx, [stroke.points[0], stroke.points[1], stroke.points[2]], stroke.diagramMeta, color, stroke.strokeWidth); // Draw square, arcs, and labels.
    } else if (stroke.points.length === 3 && stroke.diagramMeta?.diagramType === "triangle") { // Render triangle side labels if annotated.
      renderTriangleAnnotations(ctx, [stroke.points[0], stroke.points[1], stroke.points[2]], stroke.diagramMeta, color); // Draw rotated side labels.
    }
  } else if (kind === "axes") { // Render 2D Cartesian X/Y axes with arrowheads.
    ctx.beginPath(); // Start axes path.
    ctx.moveTo(minX, cy); // Start X axis on left.
    ctx.lineTo(maxX, cy); // End X axis on right.
    ctx.moveTo(cx, maxY); // Start Y axis at bottom.
    ctx.lineTo(cx, minY); // End Y axis at top.
    ctx.stroke(); // Stroke both axis shafts.
    drawArrowHead(ctx, { x: minX, y: cy }, { x: maxX, y: cy }, stroke.strokeWidth); // Add +X arrowhead.
    drawArrowHead(ctx, { x: cx, y: maxY }, { x: cx, y: minY }, stroke.strokeWidth); // Add +Y arrowhead.
  } else if (kind === "speechBubble") { // Render rounded callout bubble with bottom-left tail.
    const bodyH = h * 0.78; // Reserve bottom 22% height for the speech tail.
    const r = Math.min(14, Math.min(w, bodyH) * 0.25); // Clamp corner radius cleanly.
    ctx.beginPath(); // Start callout contour.
    ctx.moveTo(minX + r, minY); // Top edge start.
    ctx.lineTo(maxX - r, minY); // Top edge.
    ctx.quadraticCurveTo(maxX, minY, maxX, minY + r); // Top-right corner curve.
    ctx.lineTo(maxX, minY + bodyH - r); // Right edge.
    ctx.quadraticCurveTo(maxX, minY + bodyH, maxX - r, minY + bodyH); // Bottom-right corner curve.
    ctx.lineTo(minX + w * 0.38, minY + bodyH); // Right side of tail opening.
    ctx.lineTo(minX + w * 0.18, maxY); // Tip of speech tail.
    ctx.lineTo(minX + w * 0.22, minY + bodyH); // Left side of tail opening.
    ctx.lineTo(minX + r, minY + bodyH); // Remaining bottom edge.
    ctx.quadraticCurveTo(minX, minY + bodyH, minX, minY + bodyH - r); // Bottom-left corner curve.
    ctx.lineTo(minX, minY + r); // Left edge.
    ctx.quadraticCurveTo(minX, minY, minX + r, minY); // Top-left corner curve.
    ctx.closePath(); // Seal contour.
    applyOptionalFill(ctx, stroke.fill); // Apply optional fill.
    ctx.stroke(); // Stroke bubble outline.
  } else if (stroke.penStyle === "handwriting") { // Render crisp synthesized vector handwriting cleanly.
    const pts = stroke.points; // Shorthand reference to polyline vertices.
    ctx.beginPath(); // Start handwriting stroke path.
    if (pts.length === 1) { // Render single-point dot characters (e.g., i-dots, periods).
      ctx.arc(pts[0].x, pts[0].y, Math.max(1, stroke.strokeWidth * 0.55), 0, Math.PI * 2); // Trace small filled dot.
      ctx.fill(); // Fill dot cleanly.
    } else if (pts.length === 2) { // Render simple two-point segments directly.
      ctx.moveTo(pts[0].x, pts[0].y); // Move to start.
      ctx.lineTo(pts[1].x, pts[1].y); // Line to end.
      ctx.stroke(); // Stroke segment.
    } else { // Smooth multi-point glyph strokes using midpoint quadratic curves.
      ctx.moveTo(pts[0].x, pts[0].y); // Start at first glyph sample.
      for (let i = 1; i < pts.length - 1; i++) { // Curve smoothly through interior samples.
        const midX = (pts[i].x + pts[i + 1].x) / 2; // Midpoint X between consecutive samples.
        const midY = (pts[i].y + pts[i + 1].y) / 2; // Midpoint Y between consecutive samples.
        ctx.quadraticCurveTo(pts[i].x, pts[i].y, midX, midY); // Draw quadratic curve segment.
      }
      ctx.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y); // Finish at the exact final glyph point.
      ctx.stroke(); // Stroke crisp uniform-weight handwriting line.
    }
  } else { // Render pressure-sensitive natural ink via perfect-freehand.
    const inputPoints = stroke.points.map((pt) => { // Convert points into [x, y, pressure?] tuples.
      const pressure = (pt as { x: number; y: number; pressure?: number }).pressure; // Read optional stylus pressure.
      return pressure !== undefined ? [pt.x, pt.y, pressure] : [pt.x, pt.y]; // Omit pressure when absent so simulation kicks in.
    });
    const hasRealPressure = stroke.points.some((pt) => (pt as { pressure?: number }).pressure !== undefined); // Check if hardware stylus supplied pressure values.
    const penStyle = stroke.penStyle ?? "ballpoint"; // Default pen variant to smooth ballpoint.
    const isFountain = penStyle === "fountain"; // Flag expressive tapered fountain pen tuning.
    const isPencil = penStyle === "pencil"; // Flag textured lighter-opacity pencil tuning.

    if (isPencil) ctx.globalAlpha = 0.72; // Give pencil strokes a softer graphite opacity.

    const outline = getStroke(inputPoints, {
      size: stroke.isHighlighter ? Math.max(14, stroke.strokeWidth * 4) : isFountain ? Math.max(2.6, stroke.strokeWidth * 2.1) : isPencil ? Math.max(1.8, stroke.strokeWidth * 1.45) : Math.max(1.8, stroke.strokeWidth * 1.65), // Base ink thickness tuned per pen type.
      thinning: stroke.isHighlighter ? 0 : isFountain ? 0.72 : isPencil ? 0.28 : 0.16, // Velocity/pressure taper strength.
      smoothing: isFountain ? 0.65 : isPencil ? 0.32 : 0.62, // Outline smoothing factor.
      streamline: isFountain ? 0.56 : isPencil ? 0.34 : 0.42, // Pointer jitter stabilization.
      start: isFountain ? { taper: 14, cap: true } : { cap: true }, // Taper fountain pen lead-in.
      end: isFountain ? { taper: 20, cap: true } : { cap: true }, // Taper fountain pen release tail.
      simulatePressure: !hasRealPressure, // Simulate natural tapering when no stylus pressure exists.
    });
    const pathData = getSvgPathFromStroke(outline); // Convert closed outline vertices to smooth SVG path.
    if (pathData) ctx.fill(new Path2D(pathData)); // Fill ink ribbon polygon on canvas.
  }

  if (isSelected) { // Draw dashed blue selection box around individually selected strokes.
    const bounds = computeStrokeBounds(stroke); // Compute padded stroke bounding box.
    if (bounds) { // Ensure stroke had valid points before drawing frame.
      ctx.setLineDash([4, 4]); // Use dashed blue selection border.
      ctx.globalAlpha = 1; // Render selection frame at full opacity even on highlighters.
      ctx.strokeStyle = "#3b82f6"; // Eduvia primary blue highlight color.
      ctx.lineWidth = 1.5; // Thin crisp selection frame stroke.
      ctx.strokeRect(bounds.minX, bounds.minY, bounds.maxX - bounds.minX, bounds.maxY - bounds.minY); // Draw selection rectangle around stroke.
    }
  }

  ctx.restore(); // Restore original canvas state for the next stroke.
}
