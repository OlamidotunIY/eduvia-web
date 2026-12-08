import { useRef } from "react";
import type { BoardCanvasStroke, BoardSurfaceStyle } from "@/shared/domain";
import {
  BOARD_INK_PALETTE,
  findTopmostStrokeAt,
  screenToWorld,
  selectStrokesInRect,
  translateStroke,
  zoomAtPoint,
  type Bounds2D,
  type Point2D,
  type ViewportState,
} from "../../../application/engine";
import type { BoardToolId } from "../../../application/store/board-session.store";

interface UseCanvasPointerControllerParams {
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  cursorDotRef: React.RefObject<HTMLDivElement | null>;
  strokes: BoardCanvasStroke[];
  strokesRef: React.RefObject<BoardCanvasStroke[]>;
  viewport: ViewportState;
  surfaceStyle: BoardSurfaceStyle;
  effectiveTool: BoardToolId;
  inkColor: string;
  strokeWidth: number;
  canEdit: boolean;
  selectedIds: Set<string>;
  setSelectedIds: (ids: Set<string>) => void;
  setViewport: (partial: Partial<ViewportState>) => void;
  onStartTextDraft: (world: Point2D) => void;
  onStrokeCommitted: (stroke: BoardCanvasStroke) => void;
  onStrokesReplaced: (strokes: BoardCanvasStroke[]) => void;
  paint: () => void;
}

type PressurePoint = { x: number; y: number; pressure?: number };

