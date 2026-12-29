import {
  Check,
  CheckCircle2,
  Copy,
  CopyPlus,
  LineChart,
  Loader2,
  Scissors,
  Sigma,
  Sparkles,
  Trash2,
  Variable,
  X,
} from "lucide-react";
import { useState } from "react";
import type { BoardDiagramMeta } from "@/shared/domain";
import { Button } from "@/shared/ui/button";
import type { RecognizedSymbolCandidate } from "../../../application/engine";
import type { RecognizeMathResponse } from "../../../infrastructure/rest/board-math.api";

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
  canWriteSolution?: boolean;
  onWriteSolution?: () => void;
  onDelete: () => void;
}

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
 * Automatically checks whether selected ink is a plottable equation and shows a single
 * Graph icon (or a loading spinner while detecting) to plot directly onto the board graph.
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
  canWriteSolution = false,
  onWriteSolution,
  onDelete,
}: SelectionActionBarProps) {
  const [openSubPanel, setOpenSubPanel] = useState<
    "symbol" | "vars" | "plotConfirm" | null
  >(null);
  const [plotDraft, setPlotDraft] = useState("");
  const [isPlottingGraph, setIsPlottingGraph] = useState(false);

  const centerX = (bounds.minX + bounds.maxX) / 2;
  const clampedX = Math.max(210, Math.min(containerSize.width - 210, centerX));
  const preferAbove = bounds.minY > 96;
  const topY = preferAbove
    ? Math.max(12, bounds.minY - 56)
    : Math.min(containerSize.height - 84, bounds.maxY + 12);

  const diagramFields = selectedDiagramMeta
    ? getDiagramVariableFields(selectedDiagramMeta)
    : [];

  const extractedExpr = selectionRecognition?.recognizedLatex?.trim() ?? "";
  const canPlotSelectedEquation = Boolean(
    selectionRecognition?.category === "math" &&
      selectionRecognition.canPlotGraph &&
      extractedExpr,
  );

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

  const handleOpenPlotConfirm = () => {
    if (!extractedExpr) return;
    if (openSubPanel === "plotConfirm") {
      setOpenSubPanel(null);
      return;
    }
    setPlotDraft(extractedExpr);
    setOpenSubPanel("plotConfirm");
  };

  const handleConfirmPlot = async () => {
    const trimmed = plotDraft.trim();
    if (!trimmed || isPlottingGraph) return;
    setIsPlottingGraph(true);
    try {
      await onPlotGraph(trimmed);
      setOpenSubPanel(null);
    } finally {
      setIsPlottingGraph(false);
    }
  };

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

            {canWriteSolution && onWriteSolution ? (
              <Button
                type="button"
                variant="secondary"
                size="xs"
                onClick={onWriteSolution}
                title="Write step-by-step solution to board"
                className="h-7 gap-1 rounded-lg px-2 text-xs font-medium text-primary"
              >
                <CheckCircle2 className="size-3.5" />
                <span>Write Solution</span>
              </Button>
            ) : null}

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

            {symbolCandidates.length > 0 && !canPlotSelectedEquation ? (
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

            {/* Single Graph icon (shows spinner while detecting; hidden if equation cannot be plotted) */}
            {isAnalyzingSelection ? (
              <span
                title="Checking if selection can be plotted"
                aria-label="Detecting plottable equation"
                className="grid size-7 place-items-center rounded-lg text-muted-foreground"
              >
                <Loader2 className="size-3.5 animate-spin" />
              </span>
            ) : canPlotSelectedEquation ? (
              <Button
                type="button"
                variant={openSubPanel === "plotConfirm" ? "secondary" : "ghost"}
                size="icon-xs"
                disabled={isPlottingGraph}
                onClick={handleOpenPlotConfirm}
                title={`Plot graph: ${extractedExpr}`}
                aria-label={`Plot graph: ${extractedExpr}`}
                className="size-7 rounded-lg text-primary hover:bg-primary/12 hover:text-primary"
              >
                {isPlottingGraph ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <LineChart className="size-3.5" />
                )}
              </Button>
            ) : null}

            {canWriteSolution && onWriteSolution ? (
              <Button
                type="button"
                variant="secondary"
                size="xs"
                onClick={onWriteSolution}
                title="Write step-by-step solution to board"
                className="h-7 gap-1 rounded-lg px-2 text-xs font-medium text-primary"
              >
                <CheckCircle2 className="size-3.5" />
                <span>Write Solution</span>
              </Button>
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

      {/* Editable Plot Equation Confirmation Popover */}
      {openSubPanel === "plotConfirm" ? (
        <div className="flex items-center gap-1.5 rounded-xl border border-primary/40 bg-popover/98 px-2.5 py-1.5 shadow-xl backdrop-blur-md">
          <span className="text-[11px] font-medium text-muted-foreground">
            Plot:
          </span>
          <input
            type="text"
            autoFocus
            value={plotDraft}
            onChange={(e) => setPlotDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") void handleConfirmPlot();
              if (e.key === "Escape") setOpenSubPanel(null);
            }}
            placeholder="e.g. y = 2x - 4"
            className="h-7 w-44 rounded-md border border-border/80 bg-background px-2 font-mono text-xs text-foreground focus:border-primary focus:outline-none"
          />
          <Button
            type="button"
            size="xs"
            disabled={!plotDraft.trim() || isPlottingGraph}
            onClick={() => void handleConfirmPlot()}
            className="h-7 gap-1 rounded-lg px-2 text-xs"
          >
            {isPlottingGraph ? (
              <Loader2 className="size-3 animate-spin" />
            ) : (
              <Check className="size-3" />
            )}
            <span>Plot</span>
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            onClick={() => setOpenSubPanel(null)}
            aria-label="Cancel plot"
            className="size-7 rounded-lg text-muted-foreground"
          >
            <X className="size-3.5" />
          </Button>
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
