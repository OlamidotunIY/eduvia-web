import { Eye, EyeOff, Info, Tag, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type {
  BoardCanvasStroke,
  BoardSurfaceStyle,
  GraphObject,
  MathExpressionObject,
  WhiteboardObject,
} from "@/shared/domain";
import {
  BOARD_INK_PALETTE,
  beautifyHandwritingStrokes,
  computeAllBounds,
  computeFitViewport,
  computeStrokeBounds,
  evaluateInkGesture,
  recognizeHandwrittenSymbol,
  renderBoardFrame,
  renderStroke,
  screenToWorld,
  translateStroke,
  worldToScreen,
  zoomAtPoint,
  type PendingStrikeState,
  type Point2D,
} from "../../../application/engine";
import {
  boardMathApi,
  type BoardMathOperation,
  type RecognizeMathResponse,
} from "../../../infrastructure/rest/board-math.api";
import {
  boardSessionStore,
  type BoardToolId,
} from "../../../application/store/board-session.store";
import { BoardFloatingToolbar } from "../board-floating-toolbar";
import { BoardViewportControls } from "../board-viewport-controls";
import {
  SelectionActionBar,
  type ScreenSelectionBounds,
} from "../toolbar/selection-action-bar";
import {
  BoardTextDraftOverlay,
  type BoardTextDraft,
} from "./board-text-draft-overlay";
import { useBoardKeyboardShortcuts } from "./use-board-keyboard-shortcuts";
import { useCanvasPointerController } from "./use-canvas-pointer-controller";

const STYLUS_TIP_STORAGE_KEY = "eduvia.board.stylusTipDismissed.v1";

/**
 * Render only the selected strokes in crisp dark ink on a white padded canvas
 * so Vision classification (Math / Chemistry / Physics / English) is razor-accurate
 * regardless of blackboard/whiteboard theme or ink color.
 */
function rasterizeStrokesToPng(selectedStrokes: BoardCanvasStroke[]): string | null {
  const bounds = computeAllBounds(selectedStrokes);
  if (!bounds) return null;

  const pad = 20;
  const srcW = Math.max(24, bounds.maxX - bounds.minX + pad * 2);
  const srcH = Math.max(24, bounds.maxY - bounds.minY + pad * 2);
  const maxDim = 512;
  const scale = Math.min(2, maxDim / Math.max(srcW, srcH));

  const offscreen = document.createElement("canvas");
  offscreen.width = Math.max(48, Math.round(srcW * scale));
  offscreen.height = Math.max(48, Math.round(srcH * scale));
  const ctx = offscreen.getContext("2d");
  if (!ctx) return null;

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, offscreen.width, offscreen.height);

  ctx.save();
  ctx.scale(scale, scale);
  ctx.translate(-bounds.minX + pad, -bounds.minY + pad);
  for (const s of selectedStrokes) {
    renderStroke(
      ctx,
      { ...s, color: "#0f172a", strokeWidth: Math.max(2.5, s.strokeWidth) },
      false,
      false,
      "whiteboard",
    );
  }
  ctx.restore();
  return offscreen.toDataURL("image/png");
}

