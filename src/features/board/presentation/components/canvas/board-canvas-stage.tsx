import { useCallback, useEffect, useRef, useState } from "react";
import type { BoardCanvasStroke, BoardSurfaceStyle } from "@/shared/domain";
import {
  BOARD_INK_PALETTE,
  computeAllBounds,
  computeFitViewport,
  findTopmostStrokeAt,
  renderBoardFrame,
  screenToWorld,
  selectStrokesInRect,
  translateStroke,
  worldToScreen,
  zoomAtPoint,
  type Bounds2D,
  type Point2D,
} from "../../../application/engine";
import {
  boardSessionStore,
  type BoardToolId,
} from "../../../application/store/board-session.store";
import { BoardFloatingToolbar } from "../board-floating-toolbar";
import { BoardViewportControls } from "../board-viewport-controls";

interface BoardCanvasStageProps {
  strokes: BoardCanvasStroke[];
  surfaceStyle: BoardSurfaceStyle;
  canEdit: boolean;
  canUndo: boolean;
  canRedo: boolean;
  onStrokeCommitted: (stroke: BoardCanvasStroke) => void;
  onStrokesReplaced: (strokes: BoardCanvasStroke[]) => void;
  onClearCanvas: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onSurfaceStyleChange: (style: BoardSurfaceStyle) => void;
  children?: React.ReactNode;
}

const KEY_TO_TOOL: Record<string, BoardToolId> = {
  v: "select",
  h: "hand",
  p: "pen",
  m: "highlighter",
  e: "eraser",
  l: "line",
  a: "arrow",
  r: "rectangle",
  o: "circle",
  t: "text",
};

