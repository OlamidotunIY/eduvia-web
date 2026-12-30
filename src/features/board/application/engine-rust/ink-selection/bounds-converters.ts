/**
 * Converts bounding-box objects between Eduvia Web's camelCase `Bounds2D` shape
 * (`minX/minY/maxX/maxY`) and Rust's snake_case `Bounds2D` wire format
 * (`min_x/min_y/max_x/max_y`).
 */
import type { Bounds2D } from "../../engine-shared/types";

export interface RustBounds2D {
  min_x: number; // Rust-serialized left boundary coordinate.
  min_y: number; // Rust-serialized top boundary coordinate.
  max_x: number; // Rust-serialized right boundary coordinate.
  max_y: number; // Rust-serialized bottom boundary coordinate.
}

export function toRustBounds(b: Bounds2D): RustBounds2D {
  return {
    min_x: b.minX, // Map Web left edge to Rust min_x.
    min_y: b.minY, // Map Web top edge to Rust min_y.
    max_x: b.maxX, // Map Web right edge to Rust max_x.
    max_y: b.maxY, // Map Web bottom edge to Rust max_y.
  };
}

export function fromRustBounds(raw: RustBounds2D | null): Bounds2D | null {
  if (!raw) return null; // Preserve null when no strokes yielded valid bounds.
  return {
    minX: raw.min_x, // Map Rust min_x back to Web minX.
    minY: raw.min_y, // Map Rust min_y back to Web minY.
    maxX: raw.max_x, // Map Rust max_x back to Web maxX.
    maxY: raw.max_y, // Map Rust max_y back to Web maxY.
  };
}
