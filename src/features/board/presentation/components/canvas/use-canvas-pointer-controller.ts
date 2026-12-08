import { useEffect, useRef } from "react";
import type {
  BoardCanvasStroke,
  BoardEraserMode,
  BoardSurfaceStyle,
} from "@/shared/domain";
import {
  BOARD_INK_PALETTE,
  OneEuroFilter2D,
  eraseStrokesPartially,
  findTopmostStrokeAt,
  optimizeCompletedStroke,
  pointInPolygon,
  recognizeSingleStrokeSymbol,
  recognizeSmartShape,
  screenToWorld,
  selectStrokesInLasso,
  translateStroke,
  zoomAtPoint,
  type Point2D,
  type ViewportState,
} from "../../../application/engine";
import type {
  BoardPenVariant,
  BoardShapeKind,
  BoardToolId,
} from "../../../application/store/board-session.store";

interface UseCanvasPointerControllerParams {
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  cursorDotRef: React.RefObject<HTMLDivElement | null>;
  strokesRef: React.RefObject<BoardCanvasStroke[]>;
  viewport: ViewportState;
  surfaceStyle: BoardSurfaceStyle;
  effectiveTool: BoardToolId;
  penVariant: BoardPenVariant;
  inkColor: string;
  strokeWidth: number;
  eraserMode: BoardEraserMode;
  eraserWidth: number;
  activeShape: BoardShapeKind;
  activeSymbol: string;
  shapeFill: boolean;
  shapeShowLabels: boolean;
  canEdit: boolean;
  selectedIds: Set<string>;
  selectedLassoRef: React.RefObject<Point2D[] | null>;
  setSelectedIds: (ids: Set<string>) => void;
  setSelectedLasso: (polygon: Point2D[] | null) => void;
  setViewport: (partial: Partial<ViewportState>) => void;
  onStartTextDraft: (world: Point2D) => void;
  onStrokeCommitted: (stroke: BoardCanvasStroke) => void;
  onStrokesReplaced: (strokes: BoardCanvasStroke[]) => void;
  onStylusBlockedDetected?: () => void;
  onStylusWriteSucceeded?: () => void;
  paint: () => void;
}

type PressurePoint = { x: number; y: number; pressure?: number };