export function useCanvasPointerController({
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
  onStartTextDraft,
  onStrokeCommitted,
  onStrokesReplaced,
  paint,
}: UseCanvasPointerControllerParams) {
  const activePointerIdRef = useRef<number | null>(null);
  const activeStrokeRef = useRef<BoardCanvasStroke | null>(null);
  const penMoveLogCountRef = useRef(0);
  const isErasingRef = useRef(false);
  const marqueeRef = useRef<{ start: Point2D; current: Point2D } | null>(null);
  const panStartRef = useRef<{
    screen: Point2D;
    panX: number;
    panY: number;
  } | null>(null);
  const dragSelectionRef = useRef<{ lastWorld: Point2D; moved: boolean } | null>(
    null,
  );

  const isNotebook = surfaceStyle === "notebook";
  const isDrawingCursorTool =
    effectiveTool !== "hand" &&
    effectiveTool !== "select" &&
    effectiveTool !== "text";

  const getLocalScreenPoint = (clientX: number, clientY: number): Point2D => {
    const rect = canvasRef.current?.getBoundingClientRect();
    return {
      x: clientX - (rect?.left ?? 0),
      y: clientY - (rect?.top ?? 0),
    };
  };

  // Ref-driven solid glowing dot cursor (120fps, zero React re-renders during writing)
  const updateCursorDot = (screenPt: Point2D | null) => {
    const dot = cursorDotRef.current;
    if (!dot) return;
    if (!screenPt || !isDrawingCursorTool) {
      dot.style.opacity = "0";
      return;
    }
    dot.style.opacity = "1";
    dot.style.transform = `translate3d(${screenPt.x}px, ${screenPt.y}px, 0) translate(-50%, -50%)`;
  };

  const startNewStroke = (worldPt: Point2D, pressure?: number) => {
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

    const firstPt: PressurePoint =
      pressure !== undefined
        ? { x: worldPt.x, y: worldPt.y, pressure }
        : { x: worldPt.x, y: worldPt.y };

    activeStrokeRef.current = {
      id: crypto.randomUUID(),
      points: [firstPt],
      colorIndex,
      color: inkColor,
      strokeWidth,
      isHighlighter: effectiveTool === "highlighter",
      kind,
    };
    paint();
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const screenPt = getLocalScreenPoint(e.clientX, e.clientY);
    if (isNotebook) {
      setViewport({
        panX: 0,
        panY: Math.min(0, viewport.panY - e.deltaY),
        zoom: 1,
      });
      return;
    }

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
    const isPen = e.pointerType === "pen";
    if (e.pointerType !== "mouse") {
      penMoveLogCountRef.current = 0;
      console.log("[EduviaBoard:Input] pointerdown", {
        pointerId: e.pointerId,
        pointerType: e.pointerType,
        isPrimary: e.isPrimary,
        button: e.button,
        buttons: e.buttons,
        pressure: e.pressure,
        x: Math.round(e.clientX),
        y: Math.round(e.clientY),
        canEdit,
        effectiveTool,
      });
    }
    if (!isPen && !e.isPrimary) return;
    if (
      !isPen &&
      activePointerIdRef.current !== null &&
      activePointerIdRef.current !== e.pointerId
    ) {
      return;
    }

    e.preventDefault();
    activePointerIdRef.current = e.pointerId;

    // Only capture pointer for mouse/touch; some Windows Ink pen drivers cancel strokes on setPointerCapture
    if (!isPen) {
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture errors
      }
    }

    const screenPt = getLocalScreenPoint(e.clientX, e.clientY);
    const worldPt = screenToWorld(screenPt, viewport);
    updateCursorDot(screenPt);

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
      onStartTextDraft(worldPt);
      activePointerIdRef.current = null;
      return;
    }

    const isHardwareEraser =
      isPen && (e.button === 5 || (e.buttons & 32) !== 0);
    if (effectiveTool === "eraser" || isHardwareEraser) {
      isErasingRef.current = true;
      const hit = findTopmostStrokeAt(worldPt, strokes, 16 / viewport.zoom);
      if (hit) {
        onStrokesReplaced(strokes.filter((s) => s.id !== hit.id));
      }
      return;
    }

    startNewStroke(worldPt, isPen ? e.pressure || 0.5 : undefined);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const screenPt = getLocalScreenPoint(e.clientX, e.clientY);
    updateCursorDot(screenPt);

    const isPen = e.pointerType === "pen";
    if (isPen && penMoveLogCountRef.current < 5 && (e.pressure > 0 || e.buttons > 0 || activeStrokeRef.current)) {
      penMoveLogCountRef.current += 1;
      console.log("[EduviaBoard:Pen] pointermove", {
        pointerId: e.pointerId,
        buttons: e.buttons,
        pressure: e.pressure,
        hasActiveStroke: Boolean(activeStrokeRef.current),
        coalescedCount: e.nativeEvent.getCoalescedEvents?.()?.length ?? 0,
        x: Math.round(e.clientX),
        y: Math.round(e.clientY),
      });
    }
    const worldPt = screenToWorld(screenPt, viewport);

    // Windows Ink resilience: if a pen is physically touching the tablet (pressure > 0 or primary button)
    // and pointerdown was swallowed/cancelled by the driver, start the stroke seamlessly right here.
    const penIsPressed = isPen && (e.pressure > 0 || (e.buttons & 1) !== 0);
    if (
      penIsPressed &&
      canEdit &&
      !activeStrokeRef.current &&
      !isErasingRef.current &&
      !panStartRef.current &&
      !dragSelectionRef.current &&
      !marqueeRef.current
    ) {
      const isHardwareEraser = (e.buttons & 32) !== 0;
      if (effectiveTool === "eraser" || isHardwareEraser) {
        isErasingRef.current = true;
      } else if (
        effectiveTool !== "hand" &&
        effectiveTool !== "select" &&
        effectiveTool !== "text"
      ) {
        activePointerIdRef.current = e.pointerId;
        startNewStroke(worldPt, e.pressure || 0.5);
        return;
      }
    }

    if (
      !isPen &&
      activePointerIdRef.current !== null &&
      activePointerIdRef.current !== e.pointerId
    ) {
      return;
    }

    if (panStartRef.current) {
      setViewport({
        panX: isNotebook
          ? 0
          : panStartRef.current.panX +
            (screenPt.x - panStartRef.current.screen.x),
        panY: isNotebook
          ? Math.min(
              0,
              panStartRef.current.panY +
                (screenPt.y - panStartRef.current.screen.y),
            )
          : panStartRef.current.panY +
            (screenPt.y - panStartRef.current.screen.y),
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

    if (isErasingRef.current && canEdit) {
      const hit = findTopmostStrokeAt(
        worldPt,
        strokesRef.current,
        16 / viewport.zoom,
      );
      if (hit) {
        onStrokesReplaced(strokesRef.current.filter((s) => s.id !== hit.id));
      }
      return;
    }

    const active = activeStrokeRef.current;
    if (!active) return;

    if (active.kind === "freehand") {
      const coalesced = e.nativeEvent.getCoalescedEvents?.() ?? [];
      let addedFromCoalesced = false;
      for (const ce of coalesced) {
        if (ce.clientX === 0 && ce.clientY === 0) continue;
        const pt = screenToWorld(
          getLocalScreenPoint(ce.clientX, ce.clientY),
          viewport,
        );
        const pPt: PressurePoint = isPen
          ? { x: pt.x, y: pt.y, pressure: ce.pressure || e.pressure || 0.5 }
          : { x: pt.x, y: pt.y };
        active.points.push(pPt);
        addedFromCoalesced = true;
      }
      if (!addedFromCoalesced) {
        const pPt: PressurePoint = isPen
          ? { x: worldPt.x, y: worldPt.y, pressure: e.pressure || 0.5 }
          : { x: worldPt.x, y: worldPt.y };
        active.points.push(pPt);
      }
    } else {
      active.points = [active.points[0], { x: worldPt.x, y: worldPt.y }];
    }
    paint();
  };

  const finishInteraction = (e?: React.PointerEvent<HTMLCanvasElement>) => {
    if (e && e.pointerType === "pen") {
      console.log(`[EduviaBoard:Pen] ${e.type}`, {
        pointerId: e.pointerId,
        buttons: e.buttons,
        pressure: e.pressure,
        strokePoints: activeStrokeRef.current?.points.length ?? 0,
      });
    }
    if (e) {
      try {
        if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore capture release errors
      }
    }

    activePointerIdRef.current = null;
    isErasingRef.current = false;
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

  const handlePointerLeave = () => {
    updateCursorDot(null);
  };

  return {
    activeStrokeRef,
    marqueeRef,
    handleWheel,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp: finishInteraction,
    handlePointerLeave,
  };
}
