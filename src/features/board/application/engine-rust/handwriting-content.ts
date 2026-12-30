/**
 * Purpose:
 *   Rust/WASM implementation of handwriting synthesis, baseline beautification,
 *   smart list alignment, viewport placement, math flattening, and question/
 *   solution stroke composition.
 *
 * Responsibilities:
 *   - Delegate all glyph synthesis, beautification, list alignment, color theme
 *     semantics, and open-space placement to `@olamidotun/eduvia-board-engine`.
 *   - Attach Web-only `GraphObject` and parameterized `BoardDiagramMeta` metadata.
 *
 * Non-responsibilities:
 *   - Contains zero hardcoded glyph dictionaries or duplicated layout math.
 *
 * Collaborators:
 *   - `./runtime.ts`
 *   - `../engine-shared/types.ts`
 */
import type {
  BoardCanvasStroke,
  BoardDiagramMeta,
  BoardSurfaceStyle,
  GraphObject,
  WhiteboardObject,
} from "@/shared/domain";
import {
  DEFAULT_HANDWRITING_STYLE,
  type BoardQuestionInput,
  type BoardSemanticInks,
  type HandwritingStyle,
  type ViewportPlacementResult,
  type ViewportState,
} from "../engine-shared/types";
import { requireRustBoardEngine, toWasmSurface } from "./runtime";

function hashSeed(input: string): bigint {
  let h = 0xcbf29ce484222325n;
  for (let i = 0; i < input.length; i++) {
    h ^= BigInt(input.charCodeAt(i));
    h = (h * 0x100000001b3n) & 0xffffffffffffffffn;
  }
  return h === 0n ? 42n : h;
}

export function flattenMathText(input: string): string {
  return requireRustBoardEngine().flattenMath(input);
}

export function getSemanticInks(
  surfaceStyle: BoardSurfaceStyle,
  isDarkTheme = false,
): BoardSemanticInks {
  return JSON.parse(
    requireRustBoardEngine().semanticInksJson(
      toWasmSurface(surfaceStyle),
      isDarkTheme,
    ),
  ) as BoardSemanticInks;
}

export function beautifyHandwritingStrokes(
  strokes: BoardCanvasStroke[],
  targetIds?: ReadonlySet<string>,
  surfaceStyle?: BoardSurfaceStyle,
  blendStrength = 0.65,
): BoardCanvasStroke[] {
  return JSON.parse(
    requireRustBoardEngine().beautifyHandwritingJson(
      JSON.stringify(strokes),
      targetIds ? JSON.stringify(Array.from(targetIds)) : null,
      surfaceStyle ? toWasmSurface(surfaceStyle) : null,
      blendStrength,
    ),
  ) as BoardCanvasStroke[];
}

export function alignSmartLists(
  strokes: BoardCanvasStroke[],
  surfaceStyle?: BoardSurfaceStyle,
): BoardCanvasStroke[] {
  return JSON.parse(
    requireRustBoardEngine().alignListsJson(
      JSON.stringify(strokes),
      surfaceStyle ? toWasmSurface(surfaceStyle) : null,
    ),
  ) as BoardCanvasStroke[];
}

export function findOpenPlacementInViewport(
  existingStrokes: BoardCanvasStroke[],
  existingObjects: WhiteboardObject[],
  viewport: ViewportState,
  canvasSize: { width: number; height: number },
  estimatedHeight = 260,
): ViewportPlacementResult {
  void existingObjects;
  return JSON.parse(
    requireRustBoardEngine().findPlacementInViewportJson(
      JSON.stringify(existingStrokes),
      JSON.stringify(viewport),
      canvasSize.width,
      canvasSize.height,
      estimatedHeight,
    ),
  ) as ViewportPlacementResult;
}

