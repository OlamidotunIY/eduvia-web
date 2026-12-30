/**
 * Barrel export for the modular Canvas2D smart diagram annotation renderer.
 *
 * Each geometry helper and annotation family lives in its own dedicated file so both
 * the legacy TypeScript engine and the Rust/WASM engine share clean, readable code.
 */
export { unitVec } from "./unit-vec";
export { drawLabel } from "./draw-label";
export { drawRotatedEdgeLabel } from "./draw-rotated-edge-label";
export { formatAngleDisplay } from "./format-angle-display";
export { formatLengthDisplay } from "./format-length-display";
export { renderRightTriangleAnnotations } from "./render-right-triangle-annotations";
export { renderTriangleHeightAnnotations } from "./render-triangle-height-annotations";
export { renderTriangleAnnotations } from "./render-triangle-annotations";
export { renderRectangleAnnotations } from "./render-rectangle-annotations";
export { renderCircleAnnotations } from "./render-circle-annotations";
export { renderVectorSymbol } from "./render-vector-symbol";
