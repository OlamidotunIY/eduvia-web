/**
 * Purpose:
 *   Canonical shared TypeScript contracts consumed by both the legacy TS board
 *   engine (`application/engine/`) and the Rust/WASM board engine
 *   (`application/engine-rust/`).
 *
 * Responsibilities:
 *   - Define geometry, viewport, history, ink, handwriting, recognition, and
 *     question-composition types once so both engines are drop-in interchangeable.
 *
 * Non-responsibilities:
 *   - Contains zero runtime algorithm implementations (no math, filtering, or I/O).
 *
 * Collaborators:
 *   - `application/engine/` (legacy TS engine)
 *   - `application/engine-rust/` (WASM-backed engine)
 *   - `application/engine-switch.ts` (runtime selector facade)
 */
import type {
  BoardCanvasStroke,
  BoardStrokeKind,
  QuestionBoardPayload,
  QuestionOption,
} from "@/shared/domain";

export interface Point2D {
  x: number;
  y: number;
}

export interface SmartPoint {
  x: number;
  y: number;
  pressure?: number;
}

export interface LiveInkSample {
  x: number;
  y: number;
  pressure?: number;
}

export interface ViewportState {
  panX: number;
  panY: number;
  zoom: number;
}

export interface Bounds2D {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export interface HistoryStack<T> {
  past: T[];
  present: T;
  future: T[];
  maxEntries: number;
}

export interface RecognizedSmartShape {
  kind: Exclude<BoardStrokeKind, "freehand" | "text">;
  points: Point2D[];
  confidence: number;
  rightAngleVertexIndex?: number;
  isCircle?: boolean;
}

export interface RecognizedSymbolCandidate {
  symbol: string;
  label: string;
  score: number;
}

export interface PendingStrikeState {
  strokeId: string;
  targetIds: string[];
  angleDeg: number;
  timestampMs: number;
}

export type InkGestureResult =
  | { type: "delete"; removeIds: Set<string> }
  | { type: "underline"; stroke: BoardCanvasStroke }
  | { type: "adjusted_stroke"; stroke: BoardCanvasStroke }
  | { type: "pending_strike"; pending: PendingStrikeState }
  | { type: "none" };

export interface HandwritingStyle {
  id: string;
  name: string;
  slant: number;
  strokeWidth: number;
  jitter: number;
  charAdvance: number;
  lineHeight: number;
  spaceWidth: number;
  msPerStroke?: number;
}

export interface ViewportPlacementResult {
  originX: number;
  originY: number;
  maxWidth: number;
  suggestedPanY?: number;
}

export interface BoardQuestionInput {
  id: string;
  stem: string;
  subject?: string;
  maxMarks?: number;
  markScheme?: string | null;
  options?: Array<Pick<QuestionOption, "key" | "text">>;
  boardPayload?: QuestionBoardPayload | null;
}

export interface BoardSemanticInks {
  questionColor: string;
  diagramColor: string;
  solutionColor: string;
  answerColor: string;
}

export const BOARD_INK_PALETTE = [
  "#0f172a", // Ink Slate
  "#2563eb", // Cobalt Blue
  "#dc2626", // Crimson
  "#16a34a", // Emerald
  "#9333ea", // Violet
  "#ea580c", // Amber Orange
  "#eab308", // Highlighter Yellow
  "#ffffff", // White (dark surface default)
] as const;

export const DEFAULT_HANDWRITING_STYLE: HandwritingStyle = {
  id: "eduvia-teacher-print-v1",
  name: "Teacher Print (Default)",
  slant: 0.05,
  strokeWidth: 1.85,
  jitter: 0.08,
  charAdvance: 0.72,
  lineHeight: 1.72,
  spaceWidth: 0.56,
  msPerStroke: 55,
};
