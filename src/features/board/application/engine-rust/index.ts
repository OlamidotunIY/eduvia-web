/**
 * Purpose:
 *   Barrel export for the Rust/WASM board engine (`application/engine-rust/`).
 *
 * Responsibilities:
 *   - Expose a complete drop-in computation API backed 100% by
 *     `@olamidotun/eduvia-board-engine`.
 *
 * Non-responsibilities:
 *   - Does not draw Canvas2D pixels (shared rendering lives in `engine-shared/`).
 *   - Does not contain legacy TS fallback code (switching lives in `engine-switch.ts`).
 */
export * from "./runtime";
export * from "./viewport-history";
export * from "./ink-selection";
export * from "./recognition";
export * from "./handwriting-content";
