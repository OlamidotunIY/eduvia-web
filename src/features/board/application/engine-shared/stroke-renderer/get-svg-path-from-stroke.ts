/**
 * Converts a closed polygon outline (such as output from `perfect-freehand`'s `getStroke`)
 * into a smooth closed SVG path string using chained quadratic Bézier curves.
 *
 * Each consecutive pair of outline points becomes a curve control point + midpoint end
 * vertex, producing buttery anti-aliased pressure-sensitive ink edges when passed into
 * `new Path2D(...)`. Returns an empty string for empty point lists.
 */
export function getSvgPathFromStroke(points: number[][]): string {
  if (!points.length) return ""; // Return empty path string when no outline vertices exist.
  const d: (string | number)[] = []; // Accumulate SVG path commands and numeric coordinates.
  const [first, ...rest] = points; // Separate starting vertex from remaining contour vertices.
  d.push("M", first[0], first[1], "Q"); // Move to first vertex and begin quadratic curve sequence.
  for (let i = 0; i < rest.length; i++) { // Iterate every remaining vertex around the outline.
    const curr = rest[i]; // Current vertex acting as quadratic control point.
    const next = rest[(i + 1) % rest.length]; // Next vertex wrapping back to rest[0] to close smoothly.
    d.push(curr[0], curr[1], (curr[0] + next[0]) / 2, (curr[1] + next[1]) / 2); // Emit control point followed by midpoint end vertex.
  }
  d.push("Z"); // Close the SVG subpath cleanly.
  return d.join(" "); // Join tokens with spaces into a valid SVG path string.
}