export function useCanvasPointerController({
  canvasRef,
  cursorDotRef,
  strokesRef,
  viewport,
  surfaceStyle,
  effectiveTool,
  penVariant,
  inkColor,
  strokeWidth,
  eraserMode,
  eraserWidth,
  activeShape,
  activeSymbol,
  shapeFill,
  shapeShowLabels,
  canEdit,
  selectedIds,
  selectedLassoRef,
  setSelectedIds,
  setSelectedLasso,
  setViewport,
  onStartTextDraft,
  onStrokeCommitted,
  onStrokesReplaced,
  onStylusBlockedDetected,
  onStylusWriteSucceeded,
  paint,
}: UseCanvasPointerControllerParams) {
  const activePointerIdRef = useRef<number | null>(null);
  const activeStrokeRef = useRef<BoardCanvasStroke | null>(null);
  const isErasingRef = useRef(false);
  const lastEraseWorldRef = useRef<Point2D | null>(null);
  const lassoRef = useRef<Point2D[] | null>(null);
  const panStartRef = useRef<{
    screen: Point2D;
    panX: number;
    panY: number;
  } | null>(null);
  const dragSelectionRef = useRef<{ lastWorld: Point2D; moved: boolean } | null>(
    null,
  );

  // Silent Windows Ink stylus detector state
  const penHoverCountRef = useRef(0);
  const penFirstHoverAtRef = useRef<number | null>(null);
  const penPressedOnceRef = useRef(false);
  const penTipTriggeredRef = useRef(false);

  // Always-ON Smart Ink: Layer 1 (1€ Filter) + Layer 2 (Draw & Hold Shape Snap)
  const liveFilterRef = useRef<OneEuroFilter2D | null>(null);
  const holdSnapTimerRef = useRef<number | null>(null);
  const holdAnchorScreenRef = useRef<Point2D | null>(null);
  const hasSnappedShapeRef = useRef(false);

  const clearHoldSnapTimer = () => {
    if (holdSnapTimerRef.current !== null) {
      window.clearTimeout(holdSnapTimerRef.current);
      holdSnapTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      if (holdSnapTimerRef.current !== null) {
        window.clearTimeout(holdSnapTimerRef.current);
      }
    };
  }, []);

  const scheduleHoldSnapCheck = () => {
    clearHoldSnapTimer();
    holdSnapTimerRef.current = window.setTimeout(() => {
      const active = activeStrokeRef.current;
      if (!active || active.kind !== "freehand" || hasSnappedShapeRef.current) {
        return;
      }
      const recognized = recognizeSmartShape(active.points);
      if (!recognized) {
        // Structural single-stroke symbol recognition ('{', '}', 'Σ', 'α', 'β', '∞', '√', '∫', 'Ω')
        const symMatch = recognizeSingleStrokeSymbol(
          active.points,
          strokesRef.current,
        );
        if (!symMatch) return;
        hasSnappedShapeRef.current = true;
        activeStrokeRef.current = {
          ...active,
          kind: "symbol",
          symbol: symMatch.symbol,
          penStyle: undefined,
          points: [
            { x: symMatch.bounds.minX, y: symMatch.bounds.minY },
            { x: symMatch.bounds.maxX, y: symMatch.bounds.maxY },
          ],
        };
        paint();
        return;
      }

      hasSnappedShapeRef.current = true;
      const diagramMeta =
        recognized.kind === "polygon" &&
        recognized.rightAngleVertexIndex !== undefined
          ? {
              diagramType: "rightTriangle" as const,
              contextId: active.id,
              showLabels: shapeShowLabels,
              rightAngleVertexIndex: recognized.rightAngleVertexIndex,
              angleSymbols: ["θ", "φ"] as [string, string],
              variables: {},
            }
          : recognized.kind === "polygon" && recognized.points.length === 3
            ? {
                diagramType: "triangle" as const,
                contextId: active.id,
                showLabels: shapeShowLabels,
                variables: {},
              }
            : recognized.kind === "ellipse" && recognized.isCircle
              ? {
                  diagramType: "circle" as const,
                  contextId: active.id,
                  showLabels: shapeShowLabels,
                  variables: {},
                }
              : recognized.kind === "rect"
                ? {
                    diagramType: "rectangle" as const,
                    contextId: active.id,
                    showLabels: shapeShowLabels,
                    variables: {},
                  }
                : undefined;

      activeStrokeRef.current = {
        ...active,
        kind: recognized.kind,
        points: recognized.points,
        penStyle: undefined,
        diagramMeta,
      };
      paint();
    }, 520);
  };

  const isNotebook = surfaceStyle === "notebook";
  const isCustomCursorTool =
    effectiveTool === "pen" ||
    effectiveTool === "eraser" ||
    effectiveTool === "shape" ||
    effectiveTool === "symbol";

  const getLocalScreenPoint = (clientX: number, clientY: number): Point2D => {
    const rect = canvasRef.current?.getBoundingClientRect();
    return {
      x: clientX - (rect?.left ?? 0),
      y: clientY - (rect?.top ?? 0),
    };
  };

  // Ref-driven glowing dot / duster cursor (120fps, zero React re-renders during writing)
  const updateCursorOverlay = (screenPt: Point2D | null) => {
    const el = cursorDotRef.current;
    if (!el) return;
    if (!screenPt || !isCustomCursorTool) {
      el.style.opacity = "0";
      return;
    }
    el.style.opacity = "1";
    el.style.transform = `translate3d(${screenPt.x}px, ${screenPt.y}px, 0) translate(-50%, -50%)`;
  };

  const applyEraseAt = (worldPt: Point2D) => {
    const segStart = lastEraseWorldRef.current ?? worldPt;
    lastEraseWorldRef.current = worldPt;
    const worldRadius = Math.max(6, eraserWidth / (2 * viewport.zoom));

    if (eraserMode === "partial") {
      const { changed, nextStrokes } = eraseStrokesPartially(
        segStart,
        worldPt,
        worldRadius,
        strokesRef.current,
      );
      if (changed) {
        strokesRef.current = nextStrokes;
        onStrokesReplaced(nextStrokes);
      }
      return;
    }

    // Stroke Eraser: sample along the sweep segment so fast swipes never miss a stroke
    const dist = Math.hypot(worldPt.x - segStart.x, worldPt.y - segStart.y);
    const steps = Math.max(1, Math.ceil(dist / Math.max(6, worldRadius * 0.6)));
    let current = strokesRef.current;
    let removedAny = false;
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const probe = {
        x: segStart.x + (worldPt.x - segStart.x) * t,
        y: segStart.y + (worldPt.y - segStart.y) * t,
      };
      const hit = findTopmostStrokeAt(probe, current, worldRadius);
      if (hit) {
        current = current.filter((st) => st.id !== hit.id);
        removedAny = true;
      }
    }
    if (removedAny) {
      strokesRef.current = current;
      onStrokesReplaced(current);
    }
  };

  const startNewStroke = (worldPt: Point2D, pressure?: number) => {
    const colorIndex = Math.max(
      0,
      BOARD_INK_PALETTE.indexOf(inkColor as (typeof BOARD_INK_PALETTE)[number]),
    );
    const isShape = effectiveTool === "shape";
    const isSymbol = effectiveTool === "symbol";
    const kind = isShape ? activeShape : isSymbol ? "symbol" : "freehand";
    hasSnappedShapeRef.current = false;
    clearHoldSnapTimer();
    holdAnchorScreenRef.current = null;

    if (!isShape && !isSymbol) {
      // Light, faithfulness-preserving 1€ Filter (removes tremor without flattening tight letters)
      const filter =
        penVariant === "fountain"
          ? new OneEuroFilter2D(4.8, 0.075, 1.0)
          : penVariant === "pencil"
            ? new OneEuroFilter2D(6.2, 0.09, 1.0)
            : new OneEuroFilter2D(5.5, 0.08, 1.0);
      liveFilterRef.current = filter;
      const filtered = filter.filter(
        pressure !== undefined
          ? { x: worldPt.x, y: worldPt.y, pressure }
          : { x: worldPt.x, y: worldPt.y },
        performance.now(),
      );
      activeStrokeRef.current = {
        id: crypto.randomUUID(),
        points: [filtered],
        colorIndex,
        color: inkColor,
        strokeWidth,
        isHighlighter: false,
        kind,
        penStyle: penVariant,
      };
    } else if (isSymbol) {
      liveFilterRef.current = null;
      activeStrokeRef.current = {
        id: crypto.randomUUID(),
        points: [
          { x: worldPt.x, y: worldPt.y },
          { x: worldPt.x + 28, y: worldPt.y + 28 },
        ],
        colorIndex,
        color: inkColor,
        strokeWidth,
        isHighlighter: false,
        kind: "symbol",
        symbol: activeSymbol,
      };
    } else {
      liveFilterRef.current = null;
      const newId = crypto.randomUUID();
      const shapeDiagramMeta =
        kind === "rightTriangle"
          ? {
              diagramType: "rightTriangle" as const,
              contextId: newId,
              showLabels: shapeShowLabels,
              rightAngleVertexIndex: 1,
              angleSymbols: ["θ", "φ"] as [string, string],
              variables: {},
            }
          : kind === "triangleHeight"
            ? {
                diagramType: "triangleHeight" as const,
                contextId: newId,
                showLabels: shapeShowLabels,
                variables: {},
              }
            : kind === "triangle"
              ? {
                  diagramType: "triangle" as const,
                  contextId: newId,
                  showLabels: shapeShowLabels,
                  variables: {},
                }
              : kind === "rect"
                ? {
                    diagramType: "rectangle" as const,
                    contextId: newId,
                    showLabels: shapeShowLabels,
                    variables: {},
                  }
                : kind === "ellipse"
                  ? {
                      diagramType: "circle" as const,
                      contextId: newId,
                      showLabels: shapeShowLabels,
                      variables: {},
                    }
                  : undefined;

      activeStrokeRef.current = {
        id: newId,
        points: [{ x: worldPt.x, y: worldPt.y }],
        colorIndex,
        color: inkColor,
        strokeWidth,
        isHighlighter: false,
        kind,
        fill: shapeFill,
        diagramMeta: shapeDiagramMeta,
      };
    }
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
    if (isPen) {
      penPressedOnceRef.current = true;
      onStylusWriteSucceeded?.();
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

    if (!isPen) {
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture errors
      }
    }

    const screenPt = getLocalScreenPoint(e.clientX, e.clientY);
    const worldPt = screenToWorld(screenPt, viewport);
    updateCursorOverlay(screenPt);

    if (effectiveTool === "hand" || e.button === 1) {
      panStartRef.current = {
        screen: screenPt,
        panX: viewport.panX,
        panY: viewport.panY,
      };
      return;
    }

    if (effectiveTool === "select") {
      const existingLasso = selectedLassoRef.current;
      if (
        existingLasso &&
        existingLasso.length >= 3 &&
        selectedIds.size > 0 &&
        pointInPolygon(worldPt, existingLasso)
      ) {
        if (canEdit) {
          dragSelectionRef.current = { lastWorld: worldPt, moved: false };
        }
        return;
      }

      // Clicking outside clears the current area selection and begins a new freehand lasso
      setSelectedIds(new Set());
      setSelectedLasso(null);
      lassoRef.current = [worldPt];
      paint();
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
      lastEraseWorldRef.current = worldPt;
      applyEraseAt(worldPt);
      return;
    }

    startNewStroke(worldPt, isPen ? e.pressure || 0.5 : undefined);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const screenPt = getLocalScreenPoint(e.clientX, e.clientY);
    updateCursorOverlay(screenPt);

    const isPen = e.pointerType === "pen";
    const worldPt = screenToWorld(screenPt, viewport);

    // Silent stylus hover-without-down detector (Windows Ink Chrome quirk)
    if (
      isPen &&
      e.pressure === 0 &&
      e.buttons === 0 &&
      !penPressedOnceRef.current &&
      !penTipTriggeredRef.current
    ) {
      const now = Date.now();
      if (penFirstHoverAtRef.current === null) {
        penFirstHoverAtRef.current = now;
      }
      penHoverCountRef.current += 1;
      if (
        penHoverCountRef.current >= 20 &&
        now - penFirstHoverAtRef.current >= 2500
      ) {
        penTipTriggeredRef.current = true;
        onStylusBlockedDetected?.();
      }
    }

    // Windows Ink resilience: if pen has real pressure/buttons without pointerdown
    const penIsPressed = isPen && (e.pressure > 0 || (e.buttons & 1) !== 0);
    if (
      penIsPressed &&
      canEdit &&
      !activeStrokeRef.current &&
      !isErasingRef.current &&
      !panStartRef.current &&
      !dragSelectionRef.current &&
      !lassoRef.current
    ) {
      penPressedOnceRef.current = true;
      onStylusWriteSucceeded?.();
      const isHardwareEraser = (e.buttons & 32) !== 0;
      if (effectiveTool === "eraser" || isHardwareEraser) {
        isErasingRef.current = true;
        applyEraseAt(worldPt);
      } else if (
        effectiveTool === "pen" ||
        effectiveTool === "shape" ||
        effectiveTool === "symbol"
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
        const nextStrokes = strokesRef.current.map((s) =>
          selectedIds.has(s.id) ? translateStroke(s, dx, dy) : s,
        );
        strokesRef.current = nextStrokes;
        onStrokesReplaced(nextStrokes);
        if (selectedLassoRef.current) {
          const movedLasso = selectedLassoRef.current.map((pt) => ({
            x: pt.x + dx,
            y: pt.y + dy,
          }));
          selectedLassoRef.current = movedLasso;
          setSelectedLasso(movedLasso);
        }
      }
      return;
    }

    if (lassoRef.current) {
      const prev = lassoRef.current[lassoRef.current.length - 1];
      if (!prev || Math.hypot(worldPt.x - prev.x, worldPt.y - prev.y) >= 3 / viewport.zoom) {
        lassoRef.current.push(worldPt);
        paint();
      }
      return;
    }

    if (isErasingRef.current && canEdit) {
      applyEraseAt(worldPt);
      return;
    }

    const active = activeStrokeRef.current;
    if (!active) return;

    // Once Draw-and-Hold has snapped to a corrected shape, freeze it completely so lifting the pen never distorts it
    if (hasSnappedShapeRef.current) {
      return;
    }

    if (active.kind === "freehand") {
      const filter = liveFilterRef.current;
      const now = performance.now();
      const coalesced = e.nativeEvent.getCoalescedEvents?.() ?? [];
      let addedFromCoalesced = false;
      for (let i = 0; i < coalesced.length; i++) {
        const ce = coalesced[i];
        if (ce.clientX === 0 && ce.clientY === 0) continue;
        const pt = screenToWorld(
          getLocalScreenPoint(ce.clientX, ce.clientY),
          viewport,
        );
        const rawSample: PressurePoint = isPen
          ? { x: pt.x, y: pt.y, pressure: ce.pressure || e.pressure || 0.5 }
          : { x: pt.x, y: pt.y };
        const ts = ce.timeStamp > 0 ? ce.timeStamp : now + i * 0.5;
        const filtered = filter ? filter.filter(rawSample, ts) : rawSample;
        active.points.push(filtered);
        addedFromCoalesced = true;
      }
      if (!addedFromCoalesced) {
        const rawSample: PressurePoint = isPen
          ? { x: worldPt.x, y: worldPt.y, pressure: e.pressure || 0.5 }
          : { x: worldPt.x, y: worldPt.y };
        const filtered = filter ? filter.filter(rawSample, now) : rawSample;
        active.points.push(filtered);
      }

      // Draw-and-Hold Smart Shape detection: reset 380ms stillness timer whenever nib moves > 5px
      const anchor = holdAnchorScreenRef.current;
      if (
        !anchor ||
        Math.hypot(screenPt.x - anchor.x, screenPt.y - anchor.y) > 5
      ) {
        holdAnchorScreenRef.current = screenPt;
        scheduleHoldSnapCheck();
      }
    } else {
      active.points = [active.points[0], { x: worldPt.x, y: worldPt.y }];
    }
    paint();
  };

  const finishInteraction = (e?: React.PointerEvent<HTMLCanvasElement>) => {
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
    lastEraseWorldRef.current = null;
    panStartRef.current = null;
    dragSelectionRef.current = null;

    if (lassoRef.current) {
      const polygon = lassoRef.current;
      lassoRef.current = null;
      if (polygon.length >= 3) {
        const matched = selectStrokesInLasso(polygon, strokesRef.current);
        if (matched.length > 0) {
          // Keep the exact drawn area selected when it contains content
          setSelectedIds(new Set(matched));
          selectedLassoRef.current = polygon;
          setSelectedLasso(polygon);
        } else {
          // Empty area with no content is ignored
          setSelectedIds(new Set());
          selectedLassoRef.current = null;
          setSelectedLasso(null);
        }
      } else {
        setSelectedIds(new Set());
        selectedLassoRef.current = null;
        setSelectedLasso(null);
      }
      paint();
      return;
    }

    clearHoldSnapTimer();
    holdAnchorScreenRef.current = null;
    hasSnappedShapeRef.current = false;
    liveFilterRef.current = null;

    const active = activeStrokeRef.current;
    if (active) {
      activeStrokeRef.current = null;
      const finalized =
        (active.kind ?? "freehand") === "freehand"
          ? optimizeCompletedStroke(active)
          : active;
      onStrokeCommitted(finalized);
      paint();
    }
  };

  const handlePointerLeave = () => {
    updateCursorOverlay(null);
  };

  return {
    activeStrokeRef,
    lassoRef,
    handleWheel,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp: finishInteraction,
    handlePointerLeave,
  };
}
