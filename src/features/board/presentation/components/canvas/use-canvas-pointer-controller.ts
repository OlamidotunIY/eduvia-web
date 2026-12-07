import { useRef } from "react";
import type { BoardCanvasStroke } from "@/shared/domain";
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
  strokes: BoardCanvasStroke[];
  strokesRef: React.RefObject<BoardCanvasStroke[]>;
  viewport: ViewportState;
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

export function useCanvasPointerController({
  canvasRef,
  strokes,
  strokesRef,
  viewport,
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
  const activeStrokeRef = useRef<BoardCanvasStroke | null>(null);
  const marqueeRef = useRef<{ start: Point2D; current: Point2D } | null>(null);
  const panStartRef = useRef<{
    screen: Point2D;
    panX: number;
    panY: number;
  } | null>(null);
  const dragSelectionRef = useRef<{ lastWorld: Point2D; moved: boolean } | null>(
    null,
  );

  const getLocalScreenPoint = (
    e: React.PointerEvent | React.WheelEvent,
  ): Point2D => {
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
      onStartTextDraft(worldPt);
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
        panX:
          panStartRef.current.panX +
          (screenPt.x - panStartRef.current.screen.x),
        panY:
          panStartRef.current.panY +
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

    if (effectiveTool === "eraser" && e.buttons === 1 && canEdit) {
      const hit = findTopmostStrokeAt(
        worldPt,
        strokesRef.current,
        14 / viewport.zoom,
      );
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

  return {
    activeStrokeRef,
    marqueeRef,
    handleWheel,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
  };
}
