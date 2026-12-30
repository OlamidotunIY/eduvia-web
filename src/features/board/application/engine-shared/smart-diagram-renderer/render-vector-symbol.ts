/**
 * Renders a recognized mathematical or Greek symbol (`θ`, `π`, `∑`, `∫`, `*`, etc.) scaled
 * cleanly to fit the stroke's bounding box.
 *
 * The asterisk `*` is drawn geometrically using three evenly spaced intersecting line
 * segments so it never relies on font glyph baseline quirks. All other symbols use serif
 * math typography (`Cambria Math` / `STIX Two Math`) sized proportionally to the box.
 */
import type { BoardCanvasStroke } from "@/shared/domain";

export function renderVectorSymbol(
  ctx: CanvasRenderingContext2D,
  stroke: BoardCanvasStroke,
  color: string,
): void {
  const sym = stroke.symbol ?? ""; // Read recognized symbol text or fall back to empty string.
  if (!sym || stroke.points.length < 2) return; // Require both a symbol string and a two-point bounding box.

  const first = stroke.points[0]; // First corner point defining the symbol box.
  const last = stroke.points[stroke.points.length - 1]; // Opposite corner point defining the symbol box.
  const minX = Math.min(first.x, last.x); // Left edge of the normalized bounding box.
  const minY = Math.min(first.y, last.y); // Top edge of the normalized bounding box.
  const maxX = Math.max(first.x, last.x); // Right edge of the normalized bounding box.
  const maxY = Math.max(first.y, last.y); // Bottom edge of the normalized bounding box.
  const w = Math.max(14, maxX - minX); // Enforce a minimum box width for legible symbol sizing.
  const h = Math.max(14, maxY - minY); // Enforce a minimum box height for legible symbol sizing.
  const cx = (minX + maxX) / 2; // Horizontal center where the symbol is anchored.
  const cy = (minY + maxY) / 2; // Vertical center where the symbol is anchored.

  ctx.save(); // Snapshot canvas styling before rendering the symbol.
  ctx.strokeStyle = color; // Apply contrast-safe ink color for geometric asterisk strokes.
  ctx.fillStyle = color; // Apply contrast-safe ink color for font-rendered symbols.
  ctx.lineCap = "round"; // Round stroke endpoints for a smooth hand-crafted look.
  ctx.lineJoin = "round"; // Round segment joins consistently with other board primitives.

  if (sym === "*") { // Render asterisk geometrically to avoid font vertical-offset quirks.
    const r = Math.max(7, Math.min(w, h) * 0.48); // Calculate arm radius fitting comfortably inside box.
    ctx.lineWidth = Math.max(1.8, stroke.strokeWidth * 0.9); // Match visual weight to the original ink stroke.
    for (let i = 0; i < 3; i++) { // Draw three intersecting axes spaced 60° apart.
      const a = Math.PI / 2 + (i * Math.PI) / 3; // Rotate axis angle starting vertically at 90°.
      ctx.beginPath(); // Start a fresh line segment for each axis.
      ctx.moveTo(cx - Math.cos(a) * r, cy - Math.sin(a) * r); // Place start point opposite across the center.
      ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); // Extend through center to the far arm tip.
      ctx.stroke(); // Stroke this asterisk axis.
    }
    ctx.restore(); // Restore canvas context and return early after drawing asterisk.
    return; // Stop so font text rendering does not overwrite the geometric asterisk.
  }

  const fontSize = Math.max(20, Math.min(96, Math.round(Math.max(w, h) * 0.95))); // Clamp math font size between 20px and 96px.
  ctx.font = `500 ${fontSize}px "Cambria Math", Cambria, "STIX Two Math", "Times New Roman", serif`; // Select high-quality math serif font stack.
  ctx.textAlign = "center"; // Center glyph horizontally inside the bounding box.
  ctx.textBaseline = "middle"; // Center glyph vertically inside the bounding box.
  ctx.fillText(sym, cx, cy); // Draw the symbol glyph at the box center.
  ctx.restore(); // Restore previous canvas transform and style state.
}
