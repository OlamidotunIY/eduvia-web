import {
  ArrowUpRight,
  Circle,
  Eraser,
  Hand,
  Highlighter,
  Minus,
  MousePointer2,
  PenTool,
  Redo2,
  Square,
  Trash2,
  Type,
  Undo2,
} from "lucide-react";
import type { ComponentType } from "react";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";
import { BOARD_INK_PALETTE } from "../../application/engine/stroke-renderer";
import type { BoardToolId } from "../../application/store/board-session.store";

const TOOLS: Array<{
  id: BoardToolId;
  label: string;
  shortcut: string;
  icon: ComponentType<{ className?: string }>;
}> = [
  { id: "select", label: "Select", shortcut: "V", icon: MousePointer2 },
  { id: "hand", label: "Pan", shortcut: "H", icon: Hand },
  { id: "pen", label: "Pen", shortcut: "P", icon: PenTool },
  { id: "highlighter", label: "Highlighter", shortcut: "M", icon: Highlighter },
  { id: "eraser", label: "Eraser", shortcut: "E", icon: Eraser },
  { id: "line", label: "Line", shortcut: "L", icon: Minus },
  { id: "arrow", label: "Arrow", shortcut: "A", icon: ArrowUpRight },
  { id: "rectangle", label: "Rectangle", shortcut: "R", icon: Square },
  { id: "circle", label: "Circle", shortcut: "O", icon: Circle },
  { id: "text", label: "Text", shortcut: "T", icon: Type },
];

const STROKE_WIDTHS = [2, 4, 7] as const;

interface BoardFloatingToolbarProps {
  activeTool: BoardToolId;
  inkColor: string;
  strokeWidth: number;
  canUndo: boolean;
  canRedo: boolean;
  canEdit: boolean;
  onSelectTool: (tool: BoardToolId) => void;
  onSelectColor: (color: string) => void;
  onSelectWidth: (width: number) => void;
  onUndo: () => void;
  onRedo: () => void;
  onClear: () => void;
}

export function BoardFloatingToolbar({
  activeTool,
  inkColor,
  strokeWidth,
  canUndo,
  canRedo,
  canEdit,
  onSelectTool,
  onSelectColor,
  onSelectWidth,
  onUndo,
  onRedo,
  onClear,
}: BoardFloatingToolbarProps) {
  return (
    <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-border/70 bg-background/92 px-2.5 py-1.5 shadow-lg backdrop-blur-md">
      <div className="flex items-center gap-0.5">
        {TOOLS.map((tool) => {
          const Icon = tool.icon;
          const isReadOnlyTool = tool.id === "hand" || tool.id === "select";
          const disabled = !canEdit && !isReadOnlyTool;
          const active = activeTool === tool.id;
          return (
            <Button
              key={tool.id}
              type="button"
              size="icon-xs"
              variant={active ? "secondary" : "ghost"}
              disabled={disabled}
              onClick={() => onSelectTool(tool.id)}
              title={`${tool.label} (${tool.shortcut})`}
              aria-label={tool.label}
              className={cn(
                "size-8 rounded-xl",
                active && "bg-primary/15 text-primary hover:bg-primary/20",
              )}
            >
              <Icon className="size-4" />
            </Button>
          );
        })}
      </div>

      {canEdit ? (
        <>
          <div className="h-5 w-px bg-border/70 mx-0.5" />

          {/* Ink Palette */}
          <div className="flex items-center gap-1">
            {BOARD_INK_PALETTE.slice(0, 6).map((color) => (
              <button
                key={color}
                type="button"
                onClick={() => onSelectColor(color)}
                aria-label={`Ink color ${color}`}
                className={cn(
                  "size-5 rounded-full border transition-transform cursor-pointer",
                  inkColor === color
                    ? "scale-115 ring-2 ring-primary ring-offset-1 ring-offset-background border-transparent"
                    : "border-border/60 hover:scale-105",
                )}
                style={{ backgroundColor: color }}
              />
            ))}
          </div>

          <div className="h-5 w-px bg-border/70 mx-0.5" />

          {/* Stroke Width */}
          <div className="flex items-center gap-0.5">
            {STROKE_WIDTHS.map((width) => (
              <button
                key={width}
                type="button"
                onClick={() => onSelectWidth(width)}
                title={`Stroke width ${width}px`}
                className={cn(
                  "grid size-7 place-items-center rounded-lg transition-colors cursor-pointer",
                  strokeWidth === width
                    ? "bg-primary/15 text-primary"
                    : "hover:bg-secondary",
                )}
              >
                <span
                  className="rounded-full bg-current"
                  style={{ width: width + 3, height: width + 3 }}
                />
              </button>
            ))}
          </div>

          <div className="h-5 w-px bg-border/70 mx-0.5" />

          {/* Undo / Redo / Clear */}
          <div className="flex items-center gap-0.5">
            <Button
              type="button"
              size="icon-xs"
              variant="ghost"
              disabled={!canUndo}
              onClick={onUndo}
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
              onClick={onRedo}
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
              onClick={onClear}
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
  );
}