interface BoardClipboard {
  strokes: BoardCanvasStroke[];
  lasso: Point2D[] | null;
}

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
  onUpsertBoardObject?: (object: WhiteboardObject) => void;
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
  onUpsertBoardObject,
  children,
}: BoardCanvasStageProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const cursorDotRef = useRef<HTMLDivElement | null>(null);

  const activeTool = boardSessionStore((s) => s.activeTool);
  const penVariant = boardSessionStore((s) => s.penVariant);
  const inkColor = boardSessionStore((s) => s.inkColor);
  const recentColors = boardSessionStore((s) => s.recentColors);
  const strokeWidth = boardSessionStore((s) => s.strokeWidth);
  const eraserMode = boardSessionStore((s) => s.eraserMode);
  const eraserWidth = boardSessionStore((s) => s.eraserWidth);
  const activeShape = boardSessionStore((s) => s.activeShape);
  const activeSymbol = boardSessionStore((s) => s.activeSymbol);
  const shapeFill = boardSessionStore((s) => s.shapeFill);
  const shapeShowLabels = boardSessionStore((s) => s.shapeShowLabels);
  const viewport = boardSessionStore((s) => s.viewport);

  const setActiveTool = boardSessionStore((s) => s.setActiveTool);
  const setPenVariant = boardSessionStore((s) => s.setPenVariant);
  const setInkColor = boardSessionStore((s) => s.setInkColor);
  const setStrokeWidth = boardSessionStore((s) => s.setStrokeWidth);
  const setEraserMode = boardSessionStore((s) => s.setEraserMode);
  const setEraserWidth = boardSessionStore((s) => s.setEraserWidth);
  const setActiveShape = boardSessionStore((s) => s.setActiveShape);
  const setActiveSymbol = boardSessionStore((s) => s.setActiveSymbol);
  const setShapeFill = boardSessionStore((s) => s.setShapeFill);
  const setShapeShowLabels = boardSessionStore((s) => s.setShapeShowLabels);
  const setViewport = boardSessionStore((s) => s.setViewport);
  const resetViewport = boardSessionStore((s) => s.resetViewport);

  const [size, setSize] = useState({ width: 1200, height: 720 });
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [selectedLasso, setSelectedLasso] = useState<Point2D[] | null>(null);
  const selectedLassoRef = useRef<Point2D[] | null>(null);
  const clipboardRef = useRef<BoardClipboard | null>(null);
  const [spacePressed, setSpacePressed] = useState(false);
  const [textDraft, setTextDraft] = useState<BoardTextDraft | null>(null);
  const [showStylusTip, setShowStylusTip] = useState(false);
  const [hoveredObjectId, setHoveredObjectId] = useState<string | null>(null);

  const effectiveTool: BoardToolId = spacePressed
    ? "hand"
    : !canEdit &&
        activeTool !== "select" &&
        activeTool !== "pointer" &&
        activeTool !== "hand"
      ? "hand"
      : activeTool;
  const [recognitionState, setRecognitionState] = useState<{
    selectionKey: string;
    result: RecognizeMathResponse | null;
    done: boolean;
  } | null>(null);

  const strokesRef = useRef(strokes);
  useEffect(() => {
    strokesRef.current = strokes;
  }, [strokes]);

  useEffect(() => {
    selectedLassoRef.current = selectedLasso;
  }, [selectedLasso]);

  // Always-ON Layer 3 Smart Ink: silently align recent handwriting burst + evaluate strike/underline gestures
  const recentBurstIdsRef = useRef<Set<string>>(new Set());
  const autoBeautifyTimerRef = useRef<number | null>(null);
  const pendingStrikeRef = useRef<PendingStrikeState | null>(null);

  useEffect(() => {
    return () => {
      if (autoBeautifyTimerRef.current !== null) {
        window.clearTimeout(autoBeautifyTimerRef.current);
      }
    };
  }, []);

  const handleSmartStrokeCommitted = useCallback(
    (stroke: BoardCanvasStroke) => {
      if ((stroke.kind ?? "freehand") === "freehand") {
        const now = Date.now();
        const gesture = evaluateInkGesture(
          stroke,
          strokesRef.current,
          pendingStrikeRef.current,
          now,
        );

        if (gesture.type === "delete") {
          pendingStrikeRef.current = null;
          recentBurstIdsRef.current.clear();
          const next = strokesRef.current.filter(
            (s) => !gesture.removeIds.has(s.id),
          );
          onStrokesReplaced(next);
          return;
        }

        if (gesture.type === "underline") {
          pendingStrikeRef.current = null;
          onStrokeCommitted(gesture.stroke);
          return;
        }

        if (gesture.type === "adjusted_stroke") {
          pendingStrikeRef.current = null;
          onStrokeCommitted(gesture.stroke);
          return;
        }

        if (gesture.type === "pending_strike") {
          pendingStrikeRef.current = gesture.pending;
          onStrokeCommitted(stroke);
          return;
        }

        if (
          pendingStrikeRef.current &&
          now - pendingStrikeRef.current.timestampMs > 1800
        ) {
          pendingStrikeRef.current = null;
        }
      }

      onStrokeCommitted(stroke);
      if ((stroke.kind ?? "freehand") !== "freehand") return;

      recentBurstIdsRef.current.add(stroke.id);
      if (autoBeautifyTimerRef.current !== null) {
        window.clearTimeout(autoBeautifyTimerRef.current);
      }
      autoBeautifyTimerRef.current = window.setTimeout(() => {
        const burst = new Set(recentBurstIdsRef.current);
        recentBurstIdsRef.current.clear();
        if (burst.size < 2) return;
        const aligned = beautifyHandwritingStrokes(
          strokesRef.current,
          burst,
          surfaceStyle,
          0.55,
        );
        if (aligned !== strokesRef.current) {
          onStrokesReplaced(aligned);
        }
      }, 1250);
    },
    [onStrokeCommitted, onStrokesReplaced, surfaceStyle],
  );

  const clearSelection = useCallback(() => {
    setSelectedIds(new Set());
    selectedLassoRef.current = null;
    setSelectedLasso(null);
  }, []);

  const handleSelectTool = useCallback(
    (tool: BoardToolId) => {
      if (tool !== "select" && tool !== "pointer") {
        clearSelection();
      }
      setActiveTool(tool);
    },
    [clearSelection, setActiveTool],
  );

  // Prevent browser touch scrolling from hijacking stylus input on the canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const blockTouch = (ev: TouchEvent) => {
      ev.preventDefault();
    };
    canvas.addEventListener("touchstart", blockTouch, { passive: false });
    canvas.addEventListener("touchmove", blockTouch, { passive: false });
    return () => {
      canvas.removeEventListener("touchstart", blockTouch);
      canvas.removeEventListener("touchmove", blockTouch);
    };
  }, []);

  const handleStylusBlockedDetected = useCallback(() => {
    try {
      if (window.localStorage.getItem(STYLUS_TIP_STORAGE_KEY) === "1") return;
    } catch {
      // Ignore storage access errors
    }
    setShowStylusTip(true);
  }, []);

  const handleStylusWriteSucceeded = useCallback(() => {
    setShowStylusTip(false);
  }, []);

  const dismissStylusTip = () => {
    setShowStylusTip(false);
    try {
      window.localStorage.setItem(STYLUS_TIP_STORAGE_KEY, "1");
    } catch {
      // Ignore storage access errors
    }
  };

  // Selection Area Actions (Duplicate / Copy / Cut / Paste / Delete)
  const handleDuplicateSelection = useCallback(() => {
    if (!canEdit || selectedIds.size === 0) return;
    const offset = 24 / viewport.zoom;
    const selectedStrokes = strokesRef.current.filter((s) =>
      selectedIds.has(s.id),
    );
    if (selectedStrokes.length === 0) return;

    const clones = selectedStrokes.map((s) => ({
      ...translateStroke(s, offset, offset),
      id: crypto.randomUUID(),
    }));
    const nextStrokes = [...strokesRef.current, ...clones];
    onStrokesReplaced(nextStrokes);
    setSelectedIds(new Set(clones.map((c) => c.id)));
    if (selectedLassoRef.current) {
      const shiftedLasso = selectedLassoRef.current.map((pt) => ({
        x: pt.x + offset,
        y: pt.y + offset,
      }));
      selectedLassoRef.current = shiftedLasso;
      setSelectedLasso(shiftedLasso);
    }
  }, [canEdit, onStrokesReplaced, selectedIds, viewport.zoom]);

  const handleCopySelection = useCallback(() => {
    if (selectedIds.size === 0) return;
    const selectedStrokes = strokesRef.current.filter((s) =>
      selectedIds.has(s.id),
    );
    if (selectedStrokes.length === 0) return;
    clipboardRef.current = {
      strokes: selectedStrokes.map((s) => ({
        ...s,
        points: s.points.map((pt) => ({ ...pt })),
      })),
      lasso: selectedLassoRef.current
        ? selectedLassoRef.current.map((pt) => ({ ...pt }))
        : null,
    };
  }, [selectedIds]);

  const handleCutSelection = useCallback(() => {
    if (!canEdit || selectedIds.size === 0) return;
    handleCopySelection();
    const nextStrokes = strokesRef.current.filter(
      (s) => !selectedIds.has(s.id),
    );
    onStrokesReplaced(nextStrokes);
    clearSelection();
  }, [canEdit, clearSelection, handleCopySelection, onStrokesReplaced, selectedIds]);

  const handlePasteClipboard = useCallback(() => {
    const clip = clipboardRef.current;
    if (!canEdit || !clip || clip.strokes.length === 0) return;
    const offset = 28 / viewport.zoom;
    const clones = clip.strokes.map((s) => ({
      ...translateStroke(s, offset, offset),
      id: crypto.randomUUID(),
    }));
    const nextStrokes = [...strokesRef.current, ...clones];
    onStrokesReplaced(nextStrokes);

    const shiftedLasso = clip.lasso
      ? clip.lasso.map((pt) => ({ x: pt.x + offset, y: pt.y + offset }))
      : null;
    clipboardRef.current = { strokes: clones, lasso: shiftedLasso };
    setActiveTool("select");
    setSelectedIds(new Set(clones.map((c) => c.id)));
    selectedLassoRef.current = shiftedLasso;
    setSelectedLasso(shiftedLasso);
  }, [canEdit, onStrokesReplaced, setActiveTool, viewport.zoom]);

  const handleBeautifySelection = useCallback(() => {
    if (!canEdit || selectedIds.size === 0) return;
    const aligned = beautifyHandwritingStrokes(
      strokesRef.current,
      selectedIds,
      surfaceStyle,
      0.8,
    );
    if (aligned !== strokesRef.current) {
      onStrokesReplaced(aligned);
    }
  }, [canEdit, onStrokesReplaced, selectedIds, surfaceStyle]);

  const handleSnapSelectedSymbol = useCallback(
    (symbol: string) => {
      if (!canEdit || selectedIds.size === 0) return;
      const targetStrokes = strokesRef.current.filter((s) =>
        selectedIds.has(s.id),
      );
      if (targetStrokes.length === 0) return;
      const bounds = computeAllBounds(targetStrokes);
      if (!bounds) return;

      const template = targetStrokes[0];
      const symbolStroke: BoardCanvasStroke = {
        ...template,
        id: crypto.randomUUID(),
        kind: "symbol",
        symbol,
        penStyle: undefined,
        points: [
          { x: bounds.minX, y: bounds.minY },
          { x: bounds.maxX, y: bounds.maxY },
        ],
      };

      const next = [
        ...strokesRef.current.filter((s) => !selectedIds.has(s.id)),
        symbolStroke,
      ];
      onStrokesReplaced(next);
      setSelectedIds(new Set([symbolStroke.id]));
    },
    [canEdit, onStrokesReplaced, selectedIds],
  );

  const selectedDiagramStroke = useMemo(() => {
    if (selectedIds.size === 0) return null;
    for (const s of strokes) {
      if (selectedIds.has(s.id) && s.diagramMeta) {
        return s;
      }
    }
    return null;
  }, [selectedIds, strokes]);

  const symbolCandidates = useMemo(() => {
    if (selectedIds.size === 0 || selectedIds.size > 6) return [];
    const freehandSelected = strokes.filter(
      (s) => selectedIds.has(s.id) && (s.kind ?? "freehand") === "freehand",
    );
    if (freehandSelected.length === 0) return [];
    return recognizeHandwrittenSymbol(freehandSelected, 5);
  }, [selectedIds, strokes]);

  const handleUpdateDiagramVariables = useCallback(
    (variables: Record<string, string>) => {
      if (!canEdit || !selectedDiagramStroke?.diagramMeta) return;
      const targetId = selectedDiagramStroke.id;
      const next = strokesRef.current.map((s) =>
        s.id === targetId && s.diagramMeta
          ? {
              ...s,
              diagramMeta: {
                ...s.diagramMeta,
                variables,
              },
            }
          : s,
      );
      onStrokesReplaced(next);
    },
    [canEdit, onStrokesReplaced, selectedDiagramStroke],
  );

  const handleToggleDiagramLabels = useCallback(
    (show: boolean) => {
      if (!canEdit || !selectedDiagramStroke?.diagramMeta) return;
      const targetId = selectedDiagramStroke.id;
      const next = strokesRef.current.map((s) =>
        s.id === targetId && s.diagramMeta
          ? {
              ...s,
              diagramMeta: {
                ...s.diagramMeta,
                showLabels: show,
              },
            }
          : s,
      );
      onStrokesReplaced(next);
    },
    [canEdit, onStrokesReplaced, selectedDiagramStroke],
  );

  const selectionKey = useMemo(
    () => Array.from(selectedIds).sort().join(","),
    [selectedIds],
  );

  const hasRecognizableSelection = useMemo(() => {
    if (selectedIds.size === 0) return false;
    return strokes.some(
      (s) =>
        selectedIds.has(s.id) &&
        ((s.kind ?? "freehand") === "freehand" ||
          s.kind === "text" ||
          s.kind === "symbol"),
    );
  }, [selectedIds, strokes]);

  // Automatically classify selected ink (Math / Chemistry / Physics / English) the instant a lasso finishes
  useEffect(() => {
    if (!selectionKey || !hasRecognizableSelection) return;

    const selectedStrokes = strokesRef.current.filter((s) =>
      selectedIds.has(s.id),
    );
    let cancelled = false;

    const run = async () => {
      try {
        const textStroke = selectedStrokes.find(
          (s) => s.kind === "text" && s.text?.trim(),
        );
        const imageBase64 = textStroke
          ? null
          : rasterizeStrokesToPng(selectedStrokes);
        const res = await boardMathApi.recognize({
          imageBase64,
          hintText: textStroke?.text?.trim() ?? null,
        });
        if (!cancelled) {
          setRecognitionState({ selectionKey, result: res, done: true });
        }
      } catch {
        if (!cancelled) {
          setRecognitionState({ selectionKey, result: null, done: true });
        }
      }
    };

    void run();
    return () => {
      cancelled = true;
    };
  }, [hasRecognizableSelection, selectedIds, selectionKey]);

  const isAnalyzingSelection =
    Boolean(selectionKey) &&
    hasRecognizableSelection &&
    recognitionState?.selectionKey !== selectionKey;
  const selectionRecognition =
    selectionKey && recognitionState?.selectionKey === selectionKey
      ? recognitionState.result
      : null;

  const handlePlotSelectedGraph = useCallback(
    async (expression: string) => {
      if (!onUpsertBoardObject) return;
      const selectedStrokes = strokesRef.current.filter((s) =>
        selectedIds.has(s.id),
      );
      const b = computeAllBounds(selectedStrokes);
      const posX = b ? b.maxX + 28 : 140;
      const posY = b ? Math.max(40, b.minY - 20) : 120;

      const analysis = await boardMathApi.analyzeGraph({ expression });
      const graphObj: GraphObject = {
        id: crypto.randomUUID(),
        type: "graph",
        equations: [analysis.normalizedExpression || expression],
        viewport: {
          xMin: analysis.viewport.xMin ?? analysis.viewport.x_min ?? -10,
          xMax: analysis.viewport.xMax ?? analysis.viewport.x_max ?? 10,
          yMin: analysis.viewport.yMin ?? analysis.viewport.y_min ?? -10,
          yMax: analysis.viewport.yMax ?? analysis.viewport.y_max ?? 10,
        },
        keyPoints: {
          xIntercepts: analysis.xIntercepts,
          yIntercept: analysis.yIntercept,
          vertices: analysis.vertices,
        },
        showGrid: true,
        position: { x: posX, y: posY },
        dimensions: { width: 360, height: 270 },
        createdAt: new Date().toISOString(),
      };
      onUpsertBoardObject(graphObj);
      clearSelection();
    },
    [clearSelection, onUpsertBoardObject, selectedIds],
  );

  const handleSolveSelectedMath = useCallback(
    async (expression: string, operation: BoardMathOperation) => {
      if (!onUpsertBoardObject) return;
      const selectedStrokes = strokesRef.current.filter((s) =>
        selectedIds.has(s.id),
      );
      const b = computeAllBounds(selectedStrokes);
      const posX = b ? b.maxX + 28 : 140;
      const posY = b ? Math.max(40, b.minY - 10) : 120;

      const solved = await boardMathApi.solve({
        expression,
        operation,
        displayMode: "step_by_step",
      });

      const mathObj: MathExpressionObject = {
        id: crypto.randomUUID(),
        type: "math_expression",
        sourceStrokeIds: Array.from(selectedIds),
        latex: solved.originalLatex || expression,
        verifiedByTeacher: true,
        boundingBox: { x: posX, y: posY, width: 300, height: 180 },
        displayMode: "full_working",
        solutionSteps: solved.steps,
        finalAnswerLatex: solved.finalAnswerLatex,
        createdAt: new Date().toISOString(),
      };
      onUpsertBoardObject(mathObj);
      clearSelection();
    },
    [clearSelection, onUpsertBoardObject, selectedIds],
  );

  const handleToggleDiagramMetaField = useCallback(
    (targetId: string, field: "showLabels" | "showTrigRoles") => {
      if (!canEdit) return;
      const next = strokesRef.current.map((s) => {
        if (s.id !== targetId || !s.diagramMeta) return s;
        const currentVal = s.diagramMeta[field] !== false;
        return {
          ...s,
          diagramMeta: {
            ...s.diagramMeta,
            [field]: !currentVal,
          },
        };
      });
      onStrokesReplaced(next);
    },
    [canEdit, onStrokesReplaced],
  );

  // Interactive corner drag-to-resize for Object Select ('pointer') mode
  const handleStartCornerResize = (
    e: React.PointerEvent<HTMLButtonElement>,
    targetStroke: BoardCanvasStroke,
    corner: "nw" | "ne" | "se" | "sw",
  ) => {
    e.stopPropagation();
    e.preventDefault();
    const origBounds = computeStrokeBounds(targetStroke);
    if (!origBounds) return;
    const origPoints = targetStroke.points.map((pt) => ({ ...pt }));
    const origW = Math.max(12, origBounds.maxX - origBounds.minX);
    const origH = Math.max(12, origBounds.maxY - origBounds.minY);
    const anchorX =
      corner === "nw" || corner === "sw" ? origBounds.maxX : origBounds.minX;
    const anchorY =
      corner === "nw" || corner === "ne" ? origBounds.maxY : origBounds.minY;

    const onMove = (ev: PointerEvent) => {
      const rect = canvasRef.current?.getBoundingClientRect();
      if (!rect) return;
      const worldPt = screenToWorld(
        { x: ev.clientX - rect.left, y: ev.clientY - rect.top },
        viewport,
      );
      const newW =
        corner === "nw" || corner === "sw"
          ? Math.max(20, anchorX - worldPt.x)
          : Math.max(20, worldPt.x - anchorX);
      const newH =
        corner === "nw" || corner === "ne"
          ? Math.max(20, anchorY - worldPt.y)
          : Math.max(20, worldPt.y - anchorY);

      const sx = newW / origW;
      const sy = newH / origH;
      const isCircle =
        targetStroke.diagramMeta?.diagramType === "circle" ||
        targetStroke.kind === "symbol";
      const uniform = isCircle ? Math.max(sx, sy) : null;
      const scaleX = uniform ?? sx;
      const scaleY = uniform ?? sy;

      const next = strokesRef.current.map((s) =>
        s.id === targetStroke.id
          ? {
              ...s,
              points: origPoints.map((pt) => ({
                ...pt,
                x: anchorX + (pt.x - anchorX) * scaleX,
                y: anchorY + (pt.y - anchorY) * scaleY,
              })),
            }
          : s,
      );
      onStrokesReplaced(next);
    };

    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const handleCanvasHoverMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    pointer.handlePointerMove(e);
    if (effectiveTool !== "pointer" || e.buttons !== 0 || !canEdit) {
      if (hoveredObjectId !== null) setHoveredObjectId(null);
      return;
    }
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const worldPt = screenToWorld(
      { x: e.clientX - rect.left, y: e.clientY - rect.top },
      viewport,
    );
    let foundId: string | null = null;
    for (let i = strokesRef.current.length - 1; i >= 0; i--) {
      const s = strokesRef.current[i];
      if (!s.diagramMeta) continue;
      const b = computeStrokeBounds(s);
      if (!b) continue;
      const pad = 16 / viewport.zoom;
      if (
        worldPt.x >= b.minX - pad &&
        worldPt.x <= b.maxX + pad &&
        worldPt.y >= b.minY - pad &&
        worldPt.y <= b.maxY + pad
      ) {
        foundId = s.id;
        break;
      }
    }
    if (foundId !== hoveredObjectId) {
      setHoveredObjectId(foundId);
    }
  };

  const hoveredObjectOverlay = useMemo(() => {
    if (effectiveTool !== "pointer" || !hoveredObjectId || !canEdit) return null;
    const target = strokes.find((s) => s.id === hoveredObjectId);
    if (!target?.diagramMeta) return null;
    const b = computeStrokeBounds(target);
    if (!b) return null;
    // Anchor snugly right above the shape's top-most point (never floating in empty space!)
    let topPt = { x: (b.minX + b.maxX) / 2, y: b.minY };
    if (target.points.length >= 2) {
      let best = target.points[0];
      for (const pt of target.points) {
        if (pt.y < best.y) best = pt;
      }
      topPt = { x: Math.max(b.minX + 20, best.x + 18), y: b.minY };
    }
    const anchorScreen = worldToScreen(topPt, viewport);
    return {
      stroke: target,
      left: Math.max(16, Math.min(size.width - 72, anchorScreen.x)),
      top: Math.max(8, anchorScreen.y - 26),
    };
  }, [canEdit, effectiveTool, hoveredObjectId, size.width, strokes, viewport]);

  const selectedResizableObject = useMemo(() => {
    if (effectiveTool !== "pointer" || !canEdit || selectedIds.size !== 1) {
      return null;
    }
    const onlyId = Array.from(selectedIds)[0];
    const target = strokes.find((s) => s.id === onlyId);
    if (!target || (target.kind ?? "freehand") === "freehand") return null;
    const b = computeStrokeBounds(target);
    if (!b) return null;
    const nw = worldToScreen({ x: b.minX, y: b.minY }, viewport);
    const ne = worldToScreen({ x: b.maxX, y: b.minY }, viewport);
    const se = worldToScreen({ x: b.maxX, y: b.maxY }, viewport);
    const sw = worldToScreen({ x: b.minX, y: b.maxY }, viewport);
    return { stroke: target, corners: { nw, ne, se, sw } };
  }, [canEdit, effectiveTool, selectedIds, strokes, viewport]);

  const handleDeleteSelection = useCallback(() => {
    if (!canEdit || selectedIds.size === 0) return;
    const nextStrokes = strokesRef.current.filter(
      (s) => !selectedIds.has(s.id),
    );
    onStrokesReplaced(nextStrokes);
    clearSelection();
  }, [canEdit, clearSelection, onStrokesReplaced, selectedIds]);

  const paintRef = useRef<() => void>(() => {});
  const pointer = useCanvasPointerController({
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
    onStartTextDraft: (world) => setTextDraft({ world, value: "" }),
    onStrokeCommitted: handleSmartStrokeCommitted,
    onStrokesReplaced,
    onStylusBlockedDetected: handleStylusBlockedDetected,
    onStylusWriteSucceeded: handleStylusWriteSucceeded,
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

  const paint = () => {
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
      pointer.lassoRef.current,
      isDarkTheme,
      selectedLassoRef.current,
    );
  };

  useEffect(() => {
    paintRef.current = paint;
    paint();
  });

  useBoardKeyboardShortcuts({
    canEdit,
    selectedIds,
    strokesRef,
    setSpacePressed,
    setSelectedIds,
    setActiveTool: handleSelectTool,
    onUndo,
    onRedo,
    onDuplicateSelection: handleDuplicateSelection,
    onCopySelection: handleCopySelection,
    onCutSelection: handleCutSelection,
    onPasteClipboard: handlePasteClipboard,
    onClearSelection: clearSelection,
    onStrokesReplaced,
  });

  const selectionScreenBounds: ScreenSelectionBounds | null = useMemo(() => {
    if (!selectedLasso || selectedLasso.length < 3 || selectedIds.size === 0) {
      return null;
    }
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const pt of selectedLasso) {
      const screen = worldToScreen(pt, viewport);
      if (screen.x < minX) minX = screen.x;
      if (screen.y < minY) minY = screen.y;
      if (screen.x > maxX) maxX = screen.x;
      if (screen.y > maxY) maxY = screen.y;
    }
    if (!Number.isFinite(minX)) return null;
    return { minX, minY, maxX, maxY };
  }, [selectedIds.size, selectedLasso, viewport]);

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

  const isEraserCursor = effectiveTool === "eraser";
  const resolvedDotColor =
    surfaceStyle === "blackboard" && inkColor.toLowerCase() === "#0f172a"
      ? "#f8fafc"
      : inkColor;
  const dusterVisualW = Math.max(
    18,
    Math.min(120, Math.round(eraserWidth * viewport.zoom)),
  );
  const dusterVisualH = Math.max(12, Math.round(dusterVisualW * 0.68));
  const dotSize = Math.min(12, Math.max(6, strokeWidth + 4));

  return (
    <div
      ref={containerRef}
      className="relative flex-1 w-full h-full overflow-hidden select-none touch-none"
    >
      <canvas
        ref={canvasRef}
        onWheel={pointer.handleWheel}
        onPointerDown={pointer.handlePointerDown}
        onPointerMove={handleCanvasHoverMove}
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
              : effectiveTool === "pointer"
                ? "default"
                : effectiveTool === "select"
                  ? "crosshair"
                  : effectiveTool === "text"
                    ? "text"
                    : "none",
        }}
      />

      {/* Borderless, Transparent 2-Icon Hover Controls (Object Select mode only, hugging shape edge) */}
      {hoveredObjectOverlay && hoveredObjectOverlay.stroke.diagramMeta ? (
        <div
          className="pointer-events-auto absolute z-20 flex items-center gap-1"
          style={{
            left: hoveredObjectOverlay.left,
            top: hoveredObjectOverlay.top,
          }}
          onPointerDown={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() =>
              handleToggleDiagramMetaField(
                hoveredObjectOverlay.stroke.id,
                "showLabels",
              )
            }
            title={
              hoveredObjectOverlay.stroke.diagramMeta.showLabels === false
                ? "Show value labels"
                : "Hide value labels"
            }
            aria-label="Toggle value labels"
            className="grid size-6 place-items-center rounded-full text-foreground/85 transition-transform hover:scale-110 hover:text-primary cursor-pointer"
          >
            {hoveredObjectOverlay.stroke.diagramMeta.showLabels === false ? (
              <EyeOff className="size-4 opacity-60" />
            ) : (
              <Eye className="size-4" />
            )}
          </button>

          {hoveredObjectOverlay.stroke.diagramMeta.diagramType ===
          "rightTriangle" ? (
            <button
              type="button"
              onClick={() =>
                handleToggleDiagramMetaField(
                  hoveredObjectOverlay.stroke.id,
                  "showTrigRoles",
                )
              }
              title={
                hoveredObjectOverlay.stroke.diagramMeta.showTrigRoles === false
                  ? "Show Hypotenuse / Opposite / Adjacent"
                  : "Hide Hypotenuse / Opposite / Adjacent"
              }
              aria-label="Toggle Hypotenuse, Opposite, Adjacent labels"
              className="grid size-6 place-items-center rounded-full text-foreground/85 transition-transform hover:scale-110 hover:text-primary cursor-pointer"
            >
              <Tag
                className={
                  hoveredObjectOverlay.stroke.diagramMeta.showTrigRoles ===
                  false
                    ? "size-4 opacity-50"
                    : "size-4 text-primary"
                }
              />
            </button>
          ) : null}
        </div>
      ) : null}

      {/* Interactive Corner Drag-to-Resize Handles (Object Select mode only) */}
      {selectedResizableObject ? (
        <>
          {(
            [
              ["nw", selectedResizableObject.corners.nw, "nwse-resize"],
              ["ne", selectedResizableObject.corners.ne, "nesw-resize"],
              ["se", selectedResizableObject.corners.se, "nwse-resize"],
              ["sw", selectedResizableObject.corners.sw, "nesw-resize"],
            ] as const
          ).map(([corner, pt, cursor]) => (
            <button
              key={corner}
              type="button"
              aria-label={`Resize ${corner} corner`}
              onPointerDown={(e) =>
                handleStartCornerResize(
                  e,
                  selectedResizableObject.stroke,
                  corner,
                )
              }
              style={{
                left: pt.x,
                top: pt.y,
                cursor,
              }}
              className="pointer-events-auto absolute z-20 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-primary bg-background shadow-sm transition-transform hover:scale-125"
            />
          ))}
        </>
      ) : null}

      {/* Contextual Selection Action Bar (only visible when an area with content is selected) */}
      {selectionScreenBounds ? (
        <SelectionActionBar
          bounds={selectionScreenBounds}
          containerSize={size}
          canEdit={canEdit}
          symbolCandidates={symbolCandidates}
          selectedDiagramMeta={selectedDiagramStroke?.diagramMeta ?? null}
          isAnalyzingSelection={isAnalyzingSelection}
          selectionRecognition={selectionRecognition}
          onDuplicate={handleDuplicateSelection}
          onCopy={handleCopySelection}
          onCut={handleCutSelection}
          onBeautify={handleBeautifySelection}
          onSnapSymbol={handleSnapSelectedSymbol}
          onUpdateDiagramVariables={handleUpdateDiagramVariables}
          onToggleDiagramLabels={handleToggleDiagramLabels}
          onPlotGraph={handlePlotSelectedGraph}
          onSolveMath={handleSolveSelectedMath}
          onDelete={handleDeleteSelection}
        />
      ) : null}

      {/* Silent Windows Ink Stylus Helper Tip (only appears if pen hovers without down) */}
      {showStylusTip ? (
        <div className="absolute top-3 left-1/2 z-20 flex max-w-md -translate-x-1/2 items-center gap-2.5 rounded-xl border border-amber-500/35 bg-background/95 px-3.5 py-2 text-xs text-foreground shadow-lg backdrop-blur-md">
          <Info className="size-4 shrink-0 text-amber-500" />
          <p className="leading-snug text-muted-foreground">
            <span className="font-medium text-foreground">
              Pen hovering but not writing?
            </span>{" "}
            Turn off{" "}
            <span className="font-medium text-foreground">Windows Ink</span> in
            your tablet driver for Chrome (or try Microsoft Edge).
          </p>
          <button
            type="button"
            onClick={dismissStylusTip}
            aria-label="Dismiss stylus tip"
            className="shrink-0 rounded-md p-1 text-muted-foreground hover:bg-secondary hover:text-foreground cursor-pointer"
          >
            <X className="size-3.5" />
          </button>
        </div>
      ) : null}

      {/* Custom Canvas Cursor: Duster for Eraser, Solid Glowing Dot for Pen & Shapes */}
      {isEraserCursor ? (
        <div
          ref={cursorDotRef}
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-0 z-20 flex flex-col justify-between overflow-hidden rounded-md border border-slate-400/80 bg-slate-800/85 shadow-md"
          style={{
            opacity: 0,
            width: dusterVisualW,
            height: dusterVisualH,
          }}
        >
          {/* Whiteboard duster handle strip */}
          <div className="h-[34%] w-full bg-slate-200/90 dark:bg-slate-300/90" />
          {/* Soft felt wiping pad */}
          <div className="h-[66%] w-full border-t border-slate-500/60 bg-slate-700/80" />
        </div>
      ) : (
        <div
          ref={cursorDotRef}
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-0 z-20 rounded-full ring-1 ring-white/80 dark:ring-black/60"
          style={{
            opacity: 0,
            width: dotSize,
            height: dotSize,
            backgroundColor: resolvedDotColor,
            boxShadow: `0 0 8px 1px ${resolvedDotColor}, 0 0 18px 3px ${resolvedDotColor}66`,
          }}
        />
      )}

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

      <div className="pointer-events-none absolute bottom-4 inset-x-4 z-10 flex items-center justify-between gap-4">
        <div className="pointer-events-auto">
          <BoardFloatingToolbar
            activeTool={effectiveTool}
            penVariant={penVariant}
            inkColor={inkColor}
            recentColors={recentColors}
            strokeWidth={strokeWidth}
            eraserMode={eraserMode}
            eraserWidth={eraserWidth}
            activeShape={activeShape}
            activeSymbol={activeSymbol}
            shapeFill={shapeFill}
            shapeShowLabels={shapeShowLabels}
            canUndo={canUndo}
            canRedo={canRedo}
            canEdit={canEdit}
            onSelectTool={handleSelectTool}
            onSelectPenVariant={setPenVariant}
            onSelectColor={setInkColor}
            onSelectWidth={setStrokeWidth}
            onSelectEraserMode={setEraserMode}
            onSelectEraserWidth={setEraserWidth}
            onSelectShape={setActiveShape}
            onSelectSymbol={setActiveSymbol}
            onToggleShapeFill={setShapeFill}
            onToggleShapeLabels={setShapeShowLabels}
            onUndo={onUndo}
            onRedo={onRedo}
            onClear={onClearCanvas}
          />
        </div>

        <div className="pointer-events-auto">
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
    </div>
  );
}
