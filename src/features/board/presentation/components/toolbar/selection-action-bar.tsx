import {
  Copy,
  CopyPlus,
  LineChart,
  Loader2,
  Scissors,
  Sigma,
  Sparkles,
  Trash2,
  Variable,
} from "lucide-react";
import { useState } from "react";
import type { BoardDiagramMeta } from "@/shared/domain";
import { Button } from "@/shared/ui/button";
import type { RecognizedSymbolCandidate } from "../../../application/engine";
import type {
  BoardMathOperation,
  RecognizeMathResponse,
} from "../../../infrastructure/rest/board-math.api";

export interface ScreenSelectionBounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

interface SelectionActionBarProps {
  bounds: ScreenSelectionBounds;
  containerSize: { width: number; height: number };
  canEdit: boolean;
  symbolCandidates: RecognizedSymbolCandidate[];
  selectedDiagramMeta: BoardDiagramMeta | null;
  isAnalyzingSelection: boolean;
  selectionRecognition: RecognizeMathResponse | null;
  onDuplicate: () => void;
  onCopy: () => void;
  onCut: () => void;
  onBeautify: () => void;
  onSnapSymbol: (symbol: string) => void;
  onUpdateDiagramVariables: (variables: Record<string, string>) => void;
  onToggleDiagramLabels: (show: boolean) => void;
  onPlotGraph: (expression: string) => Promise<void>;
  onSolveMath: (
    expression: string,
    operation: BoardMathOperation,
  ) => Promise<void>;
  onDelete: () => void;
}

const MATH_OP_LABELS: Record<BoardMathOperation, string> = {
  solve: "Solve",
  simplify: "Simplify",
  factor: "Factor",
  expand: "Expand",
  differentiate: "d/dx",
  integrate: "∫ dx",
  stats: "Stats",
};

const CATEGORY_LABELS: Record<string, string> = {
  math: "Math",
  chemistry: "Chemistry",
  physics: "Physics",
  english: "English",
  diagram: "Diagram",
};

function getDiagramVariableFields(meta: BoardDiagramMeta): string[] {
  if (meta.diagramType === "rightTriangle") {
    const [a1, a2] = meta.angleSymbols ?? ["θ", "φ"];
    return [a1, a2, "a", "b", "c"];
  }
  if (meta.diagramType === "triangleHeight") return ["b", "h"];
  if (meta.diagramType === "triangle") return ["a", "b", "c"];
  if (meta.diagramType === "rectangle") return ["l", "w"];
  if (meta.diagramType === "circle") return ["r"];
  return [];
}

/**
 * Contextual floating toolbar that appears when a board area with content is selected.
 * Automatically classifies selected ink (Math / Chemistry / Physics / English / Diagram)
 * and surfaces ONLY relevant one-click actions directly — zero manual equation re-typing.
 */
