/**
 * Wraps the stateful Rust `WasmOneEuroFilter2D` handle (`board-ink`) for smooth,
 * speed-adaptive live stylus/pointer filtering tuned for handwriting loops and zigzags.
 *
 * Unlike stateless JSON batch calls, the underlying filter instance lives directly in
 * WASM linear memory so each `pointermove` event avoids re-sending prior filter history.
 */
import type { LiveInkSample } from "../../engine-shared/types";
import { requireRustBoardEngine } from "../runtime";

export class RustOneEuroFilter2D {
  private readonly handle; // Owned WASM memory handle wrapping Rust OneEuroFilter2D state.

  constructor(minCutoff = 5.5, beta = 0.08, dCutoff = 1.0) {
    this.handle = requireRustBoardEngine().createOneEuroFilter2D(minCutoff, beta, dCutoff); // Instantiate filter in WASM linear memory.
  }

  filter(sample: LiveInkSample, timestampMs: number): LiveInkSample {
    const raw = JSON.parse(
      this.handle.filterJson(sample.x, sample.y, sample.pressure, timestampMs), // Smooth x/y/pressure inside WASM.
    ) as { x: number; y: number; pressure?: number }; // Parse filtered coordinates and optional pressure.
    return raw.pressure === undefined
      ? { x: raw.x, y: raw.y } // Omit pressure key when caller supplied none.
      : { x: raw.x, y: raw.y, pressure: raw.pressure }; // Preserve smoothed stylus pressure when present.
  }

  reset(): void {
    this.handle.reset(); // Clear low-pass history between separate pen strokes.
  }

  dispose(): void {
    this.handle.free(); // Release the underlying WASM heap allocation explicitly.
  }
}
