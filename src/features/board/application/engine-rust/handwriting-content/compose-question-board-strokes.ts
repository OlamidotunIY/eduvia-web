/**
 * Composes a complete handwritten question block (header, marks, stem, multiple-choice
 * options, and optional parameterized right-triangle diagram) directly onto the board
 * using Rust's handwriting synthesis, semantic color palette, and diagram builder.
 */
import type { BoardCanvasStroke, BoardDiagramMeta, BoardSurfaceStyle } from "@/shared/domain";
import type { BoardQuestionInput, HandwritingStyle } from "../../engine-shared/types";
import { requireRustBoardEngine } from "../runtime";
import { getSemanticInks } from "./get-semantic-inks";
import { writeTextToBoardStrokes } from "./write-text-to-board-strokes";

export function composeQuestionBoardStrokes(
  question: BoardQuestionInput,
  options: {
    anchorY: number;
    originX?: number;
    maxWidth?: number;
    surfaceStyle: BoardSurfaceStyle;
    style?: HandwritingStyle;
    questionNumber?: number;
  },
): { strokes: BoardCanvasStroke[]; nextAnchorY: number } {
  const originX = options.originX ?? 92; // Default left margin clearing floating toolbars.
  const maxWidth = options.maxWidth ?? 720; // Default readable textbook wrapping column width.
  const inks = getSemanticInks(options.surfaceStyle); // Fetch contrast-safe question & diagram inks from Rust.
  const strokes: BoardCanvasStroke[] = []; // Accumulate all emitted handwriting and diagram strokes.

  const qLabel = options.questionNumber ? `Q${options.questionNumber}.` : "Question:"; // Format numbered or generic question header label.
  const metaSuffix = question.maxMarks ? ` (${question.maxMarks} marks)` : ""; // Append mark weighting when present.
  const header = writeTextToBoardStrokes([`${qLabel}${metaSuffix}`], {
    originX,
    originY: options.anchorY,
    fontSize: 22,
    maxWidth,
    color: inks.diagramColor,
    questionId: question.id,
    style: options.style,
  }); // Synthesize question heading strokes via Rust WASM.
  strokes.push(...header.strokes); // Append header strokes to output list.

  const stemLines = [question.stem]; // Begin body lines with the main question prompt.
  if (question.options?.length) { // Append each multiple-choice option cleanly indented underneath.
    for (const opt of question.options) { // Walk MCQ options in declared order.
      stemLines.push(`  (${opt.key}) ${opt.text}`); // Format option key and text identically to Web.
    }
  }
  const stem = writeTextToBoardStrokes(stemLines, {
    originX,
    originY: header.endY + 6,
    fontSize: 22,
    maxWidth,
    color: inks.questionColor,
    questionId: question.id,
    style: options.style,
  }); // Synthesize body and MCQ strokes via Rust WASM.
  strokes.push(...stem.strokes); // Append stem strokes to output list.

  let bottomY = stem.endY + 14; // Track vertical bottom cursor leaving breathing room below text.
  if (question.boardPayload?.diagram) { // Attach parameterized right-triangle geometry when provided.
    const diagram = question.boardPayload.diagram; // Read declarative diagram specification.
    const height = 185; // Standard legible diagram height matching Web textbook layout.
    const aspect = Math.max(0.65, Math.min(2.3, diagram.aspectRatio ?? 1.35)); // Clamp aspect ratio to prevent extreme distortion.
    const width = Math.round(height * aspect); // Derive horizontal base width from clamped aspect ratio.
    const meta: BoardDiagramMeta = { // Construct full Canvas2D annotation metadata.
      diagramType: "rightTriangle",
      contextId: crypto.randomUUID(),
      showLabels: diagram.showLabels ?? true,
      showTrigRoles: diagram.showTrigRoles ?? true,
      defaultUnit: diagram.defaultUnit ?? "cm",
      rightAngleVertexIndex: diagram.rightAngleVertexIndex ?? 1,
      variables: { ...(diagram.variables ?? {}) },
      angleSymbols: diagram.angleSymbols ?? ["θ", "φ"],
    };
    const triRes = JSON.parse(
      requireRustBoardEngine().buildRightTriangleStrokesJson(
        JSON.stringify({ height, base: width, labelOpposite: null, labelAdjacent: null, labelHypotenuse: null }),
        originX + 48,
        bottomY + 16,
        inks.diagramColor,
        question.id,
        null,
      ), // Generate canonical rightTriangle stroke geometry inside Rust WASM.
    ) as { strokes: BoardCanvasStroke[]; endY: number };
    const triStroke = triRes.strokes[0]; // Extract generated primary triangle stroke.
    if (triStroke) { // Attach Web-specific UUID, width, penStyle, and annotation metadata.
      strokes.push({ ...triStroke, id: crypto.randomUUID(), strokeWidth: 2.4, penStyle: "ballpoint", diagramMeta: meta }); // Push finalized diagram stroke.
    }
    bottomY = triRes.endY + 36; // Advance bottom cursor past diagram and lower labels.
  }

  return { strokes, nextAnchorY: bottomY + 24 }; // Return composed strokes plus next safe writing anchor.
}