export function SelectionActionBar({
  bounds,
  containerSize,
  canEdit,
  symbolCandidates,
  selectedDiagramMeta,
  isAnalyzingSelection,
  selectionRecognition,
  onDuplicate,
  onCopy,
  onCut,
  onBeautify,
  onSnapSymbol,
  onUpdateDiagramVariables,
  onToggleDiagramLabels,
  onPlotGraph,
  onSolveMath,
  onDelete,
}: SelectionActionBarProps) {
  const [openSubPanel, setOpenSubPanel] = useState<"symbol" | "vars" | null>(
    null,
  );
  const [runningAction, setRunningAction] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const centerX = (bounds.minX + bounds.maxX) / 2;
  const clampedX = Math.max(210, Math.min(containerSize.width - 210, centerX));
  const preferAbove = bounds.minY > 96;
  const topY = preferAbove
    ? Math.max(12, bounds.minY - 88)
    : Math.min(containerSize.height - 120, bounds.maxY + 12);

  const diagramFields = selectedDiagramMeta
    ? getDiagramVariableFields(selectedDiagramMeta)
    : [];

  const isMathDetected =
    selectionRecognition?.category === "math" &&
    Boolean(selectionRecognition.recognizedLatex.trim());
  const extractedExpr = selectionRecognition?.recognizedLatex?.trim() ?? "";
  const suggestedOps: BoardMathOperation[] =
    selectionRecognition?.suggestedOperations?.length
      ? selectionRecognition.suggestedOperations
      : isMathDetected
        ? ["solve", "simplify"]
        : [];

  const handleVariableInput = (key: string, raw: string) => {
    if (!selectedDiagramMeta) return;
    const nextVars: Record<string, string> = {
      ...selectedDiagramMeta.variables,
      [key]: raw,
    };

    if (selectedDiagramMeta.diagramType === "rightTriangle") {
      const [symA, symB] = selectedDiagramMeta.angleSymbols ?? ["θ", "φ"];
      if (key === symA && !selectedDiagramMeta.variables[symB]) {
        const num = Number.parseFloat(raw.replace("°", "").trim());
        if (Number.isFinite(num) && num > 0 && num < 90) {
          const comp = Math.round((90 - num) * 10) / 10;
          nextVars[symB] = `${comp}°`;
        }
      }
    }
    onUpdateDiagramVariables(nextVars);
  };

  const handleRunGraph = async () => {
    if (!extractedExpr) return;
    setRunningAction("graph");
    setActionError(null);
    try {
      await onPlotGraph(extractedExpr);
    } catch {
      setActionError("Could not plot this equation.");
    } finally {
      setRunningAction(null);
    }
  };

  const handleRunMathOp = async (op: BoardMathOperation) => {
    if (!extractedExpr) return;
    setRunningAction(op);
    setActionError(null);
    try {
      await onSolveMath(extractedExpr, op);
    } catch {
      setActionError(`Could not run ${MATH_OP_LABELS[op]}.`);
    } finally {
      setRunningAction(null);
    }
  };

  const categoryBadge =
    selectionRecognition &&
    selectionRecognition.category !== "unknown" &&
    CATEGORY_LABELS[selectionRecognition.category];

  return (
    <div
      className="pointer-events-auto absolute z-25 flex -translate-x-1/2 flex-col items-center gap-1.5"
      style={{ left: clampedX, top: topY }}
      onPointerDown={(e) => e.stopPropagation()}
    >
      {/* Primary Contextual Selection Toolbar */}
      <div className="flex items-center gap-1 rounded-xl border border-border/80 bg-popover/96 px-1.5 py-1 text-popover-foreground shadow-lg backdrop-blur-md">
        {canEdit ? (
          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={onDuplicate}
            title="Duplicate (Ctrl+D)"
            className="h-7 gap-1.5 rounded-lg px-2 text-xs font-medium"
          >
            <CopyPlus className="size-3.5" />
            <span>Duplicate</span>
          </Button>
        ) : null}

        <Button
          type="button"
          variant="ghost"
          size="xs"
          onClick={onCopy}
          title="Copy (Ctrl+C)"
          className="h-7 gap-1.5 rounded-lg px-2 text-xs font-medium"
        >
          <Copy className="size-3.5" />
          <span>Copy</span>
        </Button>

        {canEdit ? (
          <>
            <Button
              type="button"
              variant="ghost"
              size="xs"
              onClick={onCut}
              title="Cut (Ctrl+X)"
              className="h-7 gap-1.5 rounded-lg px-2 text-xs font-medium"
            >
              <Scissors className="size-3.5" />
              <span>Cut</span>
            </Button>

            <div className="mx-0.5 h-4 w-px bg-border/70" />

            <Button
              type="button"
              variant="ghost"
              size="xs"
              onClick={onBeautify}
              title="Beautify & align selected handwriting"
              className="h-7 gap-1.5 rounded-lg px-2 text-xs font-medium text-primary hover:text-primary"
            >
              <Sparkles className="size-3.5" />
              <span>Beautify</span>
            </Button>

            {symbolCandidates.length > 0 && !isMathDetected ? (
              <Button
                type="button"
                variant={openSubPanel === "symbol" ? "secondary" : "ghost"}
                size="xs"
                onClick={() =>
                  setOpenSubPanel((p) => (p === "symbol" ? null : "symbol"))
                }
                title="Snap handwritten symbol"
                className="h-7 gap-1 rounded-lg px-2 text-xs font-medium"
              >
                <Sigma className="size-3.5" />
                <span>Symbol</span>
              </Button>
            ) : null}

            {selectedDiagramMeta ? (
              <Button
                type="button"
                variant={openSubPanel === "vars" ? "secondary" : "ghost"}
                size="xs"
                onClick={() =>
                  setOpenSubPanel((p) => (p === "vars" ? null : "vars"))
                }
                title="Edit scoped diagram variables"
                className="h-7 gap-1 rounded-lg px-2 text-xs font-medium"
              >
                <Variable className="size-3.5" />
                <span>Variables</span>
              </Button>
            ) : null}

            {isAnalyzingSelection ? (
              <span className="inline-flex items-center gap-1 rounded-md bg-muted/60 px-2 py-0.5 text-[11px] text-muted-foreground">
                <Loader2 className="size-3 animate-spin" />
                <span>Detecting...</span>
              </span>
            ) : categoryBadge && !isMathDetected ? (
              <span className="rounded-md bg-muted/70 px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                {categoryBadge}
              </span>
            ) : null}

            <div className="mx-0.5 h-4 w-px bg-border/70" />

            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              onClick={onDelete}
              title="Delete (Del)"
              aria-label="Delete selection"
              className="size-7 rounded-lg text-destructive hover:text-destructive"
            >
              <Trash2 className="size-3.5" />
            </Button>
          </>
        ) : null}
      </div>

      {/* Automatic Math Context Bar — appears ONLY when selected ink is recognized as Math! */}
      {canEdit && isMathDetected ? (
        <div className="flex flex-wrap items-center justify-center gap-1 rounded-xl border border-primary/35 bg-popover/98 px-2 py-1.5 shadow-xl backdrop-blur-md">
          <span className="max-w-[180px] truncate rounded-md bg-muted/70 px-2 py-0.5 font-mono text-[11px] font-medium text-foreground">
            {extractedExpr}
          </span>

          {selectionRecognition.canPlotGraph ? (
            <Button
              type="button"
              size="xs"
              disabled={runningAction !== null}
              onClick={() => void handleRunGraph()}
              className="h-6.5 gap-1 rounded-lg px-2 text-[11px]"
            >
              {runningAction === "graph" ? (
                <Loader2 className="size-3 animate-spin" />
              ) : (
                <LineChart className="size-3" />
              )}
              <span>Plot Graph</span>
            </Button>
          ) : null}

          {suggestedOps.map((op) => (
            <button
              key={op}
              type="button"
              disabled={runningAction !== null}
              onClick={() => void handleRunMathOp(op)}
              className="inline-flex h-6.5 items-center gap-1 rounded-lg border border-border/70 bg-background/80 px-2 text-[11px] font-medium text-foreground transition-colors hover:border-primary/60 hover:bg-primary/12 hover:text-primary disabled:opacity-50 cursor-pointer"
            >
              {runningAction === op ? (
                <Loader2 className="size-3 animate-spin" />
              ) : null}
              <span>{MATH_OP_LABELS[op] ?? op}</span>
            </button>
          ))}

          {actionError ? (
            <span className="w-full text-center text-[10px] text-destructive">
              {actionError}
            </span>
          ) : null}
        </div>
      ) : null}

      {/* $Q Recognized Symbol Candidates Picker */}
      {openSubPanel === "symbol" && symbolCandidates.length > 0 ? (
        <div className="flex items-center gap-1 rounded-xl border border-border/80 bg-popover/98 px-2 py-1.5 shadow-lg backdrop-blur-md">
          <span className="px-1 text-[11px] font-medium text-muted-foreground">
            Snap to:
          </span>
          {symbolCandidates.map((cand) => (
            <button
              key={cand.symbol}
              type="button"
              onClick={() => {
                onSnapSymbol(cand.symbol);
                setOpenSubPanel(null);
              }}
              title={`${cand.label} (${Math.round(cand.score * 100)}%)`}
              className="grid size-8 place-items-center rounded-lg border border-border/60 bg-background/70 font-serif text-base font-medium text-foreground transition-colors hover:border-primary/60 hover:bg-primary/12 hover:text-primary cursor-pointer"
            >
              {cand.symbol}
            </button>
          ))}
        </div>
      ) : null}

      {/* Scoped Per-Diagram Variable Editor */}
      {openSubPanel === "vars" &&
      selectedDiagramMeta &&
      diagramFields.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border/80 bg-popover/98 px-2.5 py-2 shadow-lg backdrop-blur-md">
          <button
            type="button"
            onClick={() =>
              onToggleDiagramLabels(selectedDiagramMeta.showLabels === false)
            }
            className="rounded-md border border-border/80 bg-background px-2 py-0.5 text-[11px] font-medium text-foreground hover:bg-secondary cursor-pointer"
          >
            {selectedDiagramMeta.showLabels === false
              ? "Show Labels"
              : "Hide Labels"}
          </button>
          {diagramFields.map((field) => (
            <label
              key={field}
              className="flex items-center gap-1 text-xs font-medium text-muted-foreground"
            >
              <span className="font-serif text-sm text-foreground">{field}</span>
              <span>=</span>
              <input
                type="text"
                value={selectedDiagramMeta.variables[field] ?? ""}
                onChange={(e) => handleVariableInput(field, e.target.value)}
                placeholder="?"
                className="h-6 w-14 rounded-md border border-border/80 bg-background px-1.5 font-mono text-xs text-foreground focus:border-primary focus:outline-none"
              />
            </label>
          ))}
        </div>
      ) : null}
    </div>
  );
}
