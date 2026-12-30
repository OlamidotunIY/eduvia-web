/**
 * Renders outward-offset rotated side labels (`a`, `b`, `c`) onto a general triangle.
 *
 * Uses the triangle centroid to guarantee every label sits cleanly outside the perimeter
 * and remains readable right-side-up regardless of triangle orientation.
 */
import type { BoardDiagramMeta } from "@/shared/domain";
import type { Point2D } from "../types";
import { drawRotatedEdgeLabel } from "./draw-rotated-edge-label";
import { formatLengthDisplay } from "./format-length-display";

export function renderTriangleAnnotations(
  ctx: CanvasRenderingContext2D,
  vertices: [Point2D, Point2D, Point2D],
  meta: BoardDiagramMeta,
  color: string,
): void {
  if (meta.showLabels === false) return; // Skip rendering when labels are turned off in diagram metadata.
  const vars = meta.variables ?? {}; // Retrieve variable value overrides or default empty map.
  const defaultUnit = meta.defaultUnit ?? "cm"; // Resolve unit suffix appended to plain numeric side values.
  const centroid = { // Compute centroid to push edge labels outward away from triangle center.
    x: (vertices[0].x + vertices[1].x + vertices[2].x) / 3, // Average X of the three vertices.
    y: (vertices[0].y + vertices[1].y + vertices[2].y) / 3, // Average Y of the three vertices.
  };
  const labels = ["a", "b", "c"]; // Canonical side variable symbols around the triangle perimeter.
  for (let i = 0; i < 3; i++) { // Iterate all three edges connecting consecutive vertices.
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
    ); // Draw formatted length or symbol parallel to edge i -> (i+1)%3.
  }
}
