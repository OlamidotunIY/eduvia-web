import { apiClient } from "@/shared/api";

export type BoardMathOperation =
  | "solve"
  | "simplify"
  | "factor"
  | "expand"
  | "differentiate"
  | "integrate"
  | "stats";

export type BoardSelectionCategory =
  | "math"
  | "chemistry"
  | "physics"
  | "english"
  | "diagram"
  | "unknown";

export interface RecognizeMathResponse {
  recognizedLatex: string;
  category: BoardSelectionCategory;
  canPlotGraph: boolean;
  suggestedOperations: BoardMathOperation[];
  confidence: number;
  needsTeacherConfirmation: boolean;
}

export interface SolveMathResponse {
  originalLatex: string;
  finalAnswerLatex: string;
  steps: Array<{
    stepNumber: number;
    expressionLatex: string;
    ruleApplied: string;
  }>;
  operation: string;
}

export interface AnalyzeGraphResponse {
  equationLatex: string;
  normalizedExpression: string;
  xIntercepts: Array<{ x: number; y: number }>;
  yIntercept: { x: number; y: number } | null;
  vertices: Array<{ x: number; y: number }>;
  axisOfSymmetry: string | null;
  derivativeLatex: string;
  tangentEquation: string | null;
  viewport: {
    xMin?: number;
    xMax?: number;
    yMin?: number;
    yMax?: number;
    x_min?: number;
    x_max?: number;
    y_min?: number;
    y_max?: number;
  };
}

export const boardMathApi = {
  recognize: (input: {
    imageBase64?: string | null;
    strokes?: Array<Record<string, unknown>>;
    hintText?: string | null;
  }) =>
    apiClient
      .post<RecognizeMathResponse>("/ai/math/recognize", {
        imageBase64: input.imageBase64 ?? null,
        strokes: input.strokes ?? [],
        hintText: input.hintText ?? null,
      })
      .then((res) => res.data),

  solve: (input: {
    expression: string;
    variable?: string;
    operation?: BoardMathOperation;
    displayMode?: "step_by_step" | "answer_only";
  }) =>
    apiClient
      .post<SolveMathResponse>("/ai/math/solve", input)
      .then((res) => res.data),

  analyzeGraph: (input: {
    expression: string;
    variable?: string;
    xMin?: number;
    xMax?: number;
    yMin?: number;
    yMax?: number;
    tangentAtX?: number | null;
  }) =>
    apiClient
      .post<AnalyzeGraphResponse>("/ai/math/analyze-graph", input)
      .then((res) => res.data),
};
