/**
 * Barrel export for Rust/WASM ink filtering, simplification, selection, transforms, and erasing.
 */
export { toRustBounds, fromRustBounds, type RustBounds2D } from "./bounds-converters";
export { resolveStrokeColor } from "./resolve-stroke-color";
export { RustOneEuroFilter2D } from "./rust-one-euro-filter-2d";
export { simplifyRdp } from "./simplify-rdp";
export { optimizeCompletedStroke } from "./optimize-completed-stroke";
export { computeStrokeBounds } from "./compute-stroke-bounds";
export { computeAllBounds } from "./compute-all-bounds";
export { pointInPolygon } from "./point-in-polygon";
export { hitTestStroke } from "./hit-test-stroke";
export { findTopmostStrokeAt } from "./find-topmost-stroke-at";
export { selectStrokesInLasso } from "./select-strokes-in-lasso";
export { selectStrokesInRect } from "./select-strokes-in-rect";
export { translateStroke } from "./translate-stroke";
export { scaleStroke } from "./scale-stroke";
export { eraseWholeStrokes } from "./erase-whole-strokes";
export { eraseStrokesPartially } from "./erase-strokes-partially";
