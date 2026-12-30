/**
 * Barrel export for the modular Canvas2D stroke renderer.
 *
 * Each drawing helper and pipeline function lives in its own dedicated file under this
 * folder so both engines (`engine/` and `engine-rust/`) share one clean, documented core.
 */
export {
  resolveStrokeColor,
  type StrokeColorResolver,
} from "./resolve-stroke-color";
export { computeStrokeBounds } from "./compute-stroke-bounds";
export { computeAllBounds } from "./compute-all-bounds";
export { renderSurfaceBackground } from "./render-surface-background";
export { drawArrowHead } from "./draw-arrow-head";
export { drawRegularPolygon } from "./draw-regular-polygon";
export { drawStarPolygon } from "./draw-star-polygon";
export { applyOptionalFill } from "./apply-optional-fill";
export { getSvgPathFromStroke } from "./get-svg-path-from-stroke";
export { renderStroke } from "./render-stroke";
export { renderBoardFrame } from "./render-board-frame";
