import {
  Eraser,
  Feather,
  Hand,
  Lasso,
  MousePointer2,
  Pencil,
  PenTool,
  Redo2,
  Shapes,
  Trash2,
  Type,
  Undo2,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { BoardEraserMode } from "@/shared/domain";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";
import type {
  BoardPenVariant,
  BoardShapeKind,
  BoardToolId,
} from "../../application/store/board-session.store";
import { EraserPopover } from "./toolbar/eraser-popover";
import { PenPopover } from "./toolbar/pen-popover";
import { ShapesPopover } from "./toolbar/shapes-popover";

type PopoverTool = "pen" | "eraser" | "shape";

const LONG_PRESS_MS = 360;

interface BoardFloatingToolbarProps {
  activeTool: BoardToolId;
  penVariant: BoardPenVariant;
  inkColor: string;
  recentColors: string[];
  strokeWidth: number;
  eraserMode: BoardEraserMode;
  eraserWidth: number;
  activeShape: BoardShapeKind;
  activeSymbol: string;
  shapeFill: boolean;
  shapeShowLabels: boolean;
  canUndo: boolean;
  canRedo: boolean;
  canEdit: boolean;
  onSelectTool: (tool: BoardToolId) => void;
  onSelectPenVariant: (variant: BoardPenVariant) => void;
  onSelectColor: (color: string) => void;
  onSelectWidth: (width: number) => void;
  onSelectEraserMode: (mode: BoardEraserMode) => void;
  onSelectEraserWidth: (width: number) => void;
  onSelectShape: (shape: BoardShapeKind) => void;
  onSelectSymbol: (symbol: string) => void;
  onToggleShapeFill: (fill: boolean) => void;
  onToggleShapeLabels: (show: boolean) => void;
  onUndo: () => void;
  onRedo: () => void;
  onClear: () => void;
}

export function BoardFloatingToolbar({
  activeTool,
  penVariant,
  inkColor,
  recentColors,
  strokeWidth,
  eraserMode,
  eraserWidth,
  activeShape,
  activeSymbol,
  shapeFill,
  shapeShowLabels,
  canUndo,
  canRedo,
  canEdit,
  onSelectTool,
  onSelectPenVariant,
  onSelectColor,
  onSelectWidth,
  onSelectEraserMode,
  onSelectEraserWidth,
  onSelectShape,
  onSelectSymbol,
  onToggleShapeFill,
  onToggleShapeLabels,
  onUndo,
  onRedo,
  onClear,
}: BoardFloatingToolbarProps) {
  const [openPopover, setOpenPopover] = useState<PopoverTool | null>(null);
  const toolbarRootRef = useRef<HTMLDivElement | null>(null);
  const longPressTimerRef = useRef<number | null>(null);
  const longPressTriggeredRef = useRef(false);

  // Dismiss any open pop-up when clicking anywhere outside the toolbar/pop-up
  useEffect(() => {
    if (!openPopover) return;
    const handleOutsidePointerDown = (e: PointerEvent) => {
      const root = toolbarRootRef.current;
      if (root && !root.contains(e.target as Node)) {
        setOpenPopover(null);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenPopover(null);
    };
    document.addEventListener("pointerdown", handleOutsidePointerDown, true);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener(
        "pointerdown",
        handleOutsidePointerDown,
        true,
      );
      document.removeEventListener("keydown", handleEscape);
    };
  }, [openPopover]);

  useEffect(() => {
    return () => {
      if (longPressTimerRef.current !== null) {
        window.clearTimeout(longPressTimerRef.current);
      }
    };
  }, []);

  const clearLongPress = () => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  /**
   * Exact UX rule:
   * - Single click on any tool activates it with its saved settings (NEVER opens pop-up).
   * - Long-press (~360ms) on Pen, Eraser, or Shapes activates it AND opens its pop-up.
   */
  const handlePopoverToolPointerDown = (tool: PopoverTool) => {
    longPressTriggeredRef.current = false;
    clearLongPress();
    longPressTimerRef.current = window.setTimeout(() => {
      longPressTriggeredRef.current = true;
      onSelectTool(tool);
      setOpenPopover(tool);
    }, LONG_PRESS_MS);
  };

  const handlePopoverToolClick = (tool: PopoverTool) => {
    if (longPressTriggeredRef.current) {
      longPressTriggeredRef.current = false;
      return;
    }
    onSelectTool(tool);
    setOpenPopover(null);
  };

  const handleSimpleToolClick = (tool: BoardToolId) => {
    setOpenPopover(null);
    onSelectTool(tool);
  };

  const ActivePenIcon =
    penVariant === "fountain"
      ? Feather
      : penVariant === "pencil"
        ? Pencil
        : PenTool;

  return (
    <div ref={toolbarRootRef} className="relative flex items-center">
      {/* Floating Pop-up anchored cleanly to the right of the vertical dock */}
      {openPopover === "pen" && canEdit ? (
        <div className="absolute left-full top-0 ml-2.5 z-30">
          <PenPopover
            penVariant={penVariant}
            strokeWidth={strokeWidth}
            inkColor={inkColor}
            recentColors={recentColors}
            onSelectVariant={onSelectPenVariant}
            onSelectWidth={onSelectWidth}
            onSelectColor={onSelectColor}
          />
        </div>
      ) : null}

      {openPopover === "eraser" && canEdit ? (
        <div className="absolute left-full top-0 ml-2.5 z-30">
          <EraserPopover
            eraserMode={eraserMode}
            eraserWidth={eraserWidth}
            onSelectMode={onSelectEraserMode}
            onSelectWidth={onSelectEraserWidth}
          />
        </div>
      ) : null}

      {openPopover === "shape" && canEdit ? (
        <div className="absolute left-full top-1/2 -translate-y-1/2 ml-2.5 z-30">
          <ShapesPopover
            activeTool={activeTool}
            activeShape={activeShape}
            activeSymbol={activeSymbol}
            shapeFill={shapeFill}
            shapeShowLabels={shapeShowLabels}
            onSelectShape={(shape) => {
              onSelectShape(shape);
              setOpenPopover(null);
            }}
            onSelectSymbol={(sym) => {
              onSelectSymbol(sym);
              setOpenPopover(null);
            }}
            onToggleFill={onToggleShapeFill}
            onToggleLabels={onToggleShapeLabels}
          />
        </div>
      ) : null}

      {/* Vertical Left-Edge Drawing Toolbar */}
      <div className="flex flex-col items-center gap-1 rounded-2xl border border-border/70 bg-background/92 px-1.5 py-2 shadow-lg backdrop-blur-md">
        <div className="flex flex-col items-center gap-0.5">
          {/* Object Select (Click & Drag Corner Handles to Resize) */}
          <Button
            type="button"
            size="icon-xs"
            variant={activeTool === "pointer" ? "secondary" : "ghost"}
            onClick={() => handleSimpleToolClick("pointer")}
            title="Select Object & Resize (V)"
            aria-label="Select Object"
            className={cn(
              "size-8 rounded-xl",
              activeTool === "pointer" &&
                "bg-primary/15 text-primary hover:bg-primary/20",
            )}
          >
            <MousePointer2 className="size-4" />
          </Button>

          {/* Freehand Lasso Select */}
          <Button
            type="button"
            size="icon-xs"
            variant={activeTool === "select" ? "secondary" : "ghost"}
            onClick={() => handleSimpleToolClick("select")}
            title="Freehand Lasso Select (L)"
            aria-label="Freehand Select"
            className={cn(
              "size-8 rounded-xl",
              activeTool === "select" &&
                "bg-primary/15 text-primary hover:bg-primary/20",
            )}
          >
            <Lasso className="size-4" />
          </Button>

          {/* Hand / Pan */}
          <Button
            type="button"
            size="icon-xs"
            variant={activeTool === "hand" ? "secondary" : "ghost"}
            onClick={() => handleSimpleToolClick("hand")}
            title="Pan (H)"
            aria-label="Pan"
            className={cn(
              "size-8 rounded-xl",
              activeTool === "hand" &&
                "bg-primary/15 text-primary hover:bg-primary/20",
            )}
          >
            <Hand className="size-4" />
          </Button>

          {/* Unified Pen (Normal / Fountain / Pencil + Width + Colors) */}
          <Button
            type="button"
            size="icon-xs"
            variant={activeTool === "pen" ? "secondary" : "ghost"}
            disabled={!canEdit}
            title="Pen (P) — Long-press when active for options"
            aria-label="Pen"
            aria-expanded={openPopover === "pen"}
            onPointerDown={() => handlePopoverToolPointerDown("pen")}
            onPointerUp={clearLongPress}
            onPointerLeave={clearLongPress}
            onPointerCancel={clearLongPress}
            onClick={() => handlePopoverToolClick("pen")}
            className={cn(
              "relative size-8 rounded-xl",
              activeTool === "pen" &&
                "bg-primary/15 text-primary hover:bg-primary/20",
            )}
          >
            <ActivePenIcon className="size-4" />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute right-1 bottom-1 size-2 rounded-full ring-1 ring-background"
              style={{ backgroundColor: inkColor }}
            />
          </Button>

          {/* Unified Eraser (Stroke / Area + Duster Size) */}
          <Button
            type="button"
            size="icon-xs"
            variant={activeTool === "eraser" ? "secondary" : "ghost"}
            disabled={!canEdit}
            title="Eraser (E) — Long-press when active for options"
            aria-label="Eraser"
            aria-expanded={openPopover === "eraser"}
            onPointerDown={() => handlePopoverToolPointerDown("eraser")}
            onPointerUp={clearLongPress}
            onPointerLeave={clearLongPress}
            onPointerCancel={clearLongPress}
            onClick={() => handlePopoverToolClick("eraser")}
            className={cn(
              "size-8 rounded-xl",
              activeTool === "eraser" &&
                "bg-primary/15 text-primary hover:bg-primary/20",
            )}
          >
            <Eraser className="size-4" />
          </Button>

          {/* Unified Shapes & Symbols */}
          <Button
            type="button"
            size="icon-xs"
            variant={
              activeTool === "shape" || activeTool === "symbol"
                ? "secondary"
                : "ghost"
            }
            disabled={!canEdit}
            title="Shapes & Symbols (S) — Long-press for Shapes or Symbols"
            aria-label="Shapes and Symbols"
            aria-expanded={openPopover === "shape"}
            onPointerDown={() => handlePopoverToolPointerDown("shape")}
            onPointerUp={clearLongPress}
            onPointerLeave={clearLongPress}
            onPointerCancel={clearLongPress}
            onClick={() => handlePopoverToolClick("shape")}
            className={cn(
              "size-8 rounded-xl",
              (activeTool === "shape" || activeTool === "symbol") &&
                "bg-primary/15 text-primary hover:bg-primary/20",
            )}
          >
            {activeTool === "symbol" ? (
              <span className="font-serif text-sm font-semibold leading-none">
                {activeSymbol}
              </span>
            ) : (
              <Shapes className="size-4" />
            )}
          </Button>

          {/* Text (kept as-is for now) */}
          <Button
            type="button"
            size="icon-xs"
            variant={activeTool === "text" ? "secondary" : "ghost"}
            disabled={!canEdit}
            onClick={() => handleSimpleToolClick("text")}
            title="Text (T)"
            aria-label="Text"
            className={cn(
              "size-8 rounded-xl",
              activeTool === "text" &&
                "bg-primary/15 text-primary hover:bg-primary/20",
            )}
          >
            <Type className="size-4" />
          </Button>
        </div>

        {canEdit ? (
          <>
            <div className="my-0.5 h-px w-5 bg-border/70" />

            {/* Undo / Redo / Clear */}
            <div className="flex flex-col items-center gap-0.5">
              <Button
                type="button"
                size="icon-xs"
                variant="ghost"
                disabled={!canUndo}
                onClick={() => {
                  setOpenPopover(null);
                  onUndo();
                }}
                title="Undo (Ctrl+Z)"
                aria-label="Undo"
                className="size-8 rounded-xl"
              >
                <Undo2 className="size-4" />
              </Button>
              <Button
                type="button"
                size="icon-xs"
                variant="ghost"
                disabled={!canRedo}
                onClick={() => {
                  setOpenPopover(null);
                  onRedo();
                }}
                title="Redo (Ctrl+Y)"
                aria-label="Redo"
                className="size-8 rounded-xl"
              >
                <Redo2 className="size-4" />
              </Button>
              <Button
                type="button"
                size="icon-xs"
                variant="ghost"
                onClick={() => {
                  setOpenPopover(null);
                  onClear();
                }}
                title="Clear canvas"
                aria-label="Clear canvas"
                className="size-8 rounded-xl text-destructive hover:text-destructive"
              >
                <Trash2 className="size-4" />
              </Button>
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}
