/**
 * Purpose:
 *   Rust/WASM implementation of smart shape recognition, `$P/$Q` symbol
 *   recognition, and ink gesture evaluation (scribble delete, double strike,
 *   underline snap, serif '1' base).
 *
 * Responsibilities:
 *   - Delegate all recognition logic to `@olamidotun/eduvia-board-engine`.
 *   - Map tagged WASM JSON responses to the shared Web `InkGestureResult` union.
 *
 * Non-responsibilities:
 *   - Contains zero duplicated recognition heuristics or template tables.
 *
 * Collaborators:
 *   - `./runtime.ts`
 *   - `../engine-shared/types.ts`
 */
import type { BoardCanvasStroke } from "@/shared/domain";
import type {
  InkGestureResult,
  PendingStrikeState,
  Point2D,
  RecognizedSmartShape,
  RecognizedSymbolCandidate,
} from "../engine-shared/types";
import { requireRustBoardEngine } from "./runtime";

export function recognizeSmartShape(
  points: Point2D[],
): RecognizedSmartShape | null {
  const raw = JSON.parse(
    requireRustBoardEngine().recognizeShapeJson(
      JSON.stringify(points.map((p) => ({ x: p.x, y: p.y, pressure: 0.5 }))),
    ),
  ) as RecognizedSmartShape | null;
  return raw;
}

export function recognizeHandwrittenSymbol(
  strokesPoints: Point2D[][],
  topK = 5,
): RecognizedSymbolCandidate[] {
  const normalized = strokesPoints.map((s) =>
    s.map((p) => ({ x: p.x, y: p.y, pressure: 0.5 })),
  );
  return JSON.parse(
    requireRustBoardEngine().recognizeSymbolJson(
      JSON.stringify(normalized),
      topK,
    ),
  ) as RecognizedSymbolCandidate[];
}

export function evaluateInkGesture(
  newStroke: BoardCanvasStroke,
  existing: BoardCanvasStroke[],
  pending: PendingStrikeState | null,
  nowMs = Date.now(),
): InkGestureResult {
  const raw = JSON.parse(
    requireRustBoardEngine().evaluateInkGestureJson(
      JSON.stringify(newStroke),
      JSON.stringify(existing),
      pending ? JSON.stringify(pending) : null,
      nowMs,
    ),
  ) as
    | { kind: "delete"; removeIds: string[] }
    | { kind: "underline"; stroke: BoardCanvasStroke }
    | { kind: "adjustedStroke"; stroke: BoardCanvasStroke }
    | { kind: "pendingStrike"; pending: PendingStrikeState }
    | { kind: "none" };

  switch (raw.kind) {
    case "delete":
      return { type: "delete", removeIds: new Set(raw.removeIds) };
    case "underline":
      return { type: "underline", stroke: raw.stroke };
    case "adjustedStroke":
      return { type: "adjusted_stroke", stroke: raw.stroke };
    case "pendingStrike":
      return { type: "pending_strike", pending: raw.pending };
    default:
      return { type: "none" };
  }
}