export function writeTextToBoardStrokes(
  lines: string[],
  options: {
    originX: number;
    originY: number;
    fontSize: number;
    maxWidth: number;
    color: string;
    questionId?: string;
    workspaceKey?: string;
    style?: HandwritingStyle;
  },
): { strokes: BoardCanvasStroke[]; endY: number } {
  const style: HandwritingStyle = {
    ...DEFAULT_HANDWRITING_STYLE,
    ...(options.style ?? {}),
    msPerStroke: options.style?.msPerStroke ?? 55,
  };
  const seed = hashSeed(`${options.questionId ?? "txt"}:${options.originY}`);
  return JSON.parse(
    requireRustBoardEngine().writeHandwritingStyledJson(
      JSON.stringify(lines),
      options.originX,
      options.originY,
      options.fontSize,
      options.maxWidth,
      options.color,
      options.questionId ?? null,
      options.workspaceKey ?? null,
      seed,
      JSON.stringify(style),
    ),
  ) as { strokes: BoardCanvasStroke[]; endY: number };
}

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
  const originX = options.originX ?? 92;
  const maxWidth = options.maxWidth ?? 720;
  const inks = getSemanticInks(options.surfaceStyle);
  const strokes: BoardCanvasStroke[] = [];

  const qLabel = options.questionNumber ? `Q${options.questionNumber}.` : "Question:";
  const metaSuffix = question.maxMarks ? ` (${question.maxMarks} marks)` : "";
  const header = writeTextToBoardStrokes([`${qLabel}${metaSuffix}`], {
    originX,
    originY: options.anchorY,
    fontSize: 22,
    maxWidth,
    color: inks.diagramColor,
    questionId: question.id,
    style: options.style,
  });
  strokes.push(...header.strokes);

  const stemLines = [question.stem];
  if (question.options?.length) {
    for (const opt of question.options) {
      stemLines.push(`  (${opt.key}) ${opt.text}`);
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
  });
  strokes.push(...stem.strokes);

  let bottomY = stem.endY + 14;
  if (question.boardPayload?.diagram) {
    const diagram = question.boardPayload.diagram;
    const height = 185;
    const aspect = Math.max(0.65, Math.min(2.3, diagram.aspectRatio ?? 1.35));
    const width = Math.round(height * aspect);
    const meta: BoardDiagramMeta = {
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
        JSON.stringify({
          height,
          base: width,
          labelOpposite: null,
          labelAdjacent: null,
          labelHypotenuse: null,
        }),
        originX + 48,
        bottomY + 16,
        inks.diagramColor,
        question.id,
        null,
      ),
    ) as { strokes: BoardCanvasStroke[]; endY: number };
    const triStroke = triRes.strokes[0];
    if (triStroke) {
      strokes.push({
        ...triStroke,
        id: crypto.randomUUID(),
        strokeWidth: 2.4,
        penStyle: "ballpoint",
        diagramMeta: meta,
      });
    }
    bottomY = triRes.endY + 36;
  }

  return { strokes, nextAnchorY: bottomY + 24 };
}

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
  const originX = options.originX ?? 92;
  const maxWidth = options.maxWidth ?? 720;
  const inks = getSemanticInks(options.surfaceStyle);
  const strokes: BoardCanvasStroke[] = [];

  const steps: string[] = question.boardPayload?.solutionSteps?.length
    ? question.boardPayload.solutionSteps
    : question.markScheme
      ? question.markScheme
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter(Boolean)
      : [];

  if (steps.length === 0) {
    return { strokes: [], nextAnchorY: options.anchorY };
  }

  const header = writeTextToBoardStrokes(["Solution:"], {
    originX,
    originY: options.anchorY,
    fontSize: 22,
    maxWidth,
    color: inks.solutionColor,
    questionId: question.id,
    style: options.style,
  });
  strokes.push(...header.strokes);

  const body = writeTextToBoardStrokes(steps, {
    originX: originX + 12,
    originY: header.endY + 6,
    fontSize: 21,
    maxWidth: Math.max(340, maxWidth - 12),
    color: inks.solutionColor,
    questionId: question.id,
    style: options.style,
  });
  strokes.push(...body.strokes);

  let bottomY = body.endY + 10;
  if (question.boardPayload?.finalAnswer) {
    const ans = writeTextToBoardStrokes(
      [`Final Answer: ${question.boardPayload.finalAnswer}`],
      {
        originX,
        originY: bottomY,
        fontSize: 22,
        maxWidth,
        color: inks.answerColor,
        questionId: question.id,
        style: options.style,
      },
    );
    strokes.push(...ans.strokes);
    bottomY = ans.endY + 12;
  }

  let graphObject: GraphObject | undefined;
  const solGraph = question.boardPayload?.solutionGraph;
  if (solGraph?.equations?.length) {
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
    };
  }

  return { strokes, graphObject, nextAnchorY: bottomY + 24 };
}
