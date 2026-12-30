/**
 * Purpose:
 *   Barrel export for shared board-engine types, mode switch, and reusable Canvas2D renderers.
 *
 * Responsibilities:
 *   - Re-export engine-agnostic contracts and rendering helpers used by both engines.
 *
 * Non-responsibilities:
 *   - Contains no engine-specific algorithm selection (see `application/engine-switch.ts`).
 */
export * from "./types";
export * from "./engine-mode";
export {
  renderSurfaceBackground,
  renderStroke,
  renderBoardFrame,
  resolveStrokeColor as resolveLegacyStrokeColor,
  type StrokeColorResolver,
} from "./stroke-renderer";
export * from "./smart-diagram-renderer";
