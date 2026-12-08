import { useCallback, useEffect, useRef, useState } from "react";
import type { BoardCanvasStroke, BoardSurfaceStyle } from "@/shared/domain";
import {
  BOARD_INK_PALETTE,
  computeAllBounds,
  computeFitViewport,
  renderBoardFrame,
  zoomAtPoint,
  type Bounds2D,
} from "../../../application/engine";
import {
  boardSessionStore,
  type BoardToolId,
} from "../../../application/store/board-session.store";
import { BoardFloatingToolbar } from "../board-floating-toolbar";
import { BoardViewportControls } from "../board-viewport-controls";
import {
  BoardTextDraftOverlay,
  type BoardTextDraft,
} from "./board-text-draft-overlay";
import { useBoardKeyboardShortcuts } from "./use-board-keyboard-shortcuts";
import { useCanvasPointerController } from "./use-canvas-pointer-controller";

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
  const cursorDotRef = useRef<HTMLDivElement | null>(null);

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
  const [textDraft, setTextDraft] = useState<BoardTextDraft | null>(null);

  const strokesRef = useRef(strokes);
  useEffect(() => {
    strokesRef.current = strokes;
  }, [strokes]);

  // Prevent Windows Ink / tablet touch gestures from hijacking stylus input on the canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const blockTouch = (ev: TouchEvent) => {
      if (ev.type === "touchstart") {
        console.log("[EduviaBoard:Input] native touchstart", {
          touches: ev.touches.length,
        });
      }
      ev.preventDefault();
    };
    let moveLogged = 0;
    const logNativePointer = (ev: PointerEvent) => {
      if (ev.type === "pointermove") {
        if (moveLogged >= 3) return;
        if (ev.pointerType === "mouse" && ev.buttons === 0) return;
        moveLogged += 1;
      }
      console.log(`[EduviaBoard:Native] ${ev.type}`, {
        pointerType: ev.pointerType,
        button: ev.button,
        buttons: ev.buttons,
        pressure: ev.pressure,
        target: (ev.target as HTMLElement | null)?.tagName,
      });
    };
    const logMouseDown = (ev: MouseEvent) => {
      console.log("[EduviaBoard:Native] mousedown", {
        button: ev.button,
        buttons: ev.buttons,
        target: (ev.target as HTMLElement | null)?.tagName,
      });
    };
    canvas.addEventListener("touchstart", blockTouch, { passive: false });
    canvas.addEventListener("touchmove", blockTouch, { passive: false });
    window.addEventListener("pointerdown", logNativePointer, true);
    window.addEventListener("pointercancel", logNativePointer, true);
    window.addEventListener("pointermove", logNativePointer, true);
    window.addEventListener("mousedown", logMouseDown, true);
    return () => {
      canvas.removeEventListener("touchstart", blockTouch);
      canvas.removeEventListener("touchmove", blockTouch);
      window.removeEventListener("pointerdown", logNativePointer, true);
      window.removeEventListener("pointercancel", logNativePointer, true);
      window.removeEventListener("pointermove", logNativePointer, true);
      window.removeEventListener("mousedown", logMouseDown, true);
    };
  }, []);

  const effectiveTool: BoardToolId = spacePressed
    ? "hand"
    : !canEdit && activeTool !== "select" && activeTool !== "hand"
      ? "hand"
      : activeTool;

  const paintRef = useRef<() => void>(() => {});
  const pointer = useCanvasPointerController({
    canvasRef,
    cursorDotRef,
    strokes,
    strokesRef,
    viewport,
    surfaceStyle,
    effectiveTool,
    inkColor,
    strokeWidth,
    canEdit,
    selectedIds,
    setSelectedIds,
    setViewport,
    onStartTextDraft: (world) => setTextDraft({ world, value: "" }),
    onStrokeCommitted,
    onStrokesReplaced,
    paint: () => paintRef.current(),
  });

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
    const marqueeRaw = pointer.marqueeRef.current;
    const marquee: Bounds2D | null = marqueeRaw
      ? {
          minX: Math.min(marqueeRaw.start.x, marqueeRaw.current.x),
          minY: Math.min(marqueeRaw.start.y, marqueeRaw.current.y),
          maxX: Math.max(marqueeRaw.start.x, marqueeRaw.current.x),
          maxY: Math.max(marqueeRaw.start.y, marqueeRaw.current.y),
        }
      : null;

    renderBoardFrame(
      ctx,
      size.width,
      size.height,
      dpr,
      viewport,
      surfaceStyle,
      strokes,
      pointer.activeStrokeRef.current,
      selectedIds,
      marquee,
      isDarkTheme,
    );
  }, [
    size.width,
    size.height,
    viewport,
    surfaceStyle,
    strokes,
    selectedIds,
    pointer.activeStrokeRef,
    pointer.marqueeRef,
  ]);

  useEffect(() => {
    paintRef.current = paint;
    paint();
  }, [paint]);

  useBoardKeyboardShortcuts({
    canEdit,
    selectedIds,
    strokesRef,
    setSpacePressed,
    setSelectedIds,
    setActiveTool,
    onUndo,
    onRedo,
    onStrokesReplaced,
  });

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

  return (
    <div
      ref={containerRef}
      className="relative flex-1 w-full h-full overflow-hidden select-none touch-none"
    >
      <canvas
        ref={canvasRef}
        onWheel={pointer.handleWheel}
        onPointerDown={pointer.handlePointerDown}
        onPointerMove={pointer.handlePointerMove}
        onPointerUp={pointer.handlePointerUp}
        onPointerCancel={pointer.handlePointerUp}
        onPointerLeave={pointer.handlePointerLeave}
        onContextMenu={(e) => e.preventDefault()}
        className="block h-full w-full touch-none select-none"
        style={{
          touchAction: "none",
          cursor:
            effectiveTool === "hand"
              ? "grab"
              : effectiveTool === "select"
                ? "default"
                : effectiveTool === "text"
                  ? "text"
                  : "none",
        }}
      />

      {/* Polished solid glowing dot cursor for BOTH mouse & digital pen (no '+' crosshair) */}
      <div
        ref={cursorDotRef}
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 z-20 rounded-full ring-1 ring-white/80 dark:ring-black/60"
        style={{
          opacity: 0,
          width:
            effectiveTool === "eraser"
              ? 12
              : Math.min(12, Math.max(6, strokeWidth + 4)),
          height:
            effectiveTool === "eraser"
              ? 12
              : Math.min(12, Math.max(6, strokeWidth + 4)),
          backgroundColor:
            effectiveTool === "eraser"
              ? "#ef4444"
              : surfaceStyle === "blackboard" && inkColor === "#0f172a"
                ? "#f8fafc"
                : inkColor,
          boxShadow:
            effectiveTool === "eraser"
              ? "0 0 8px 1px rgba(239, 68, 68, 0.9), 0 0 18px 3px rgba(239, 68, 68, 0.45)"
              : `0 0 8px 1px ${
                  surfaceStyle === "blackboard" && inkColor === "#0f172a"
                    ? "rgba(248, 250, 252, 0.95)"
                    : inkColor
                }, 0 0 18px 3px ${
                  surfaceStyle === "blackboard" && inkColor === "#0f172a"
                    ? "rgba(248, 250, 252, 0.45)"
                    : `${inkColor}66`
                }`,
        }}
      />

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

      <BoardTextDraftOverlay
        draft={textDraft}
        viewport={viewport}
        inkColor={inkColor}
        onChange={(value) =>
          setTextDraft((prev) => (prev ? { ...prev, value } : null))
        }
        onCommit={commitTextDraft}
        onCancel={() => setTextDraft(null)}
      />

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
