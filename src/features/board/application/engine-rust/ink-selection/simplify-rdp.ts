/**
 * Simplifies a dense raw pointer polyline using Rust's Ramer–Douglas–Peucker (`board-ink::simplify_rdp`)
 * implementation while preserving endpoint geometry and sharp corners within `epsilon`.
 */
import type { SmartPoint } from "../../engine-shared/types";
import { requireRustBoardEngine } from "../runtime";

export function simplifyRdp(points: SmartPoint[], epsilon: number): SmartPoint[] {
  return JSON.parse(
    requireRustBoardEngine().simplifyRdpJson(JSON.stringify(points), epsilon), // Execute RDP decimation in Rust WASM.
  ) as SmartPoint[]; // Return reduced point array matching SmartPoint shape.
}
