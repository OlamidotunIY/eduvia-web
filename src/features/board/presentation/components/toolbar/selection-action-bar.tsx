import {
  Calculator,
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
import type { BoardMathOperation } from "../../../infrastructure/rest/board-math.api";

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
  onDuplicate: () => void;
  onCopy: () => void;
  onCut: () => void;
  onBeautify: () => void;
  onSnapSymbol: (symbol: string) => void;
  onUpdateDiagramVariables: (variables: Record<string, string>) => void;
  onToggleDiagramLabels: (show: boolean) => void;
  onRecognizeMath: () => Promise<string>;
  onPlotGraph: (expression: string) => Promise<void>;
  onSolveMath: (expression: string, operation: BoardMathOperation) => Promise<void>;
  onDelete: () => void;
}

const MATH_OPERATIONS: Array<{ id: BoardMathOperation; label: string }> = [
  { id: "solve", label: "Solve" },
  { id: "simplify", label: "Simplify" },
  { id: "factor", label: "Factor" },
  { id: "expand", label: "Expand" },
  { id: "differentiate", label: "d/dx" },
  { id: "integrate", label: "∫ dx" },
  { id: "stats", label: "Stats" },
];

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
 * Contextual floating toolbar that appears only when a board area with content is selected.
 * Includes Duplicate, Copy, Cut, Beautify, $Q Symbol Snap, and Per-Diagram Scoped Variables.
 */
export function SelectionActionBar({
  bounds,
  containerSize,
  canEdit,
  symbolCandidates,
  selectedDiagramMeta,
  onDuplicate,
  onCopy,
  onCut,
  onBeautify,
  onSnapSymbol,
  onUpdateDiagramVariables,
  onToggleDiagramLabels,
  onRecognizeMath,
  onPlotGraph,
  onSolveMath,
  onDelete,
}: SelectionActionBarProps) {
  const [openSubPanel, setOpenSubPanel] = useState<
    "symbol" | "vars" | "math" | null
  >(null);
  const [mathExpr, setMathExpr] = useState("");
  const [mathBusy, setMathBusy] = useState(false);
  const [mathError, setMathError] = useState<string | null>(null);

  const handleOpenMathPanel = async () => {
    if (openSubPanel === "math") {
      setOpenSubPanel(null);
      return;
    }
    setOpenSubPanel("math");
    setMathError(null);
    if (!mathExpr.trim()) {
      setMathBusy(true);
      try {
        const recognized = await onRecognizeMath();
        if (recognized) setMathExpr(recognized);
      } catch {
        // Teacher can still type/edit expression directly
      } finally {
        setMathBusy(false);
      }
    }
  };

  const handleRunGraph = async () => {
    const expr = mathExpr.trim();
    if (!expr) {
      setMathError("Enter or confirm an equation first.");
      return;
    }
    setMathBusy(true);
    setMathError(null);
    try {
      await onPlotGraph(expr);
      setOpenSubPanel(null);
    } catch {
      setMathError("Could not plot graph. Check the expression syntax.");
    } finally {
      setMathBusy(false);
    }
  };

  const handleRunMathOp = async (op: BoardMathOperation) => {
    const expr = mathExpr.trim();
    if (!expr) {
      setMathError("Enter or confirm an expression first.");
      return;
    }
    setMathBusy(true);
    setMathError(null);
    try {
      await onSolveMath(expr, op);
      setOpenSubPanel(null);
    } catch {
      setMathError(`Could not run ${op}. Check the expression syntax.`);
    } finally {
      setMathBusy(false);
    }
  };

  const centerX = (bounds.minX + bounds.maxX) / 2;
  const clampedX = Math.max(200, Math.min(containerSize.width - 200, centerX));
  const preferAbove = bounds.minY > 74;
  const topY = preferAbove
    ? Math.max(12, bounds.minY - 54)
    : Math.min(containerSize.height - 110, bounds.maxY + 12);

  const diagramFields = selectedDiagramMeta
    ? getDiagramVariableFields(selectedDiagramMeta)
    : [];

  const handleVariableInput = (key: string, raw: string) => {
    if (!selectedDiagramMeta) return;
    const nextVars: Record<string, string> = {
      ...selectedDiagramMeta.variables,
      [key]: raw,
    };

    // Smart trig convenience: when entering θ on a right triangle, auto-fill φ = 90° - θ if φ is blank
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

  return (
    <div
      className="pointer-events-auto absolute z-25 flex -translate-x-1/2 flex-col items-center gap-1.5"
      style={{ left: clampedX, top: topY }}
      onPointerDown={(e) => e.stopPropagation()}
    >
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

            <Button
              type="button"
              variant={openSubPanel === "math" ? "secondary" : "ghost"}
              size="xs"
              onClick={() => void handleOpenMathPanel()}
              title="Plot Graph & Solve Math (SymPy)"
              className="h-7 gap-1 rounded-lg px-2 text-xs font-medium"
            >
              <Calculator className="size-3.5" />
              <span>Math & Graph</span>
            </Button>

            {symbolCandidates.length > 0 ? (
              <Button
                type="button"
                variant={openSubPanel === "symbol" ? "secondary" : "ghost"}
                size="xs"
                onClick={() =>
                  setOpenSubPanel((p) => (p === "symbol" ? null : "symbol"))
                }
                title="Snap handwritten symbol (Math / Physics / Chemistry / Sets)"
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
                title="Edit scoped diagram variables (unique to this shape/question)"
                className="h-7 gap-1 rounded-lg px-2 text-xs font-medium"
              >
                <Variable className="size-3.5" />
                <span>Variables</span>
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

      {/* Math & Graph Engine Panel (HMER + SymPy + Plot Graph) */}
      {openSubPanel === "math" ? (
        <div className="w-[340px] space-y-2 rounded-xl border border-border/80 bg-popover/98 p-2.5 shadow-xl backdrop-blur-md">
          <div className="flex items-center gap-1.5">
            <input
              type="text"
              value={mathExpr}
              onChange={(e) => setMathExpr(e.target.value)}
              placeholder={
                mathBusy
                  ? "Recognizing handwriting..."
                  : "e.g. x^2 - 4x + 3 or 2x + 5 = 17"
              }
              className="h-7 flex-1 rounded-lg border border-border/80 bg-background px-2 font-mono text-xs text-foreground focus:border-primary focus:outline-none"
            />
            <Button
              type="button"
              size="xs"
              disabled={mathBusy}
              onClick={() => void handleRunGraph()}
              className="h-7 shrink-0 gap-1 rounded-lg px-2.5 text-xs"
            >
              {mathBusy ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <LineChart className="size-3.5" />
              )}
              <span>Plot Graph</span>
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-1">
            {MATH_OPERATIONS.map((op) => (
              <button
                key={op.id}
                type="button"
                disabled={mathBusy}
                onClick={() => void handleRunMathOp(op.id)}
                className="rounded-md border border-border/70 bg-background/70 px-2 py-1 text-[11px] font-medium text-foreground transition-colors hover:border-primary/60 hover:bg-primary/12 hover:text-primary disabled:opacity-50 cursor-pointer"
              >
                {op.label}
              </button>
            ))}
          </div>

          {mathError ? (
            <p className="text-[11px] text-destructive">{mathError}</p>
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
      {openSubPanel === "vars" && selectedDiagramMeta && diagramFields.length > 0 ? (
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
