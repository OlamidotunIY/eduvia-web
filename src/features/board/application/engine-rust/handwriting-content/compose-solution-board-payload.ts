/**
 * Composes step-by-step worked solution strokes, optional final-answer highlight line,
 * and optional auto-plotted `GraphObject` directly beside the solution using Rust's
 * handwriting synthesis and semantic ink palette.
 */
import type { BoardCanvasStroke, BoardSurfaceStyle, GraphObject } from "@/shared/domain";
import type { BoardQuestionInput, HandwritingStyle } from "../../engine-shared/types";
import { getSemanticInks } from "./get-semantic-inks";
import { writeTextToBoardStrokes } from "./write-text-to-board-strokes";

export function composeSolutionBoardPayload(
  question: BoardQuestionInput,
  options: {
    anchorY: number;
    originX?: number;
    maxWidth?: number;
    surfaceStyle: BoardSurfaceStyle;
    style?: HandwritingStyle;
  },
): {
  strokes: BoardCanvasStroke[];
  graphObject?: GraphObject;
  nextAnchorY: number;
} {
  const originX = options.originX ?? 92; // Default left margin clearing floating toolbars.
  const maxWidth = options.maxWidth ?? 720; // Default textbook wrapping width.
  const inks = getSemanticInks(options.surfaceStyle); // Retrieve contrast-safe solution & answer ink colors from Rust.
  const strokes: BoardCanvasStroke[] = []; // Accumulate all emitted solution strokes.

  const steps: string[] = question.boardPayload?.solutionSteps?.length
    ? question.boardPayload.solutionSteps
    : question.markScheme
      ? question.markScheme.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
      : []; // Prefer structured solutionSteps, falling back to non-empty mark-scheme lines.

  if (steps.length === 0) return { strokes: [], nextAnchorY: options.anchorY }; // Return empty result when no solution steps exist.

  const header = writeTextToBoardStrokes(["Solution:"], {
    originX,
    originY: options.anchorY,
    fontSize: 22,
    maxWidth,
    color: inks.solutionColor,
    questionId: question.id,
    style: options.style,
  }); // Synthesize "Solution:" heading via Rust WASM.
  strokes.push(...header.strokes); // Append heading strokes.

  const body = writeTextToBoardStrokes(steps, {
    originX: originX + 12,
    originY: header.endY + 6,
    fontSize: 21,
    maxWidth: Math.max(340, maxWidth - 12),
    color: inks.solutionColor,
    questionId: question.id,
    style: options.style,
  }); // Synthesize indented solution steps via Rust WASM.
  strokes.push(...body.strokes); // Append body step strokes.

  let bottomY = body.endY + 10; // Track vertical bottom position below steps.
  if (question.boardPayload?.finalAnswer) { // Render highlighted final-answer line when present.
    const ans = writeTextToBoardStrokes([`Final Answer: ${question.boardPayload.finalAnswer}`], {
      originX,
      originY: bottomY,
      fontSize: 22,
      maxWidth,
      color: inks.answerColor,
      questionId: question.id,
      style: options.style,
    }); // Synthesize final answer line in accent answer color via Rust WASM.
    strokes.push(...ans.strokes); // Append answer strokes.
    bottomY = ans.endY + 12; // Advance bottom cursor past final answer.
  }

  let graphObject: GraphObject | undefined; // Optional plotted graph placed beside worked steps.
  const solGraph = question.boardPayload?.solutionGraph; // Check for solution graph specification.
  if (solGraph?.equations?.length) { // Build GraphObject only when at least one equation is supplied.
    graphObject = {
      id: crypto.randomUUID(),
      type: "graph",
      equations: solGraph.equations,
      viewport: {
        xMin: solGraph.xMin ?? -10,
        xMax: solGraph.xMax ?? 10,
        yMin: solGraph.yMin ?? -10,
        yMax: solGraph.yMax ?? 10,
      },
      showGrid: true,
      position: { x: originX + maxWidth + 36, y: Math.max(48, options.anchorY) },
      dimensions: { width: 520, height: 390 },
      createdAt: new Date().toISOString(),
    }; // Position graph cleanly to the right of solution text with zero overlap.
  }

  return { strokes, graphObject, nextAnchorY: bottomY + 24 }; // Return composed solution payload and next vertical anchor.
}
