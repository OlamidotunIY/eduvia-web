/**
 * Resolves a board stroke's display hex color while guaranteeing high contrast on both
 * light surfaces (whiteboard, notebook) and dark surfaces (blackboard, dark-mode grid).
 *
 * When a stroke uses default slate ink (`#0f172a`) on a dark surface, it automatically
 * inverts to chalk white (`#f8fafc`). Conversely, pure white chalk ink (`#ffffff`) on a
 * light surface inverts back to ink slate (`#0f172a`). Accent colors (blue, red, green,
 * etc.) are preserved verbatim across all surfaces.
 */
import type { BoardCanvasStroke, BoardSurfaceStyle } from "@/shared/domain";
import { BOARD_INK_PALETTE } from "../types";

export type StrokeColorResolver = (
  stroke: BoardCanvasStroke,
  isDarkTheme: boolean,
  surfaceStyle?: BoardSurfaceStyle,
) => string;

export function resolveStrokeColor(
  stroke: BoardCanvasStroke,
  isDarkTheme: boolean,
  surfaceStyle?: BoardSurfaceStyle,
): string {
  const isDarkSurface =
    surfaceStyle === "blackboard" ||
    (isDarkTheme && surfaceStyle !== "whiteboard" && surfaceStyle !== "notebook"); // Determine whether the active board surface is visually dark.
  const chosen =
    stroke.color ??
    BOARD_INK_PALETTE[stroke.colorIndex] ??
    BOARD_INK_PALETTE[0]; // Prefer explicit hex color, then palette index, then ink slate default.
  if (isDarkSurface && chosen.toLowerCase() === "#0f172a") return "#f8fafc"; // Invert black ink to chalk white on dark boards.
  if (!isDarkSurface && chosen.toLowerCase() === "#ffffff") return "#0f172a"; // Invert white chalk to dark slate on light boards.
  return chosen; // Keep all other hues unchanged across surfaces.
}
