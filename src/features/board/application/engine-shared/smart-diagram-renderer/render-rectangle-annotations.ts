/**
 * Renders outward length (`l`) and width (`w`) edge labels onto a rectangle diagram stroke.
 *
 * Length is placed cleanly beneath the bottom horizontal edge and width beside the right
 * vertical edge using the rectangle centroid to guarantee outward positioning. Small
 * rectangles (< 24px on either axis) are skipped to prevent cramped labels.
 */
import type { BoardDiagramMeta } from "@/shared/domain";
import { drawRotatedEdgeLabel } from "./draw-rotated-edge-label";
import { formatLengthDisplay } from "./format-length-display";

export function renderRectangleAnnotations(
  ctx: CanvasRenderingContext2D,
  minX: number,
  minY: number,
  maxX: number,
  maxY: number,
  meta: BoardDiagramMeta,
  color: string,
): void {
  if (meta.showLabels === false) return; // Skip annotations when diagram labels are explicitly disabled.
  const w = maxX - minX; // Calculate total horizontal width of the rectangle.
  const h = maxY - minY; // Calculate total vertical height of the rectangle.
  if (w < 24 || h < 24) return; // Skip labeling tiny rectangles where text would overlap edges.
  const vars = meta.variables ?? {}; // Read custom dimension variables if provided.
  const defaultUnit = meta.defaultUnit ?? "cm"; // Resolve fallback unit appended to plain numeric inputs.
  const centroid = { x: (minX + maxX) / 2, y: (minY + maxY) / 2 }; // Center point used to determine outward label normals.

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
  ); // Render formatted length label along the bottom edge.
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
  ); // Render formatted width label along the right edge.
}