export function BoardCanvasStage({
  strokes,
  surfaceStyle,
  canEdit,
  canUndo,
  canRedo,
  onStrokeCommitted,
  onStrokesReplaced,
  onClearCanvas,
  onUndo,
  onRedo,
  onSurfaceStyleChange,
  children,
}: BoardCanvasStageProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const activeTool = boardSessionStore((s) => s.activeTool);
  const inkColor = boardSessionStore((s) => s.inkColor);
  const strokeWidth = boardSessionStore((s) => s.strokeWidth);
  const viewport = boardSessionStore((s) => s.viewport);
  const setActiveTool = boardSessionStore((s) => s.setActiveTool);
  const setInkColor = boardSessionStore((s) => s.setInkColor);
  const setStrokeWidth = boardSessionStore((s) => s.setStrokeWidth);
  const setViewport = boardSessionStore((s) => s.setViewport);
  const resetViewport = boardSessionStore((s) => s.resetViewport);

  const [size, setSize] = useState({ width: 1200, height: 720 });
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [spacePressed, setSpacePressed] = useState(false);
  const [textDraft, setTextDraft] = useState<{
    world: Point2D;
    value: string;
  } | null>(null);

  const activeStrokeRef = useRef<BoardCanvasStroke | null>(null);
  const marqueeRef = useRef<{ start: Point2D; current: Point2D } | null>(null);
  const panStartRef = useRef<{
    screen: Point2D;
    panX: number;
    panY: number;
  } | null>(null);
  const dragSelectionRef = useRef<{
    lastWorld: Point2D;
    moved: boolean;
  } | null>(null);
  const strokesRef = useRef(strokes);
  useEffect(() => {
    strokesRef.current = strokes;
  }, [strokes]);

  const effectiveTool: BoardToolId = spacePressed
    ? "hand"
    : !canEdit && activeTool !== "select" && activeTool !== "hand"
      ? "hand"
      : activeTool;

  // Responsive canvas sizing
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (!rect) return;
      setSize({
        width: Math.max(1, Math.floor(rect.width)),
        height: Math.max(1, Math.floor(rect.height)),
      });
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Render canvas frame
  const paint = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.floor(size.width * dpr);
    const targetH = Math.floor(size.height * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    const isDarkTheme = document.documentElement.classList.contains("dark");
    const marquee = marqueeRef.current
      ? ({
          minX: Math.min(marqueeRef.current.start.x, marqueeRef.current.current.x),
          minY: Math.min(marqueeRef.current.start.y, marqueeRef.current.current.y),
          maxX: Math.max(marqueeRef.current.start.x, marqueeRef.current.current.x),
          maxY: Math.max(marqueeRef.current.start.y, marqueeRef.current.current.y),
        } satisfies Bounds2D)
      : null;

    renderBoardFrame(
      ctx,
      size.width,
      size.height,
      dpr,
      viewport,
      surfaceStyle,
      strokes,
      activeStrokeRef.current,
      selectedIds,
      marquee,
      isDarkTheme,
    );
  }, [size.width, size.height, viewport, surfaceStyle, strokes, selectedIds]);

  useEffect(() => {
    paint();
  }, [paint]);

  // Keyboard shortcuts
  useEffect(() => {
    const isTypingTarget = (target: EventTarget | null) =>
      target instanceof HTMLInputElement ||
      target instanceof HTMLTextAreaElement ||
      (target instanceof HTMLElement && target.isContentEditable);

    const onKeyDown = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target)) return;

      if (e.code === "Space") {
        e.preventDefault();
        setSpacePressed(true);
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) onRedo();
        else onUndo();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "y") {
        e.preventDefault();
        onRedo();
        return;
      }

      if (
        (e.key === "Delete" || e.key === "Backspace") &&
        canEdit &&
        selectedIds.size > 0
      ) {
        e.preventDefault();
        const next = strokesRef.current.filter((s) => !selectedIds.has(s.id));
        setSelectedIds(new Set());
        onStrokesReplaced(next);
        return;
      }

      const mapped = KEY_TO_TOOL[e.key.toLowerCase()];
      if (mapped && !e.metaKey && !e.ctrlKey && !e.altKey) {
        setActiveTool(mapped);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === "Space") setSpacePressed(false);
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [canEdit, onRedo, onStrokesReplaced, onUndo, selectedIds, setActiveTool]);

  const getLocalScreenPoint = (e: React.PointerEvent | React.WheelEvent): Point2D => {
    const rect = canvasRef.current?.getBoundingClientRect();
    return {
      x: e.clientX - (rect?.left ?? 0),
      y: e.clientY - (rect?.top ?? 0),
    };
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const screenPt = getLocalScreenPoint(e);
    if (e.ctrlKey || e.metaKey) {
      const factor = e.deltaY < 0 ? 1.1 : 0.9;
      setViewport(zoomAtPoint(viewport, screenPt, viewport.zoom * factor));
    } else {
      setViewport({
        panX: viewport.panX - e.deltaX,
        panY: viewport.panY - e.deltaY,
      });
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const screenPt = getLocalScreenPoint(e);
    const worldPt = screenToWorld(screenPt, viewport);

    if (effectiveTool === "hand" || e.button === 1) {
      panStartRef.current = {
        screen: screenPt,
        panX: viewport.panX,
        panY: viewport.panY,
      };
      return;
    }

    if (effectiveTool === "select") {
      const hit = findTopmostStrokeAt(worldPt, strokes, 12 / viewport.zoom);
      if (hit) {
        const nextSet = selectedIds.has(hit.id)
          ? selectedIds
          : new Set([hit.id]);
        setSelectedIds(nextSet);
        if (canEdit) {
          dragSelectionRef.current = { lastWorld: worldPt, moved: false };
        }
      } else {
        setSelectedIds(new Set());
        marqueeRef.current = { start: worldPt, current: worldPt };
      }
      return;
    }

    if (!canEdit) return;

    if (effectiveTool === "text") {
      setTextDraft({ world: worldPt, value: "" });
      return;
    }

    if (effectiveTool === "eraser") {
      const hit = findTopmostStrokeAt(worldPt, strokes, 14 / viewport.zoom);
      if (hit) {
        onStrokesReplaced(strokes.filter((s) => s.id !== hit.id));
      }
      return;
    }

    const colorIndex = Math.max(
      0,
      BOARD_INK_PALETTE.indexOf(inkColor as (typeof BOARD_INK_PALETTE)[number]),
    );
    const kind =
      effectiveTool === "line"
        ? "line"
        : effectiveTool === "arrow"
          ? "arrow"
          : effectiveTool === "rectangle"
            ? "rect"
            : effectiveTool === "circle"
              ? "ellipse"
              : "freehand";

    activeStrokeRef.current = {
      id: crypto.randomUUID(),
      points: [{ x: worldPt.x, y: worldPt.y }],
      colorIndex,
      color: inkColor,
      strokeWidth,
      isHighlighter: effectiveTool === "highlighter",
      kind,
    };
    paint();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const screenPt = getLocalScreenPoint(e);
    const worldPt = screenToWorld(screenPt, viewport);

    if (panStartRef.current) {
      setViewport({
        panX: panStartRef.current.panX + (screenPt.x - panStartRef.current.screen.x),
        panY: panStartRef.current.panY + (screenPt.y - panStartRef.current.screen.y),
      });
      return;
    }

    if (dragSelectionRef.current && selectedIds.size > 0 && canEdit) {
      const dx = worldPt.x - dragSelectionRef.current.lastWorld.x;
      const dy = worldPt.y - dragSelectionRef.current.lastWorld.y;
      if (Math.abs(dx) > 0.2 || Math.abs(dy) > 0.2) {
        dragSelectionRef.current.lastWorld = worldPt;
        dragSelectionRef.current.moved = true;
        onStrokesReplaced(
          strokesRef.current.map((s) =>
            selectedIds.has(s.id) ? translateStroke(s, dx, dy) : s,
          ),
        );
      }
      return;
    }

    if (marqueeRef.current) {
      marqueeRef.current.current = worldPt;
      paint();
      return;
    }

    if (effectiveTool === "eraser" && e.buttons === 1 && canEdit) {
      const hit = findTopmostStrokeAt(worldPt, strokesRef.current, 14 / viewport.zoom);
      if (hit) {
        onStrokesReplaced(strokesRef.current.filter((s) => s.id !== hit.id));
      }
      return;
    }

    const active = activeStrokeRef.current;
    if (!active) return;

    if (active.kind === "freehand") {
      active.points.push({ x: worldPt.x, y: worldPt.y });
    } else {
      active.points = [active.points[0], { x: worldPt.x, y: worldPt.y }];
    }
    paint();
  };

  const handlePointerUp = () => {
    panStartRef.current = null;
    dragSelectionRef.current = null;

    if (marqueeRef.current) {
      const rect: Bounds2D = {
        minX: Math.min(marqueeRef.current.start.x, marqueeRef.current.current.x),
        minY: Math.min(marqueeRef.current.start.y, marqueeRef.current.current.y),
        maxX: Math.max(marqueeRef.current.start.x, marqueeRef.current.current.x),
        maxY: Math.max(marqueeRef.current.start.y, marqueeRef.current.current.y),
      };
      marqueeRef.current = null;
      setSelectedIds(new Set(selectStrokesInRect(rect, strokesRef.current)));
      paint();
      return;
    }

    const active = activeStrokeRef.current;
    if (active) {
      activeStrokeRef.current = null;
      onStrokeCommitted(active);
      paint();
    }
  };

  const commitTextDraft = () => {
    if (!textDraft) return;
    const value = textDraft.value.trim();
    if (value) {
      const colorIndex = Math.max(
        0,
        BOARD_INK_PALETTE.indexOf(inkColor as (typeof BOARD_INK_PALETTE)[number]),
      );
      onStrokeCommitted({
        id: crypto.randomUUID(),
        points: [{ x: textDraft.world.x, y: textDraft.world.y }],
        colorIndex,
        color: inkColor,
        strokeWidth,
        isHighlighter: false,
        kind: "text",
        text: value,
      });
    }
    setTextDraft(null);
  };

  const handleFitToContent = () => {
    const bounds = computeAllBounds(strokes);
    if (!bounds) {
      resetViewport();
      return;
    }
    setViewport(computeFitViewport(bounds, size));
  };

  const textScreen = textDraft ? worldToScreen(textDraft.world, viewport) : null;

  return (
    <div
      ref={containerRef}
      className="relative flex-1 w-full h-full overflow-hidden select-none touch-none"
    >
      <canvas
        ref={canvasRef}
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="block h-full w-full"
        style={{
          cursor:
            effectiveTool === "hand"
              ? "grab"
              : effectiveTool === "select"
                ? "default"
                : effectiveTool === "text"
                  ? "text"
                  : "crosshair",
        }}
      />

      {/* World-transformed object overlay layer */}
      {children ? (
        <div
          className="pointer-events-none absolute inset-0 origin-top-left"
          style={{
            transform: `translate(${viewport.panX}px, ${viewport.panY}px) scale(${viewport.zoom})`,
          }}
        >
          {children}
        </div>
      ) : null}

      {/* Inline Text Tool Input */}
      {textDraft && textScreen ? (
        <textarea
          autoFocus
          rows={2}
          value={textDraft.value}
          onChange={(e) =>
            setTextDraft({ ...textDraft, value: e.target.value })
          }
          onBlur={commitTextDraft}
          onKeyDown={(e) => {
            if (e.key === "Escape") setTextDraft(null);
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              commitTextDraft();
            }
          }}
          placeholder="Type text…"
          style={{
            left: textScreen.x,
            top: textScreen.y,
            color: inkColor,
          }}
          className="absolute z-20 min-w-44 rounded-lg border border-primary/50 bg-background/90 px-2 py-1 text-sm font-medium shadow-md outline-none"
        />
      ) : null}

      {/* Floating Bottom-Center Toolbar */}
      <div className="pointer-events-none absolute bottom-4 inset-x-0 z-10 flex justify-center px-4">
        <div className="pointer-events-auto">
          <BoardFloatingToolbar
            activeTool={effectiveTool}
            inkColor={inkColor}
            strokeWidth={strokeWidth}
            canUndo={canUndo}
            canRedo={canRedo}
            canEdit={canEdit}
            onSelectTool={setActiveTool}
            onSelectColor={setInkColor}
            onSelectWidth={setStrokeWidth}
            onUndo={onUndo}
            onRedo={onRedo}
            onClear={onClearCanvas}
          />
        </div>
      </div>

      {/* Floating Bottom-Right Viewport Controls */}
      <div className="absolute bottom-4 right-4 z-10">
        <BoardViewportControls
          zoom={viewport.zoom}
          surfaceStyle={surfaceStyle}
          canChangeSurface={canEdit}
          onZoomIn={() =>
            setViewport(
              zoomAtPoint(
                viewport,
                { x: size.width / 2, y: size.height / 2 },
                viewport.zoom * 1.2,
              ),
            )
          }
          onZoomOut={() =>
            setViewport(
              zoomAtPoint(
                viewport,
                { x: size.width / 2, y: size.height / 2 },
                viewport.zoom / 1.2,
              ),
            )
          }
          onResetZoom={resetViewport}
          onFitToContent={handleFitToContent}
          onSurfaceStyleChange={onSurfaceStyleChange}
        />
      </div>
    </div>
  );
}
