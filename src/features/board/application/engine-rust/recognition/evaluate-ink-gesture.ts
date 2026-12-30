/**
 * Evaluates a newly completed freehand stroke for natural ink editing gestures via Rust's
 * `board-recognition::evaluate_ink_gesture`:
 *   - Single-stroke scribble-out deletion
 *   - Two consecutive parallel strike-through deletions
 *   - Smart horizontal underline snapping
 *   - Crisp horizontal serif base adjustment on digit `'1'`
 *
 * Maps the tagged JSON union returned from WASM to the shared Web `InkGestureResult` type
 * (converting `removeIds: string[]` back into `Set<string>`).
 */
import type { BoardCanvasStroke } from "@/shared/domain";
import type { InkGestureResult, PendingStrikeState } from "../../engine-shared/types";
import { requireRustBoardEngine } from "../runtime";

export function evaluateInkGesture(
  newStroke: BoardCanvasStroke,
  existing: BoardCanvasStroke[],
  pending: PendingStrikeState | null,
  nowMs = Date.now(),
): InkGestureResult {
  const raw = JSON.parse(
    requireRustBoardEngine().evaluateInkGestureJson(
      JSON.stringify(newStroke), // Serialize newly completed freehand stroke.
      JSON.stringify(existing), // Serialize existing canvas strokes for intersection checks.
      pending ? JSON.stringify(pending) : null, // Pass optional prior single strike awaiting a second stroke.
      nowMs, // Provide current millisecond timestamp for strike timeout window.
    ), // Run gesture classifier inside Rust WASM.
  ) as
    | { kind: "delete"; removeIds: string[] }
    | { kind: "underline"; stroke: BoardCanvasStroke }
    | { kind: "adjustedStroke"; stroke: BoardCanvasStroke }
    | { kind: "pendingStrike"; pending: PendingStrikeState }
    | { kind: "none" }; // Narrow tagged JSON union returned by board-wasm.

  switch (raw.kind) { // Map each Rust variant onto the Web union shape.
    case "delete":
      return { type: "delete", removeIds: new Set(raw.removeIds) }; // Wrap deleted IDs into a Set for O(1) filtering.
    case "underline":
      return { type: "underline", stroke: raw.stroke }; // Return snapped clean horizontal underline stroke.
    case "adjustedStroke":
      return { type: "adjusted_stroke", stroke: raw.stroke }; // Return adjusted serif '1' base stroke.
    case "pendingStrike":
      return { type: "pending_strike", pending: raw.pending }; // Retain pending strike state awaiting pair stroke.
    default:
      return { type: "none" }; // No gesture detected; keep stroke as normal ink.
  }
}
