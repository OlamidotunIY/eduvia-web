import {
  Eye,
  EyeOff,
  Grid3X3,
  Pin,
  PinOff,
  Plus,
  RotateCcw,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { useMemo, useRef, useState } from "react";
import type { GraphObject } from "@/shared/domain";
import { Button } from "@/shared/ui/button";

const PLOT_COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ec4899", "#a855f7"];

/**
 * Safely compile a math expression in x (e.g. "y = 2x - 4", "x^2 - 4x + 3", "sin(x)").
 */
function compileMathFn(rawExpr: string): ((x: number) => number) | null {
  let expr = rawExpr.trim();
  if (!expr) return null;
  expr = expr.replace(/^(?:y|f\s*\(\s*x\s*\))\s*=\s*/i, "");
  expr = expr
    .replace(/\\cdot|\\times/g, "*")
    .replace(/\\left|\\right/g, "")
    .replace(/\\sin/g, "sin")
    .replace(/\\cos/g, "cos")
    .replace(/\\tan/g, "tan")
    .replace(/\\sqrt/g, "sqrt")
    .replace(/\\ln/g, "log")
    .replace(/\\log/g, "log")
    .replace(/\\pi/g, "pi")
    .replace(/\*\*/g, "^")
    .replace(/(\d)\s*([a-zA-Z(])/g, "$1*$2")
    .replace(/\)\s*([a-zA-Z\d(])/g, ")*$1")
    .replace(/\bx\s*\(/g, "x*(")
    .replace(/\^/g, "**");

  const stripped = expr.replace(
    /\b(sin|cos|tan|asin|acos|atan|sqrt|abs|log|exp|pow|pi|e|x)\b/g,
    "",
  );
  if (/[^0-9+\-*/().,\s]/.test(stripped)) {
    return null;
  }

  const jsExpr = expr
    .replace(/\bpi\b/g, "Math.PI")
    .replace(/\be\b/g, "Math.E")
    .replace(
      /\b(sin|cos|tan|asin|acos|atan|sqrt|abs|log|exp|pow)\b/g,
      "Math.$1",
    );

  try {
    const fn = new Function("x", `"use strict"; return (${jsExpr});`) as (
      x: number,
    ) => number;
    fn(0);
    return fn;
  } catch {
    return null;
  }
}

interface KeyPointMarker {
  id: string;
  kind: "x-int" | "y-int" | "vertex";
  x: number;
  y: number;
  color: string;
  label: string;
}

function fmtNum(n: number): string {
  if (Math.abs(n) < 1e-6) return "0";
  const rounded = Math.round(n * 100) / 100;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2).replace(/0+$/, "").replace(/\.$/, "");
}

interface BoardGraphCardProps {
  graph: GraphObject;
  width: number;
  height: number;
  canEdit?: boolean;
  onUpdateGraph?: (patch: Partial<GraphObject>) => void;
}

export function BoardGraphCard({
  graph,
  width,
  height,
  canEdit = true,
  onUpdateGraph,
}: BoardGraphCardProps) {
  const baseVp = graph.viewport ?? { xMin: -10, xMax: 10, yMin: -10, yMax: 10 };
  const [vp, setVp] = useState(baseVp);
  const [localShowGrid, setLocalShowGrid] = useState(graph.showGrid !== false);
  const [localEquations, setLocalEquations] = useState<string[]>(
    graph.equations.length > 0 ? graph.equations : ["x"],
  );
  const [localHiddenEquations, setLocalHiddenEquations] = useState<number[]>(
    graph.hiddenEquations ?? [],
  );
  const equations = useMemo(
    () =>
      onUpdateGraph
        ? graph.equations.length > 0
          ? graph.equations
          : ["x"]
        : localEquations,
    [graph.equations, localEquations, onUpdateGraph],
  );
  const hiddenEquationSet = useMemo(
    () =>
      new Set(
        onUpdateGraph ? (graph.hiddenEquations ?? []) : localHiddenEquations,
      ),
    [graph.hiddenEquations, localHiddenEquations, onUpdateGraph],
  );
  const showGrid = onUpdateGraph ? graph.showGrid !== false : localShowGrid;
  const isPinned = Boolean(graph.pinned);

  const toggleEquationVisibility = (idx: number) => {
    const next = new Set(hiddenEquationSet);
    if (next.has(idx)) next.delete(idx);
    else next.add(idx);
    const arr = Array.from(next).sort((a, b) => a - b);
    if (onUpdateGraph) {
      onUpdateGraph({ hiddenEquations: arr });
    } else {
      setLocalHiddenEquations(arr);
    }
  };

  const updateEquations = (
    updater: (prev: string[]) => string[],
    removedIndex?: number,
  ) => {
    const next = updater(equations);
    let nextHidden: number[] | undefined;
    if (removedIndex !== undefined) {
      nextHidden = Array.from(hiddenEquationSet)
        .filter((i) => i !== removedIndex)
        .map((i) => (i > removedIndex ? i - 1 : i));
    }
    if (onUpdateGraph) {
      onUpdateGraph({
        equations: next,
        ...(nextHidden !== undefined ? { hiddenEquations: nextHidden } : {}),
      });
    } else {
      setLocalEquations(next);
      if (nextHidden !== undefined) setLocalHiddenEquations(nextHidden);
    }
  };
  const [editingIdx, setEditingIdx] = useState<number | null>(null);
  const [editDraft, setEditDraft] = useState("");
  const [addingEq, setAddingEq] = useState(false);
  const [newEqDraft, setNewEqDraft] = useState("");
  const [pinnedPointIds, setPinnedPointIds] = useState<Set<string>>(new Set());
  const [hoveredKeyPoint, setHoveredKeyPoint] = useState<KeyPointMarker | null>(
    null,
  );
  const [tracePoint, setTracePoint] = useState<{
    x: number;
    y: number;
    slope: number | null;
    color: string;
    eq: string;
  } | null>(null);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const panDragRef = useRef<{
    startClientX: number;
    startClientY: number;
    startVp: typeof baseVp;
  } | null>(null);

  const svgW = Math.max(460, width - 24);
  const svgH = Math.max(300, height - 104);

  const toSvgX = (x: number) => ((x - vp.xMin) / (vp.xMax - vp.xMin)) * svgW;
  const toSvgY = (y: number) =>
    svgH - ((y - vp.yMin) / (vp.yMax - vp.yMin)) * svgH;

  const toMathX = (sx: number) => vp.xMin + (sx / svgW) * (vp.xMax - vp.xMin);
  const toMathY = (sy: number) =>
    vp.yMin + ((svgH - sy) / svgH) * (vp.yMax - vp.yMin);

  const compiledFns = useMemo(
    () =>
      equations.map((eq, idx) => ({
        eq,
        color: PLOT_COLORS[idx % PLOT_COLORS.length],
        fn: hiddenEquationSet.has(idx) ? null : compileMathFn(eq),
      })),
    [equations, hiddenEquationSet],
  );

  // Sample curves & dynamically detect intercepts/extrema for edited/added equations too
  const { curvePaths, dynamicKeyPoints } = useMemo(() => {
    const samples = 360;
    const detected: KeyPointMarker[] = [];

    const paths = compiledFns.map(({ eq, color, fn }, eqIdx) => {
      if (!fn) return { eq, color, d: "" };
      const segments: string[] = [];
      let penDown = false;
      let prevX = vp.xMin;
      let prevY = 0;
      let prevSlopeSign = 0;
      const yRange = vp.yMax - vp.yMin;

      // y-intercept at x = 0
      if (vp.xMin <= 0 && vp.xMax >= 0) {
        try {
          const y0 = fn(0);
          if (Number.isFinite(y0) && y0 >= vp.yMin && y0 <= vp.yMax) {
            detected.push({
              id: `yint-${eqIdx}`,
              kind: "y-int",
              x: 0,
              y: y0,
              color: "#f59e0b",
              label: `y-int (0, ${fmtNum(y0)})`,
            });
          }
        } catch {
          // ignore
        }
      }

      for (let i = 0; i <= samples; i++) {
        const x = vp.xMin + ((vp.xMax - vp.xMin) * i) / samples;
        let y: number;
        try {
          y = fn(x);
        } catch {
          penDown = false;
          continue;
        }
        if (!Number.isFinite(y) || Math.abs(y) > yRange * 10) {
          penDown = false;
          continue;
        }
        if (penDown && Math.abs(y - prevY) > yRange * 1.5) {
          penDown = false;
        }

        if (penDown) {
          // Detect x-intercept sign change
          if ((prevY < 0 && y >= 0) || (prevY > 0 && y <= 0)) {
            const t = Math.abs(prevY) / (Math.abs(prevY) + Math.abs(y) || 1);
            const rootX = prevX + (x - prevX) * t;
            detected.push({
              id: `xint-${eqIdx}-${Math.round(rootX * 10)}`,
              kind: "x-int",
              x: rootX,
              y: 0,
              color: "#10b981",
              label: `x-int (${fmtNum(rootX)}, 0)`,
            });
          }

          // Detect local extrema (vertices / turning points)
          const dy = y - prevY;
          const slopeSign = Math.abs(dy) < 1e-7 ? 0 : dy > 0 ? 1 : -1;
          if (
            prevSlopeSign !== 0 &&
            slopeSign !== 0 &&
            slopeSign !== prevSlopeSign &&
            prevY >= vp.yMin &&
            prevY <= vp.yMax
          ) {
            detected.push({
              id: `vtx-${eqIdx}-${Math.round(prevX * 10)}`,
              kind: "vertex",
              x: prevX,
              y: prevY,
              color: "#f43f5e",
              label: `Vertex (${fmtNum(prevX)}, ${fmtNum(prevY)})`,
            });
          }
          if (slopeSign !== 0) prevSlopeSign = slopeSign;
        }

        const sx = toSvgX(x);
        const sy = toSvgY(y);
        segments.push(`${penDown ? "L" : "M"} ${sx.toFixed(1)} ${sy.toFixed(1)}`);
        penDown = true;
        prevX = x;
        prevY = y;
      }

      return { eq, color, d: segments.join(" ") };
    });

    // Deduplicate nearby detected points
    const unique: KeyPointMarker[] = [];
    for (const kp of detected) {
      const exists = unique.some(
        (u) => u.kind === kp.kind && Math.hypot(u.x - kp.x, u.y - kp.y) < 0.15,
      );
      if (!exists) unique.push(kp);
    }

    return { curvePaths: paths, dynamicKeyPoints: unique };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [compiledFns, vp.xMin, vp.xMax, vp.yMin, vp.yMax, svgW, svgH]);

  // Compute clean grid step
  const rangeX = vp.xMax - vp.xMin;
  const rawStep = rangeX / 10;
  const pow10 = Math.pow(10, Math.floor(Math.log10(Math.max(1e-4, rawStep))));
  const gridStep =
    rangeX / pow10 > 18 ? pow10 * 2 : rangeX / pow10 < 6 ? pow10 / 2 : pow10;

  const xTicks: number[] = [];
  for (
    let x = Math.ceil(vp.xMin / gridStep) * gridStep;
    x <= vp.xMax + 1e-6;
    x += gridStep
  ) {
    xTicks.push(Math.round(x * 1000) / 1000);
  }
  const yTicks: number[] = [];
  for (
    let y = Math.ceil(vp.yMin / gridStep) * gridStep;
    y <= vp.yMax + 1e-6;
    y += gridStep
  ) {
    yTicks.push(Math.round(y * 1000) / 1000);
  }

  const originX = toSvgX(0);
  const originY = toSvgY(0);

  const zoomBy = (factor: number, centerMathX?: number, centerMathY?: number) => {
    setVp((curr) => {
      const cx = centerMathX ?? (curr.xMin + curr.xMax) / 2;
      const cy = centerMathY ?? (curr.yMin + curr.yMax) / 2;
      const next = {
        xMin: cx - (cx - curr.xMin) * factor,
        xMax: cx + (curr.xMax - cx) * factor,
        yMin: cy - (cy - curr.yMin) * factor,
        yMax: cy + (curr.yMax - cy) * factor,
      };
      onUpdateGraph?.({ viewport: next });
      return next;
    });
  };

  const handleSvgWheel = (e: React.WheelEvent<SVGSVGElement>) => {
    e.stopPropagation();
    e.preventDefault();
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return;
    const sx = ((e.clientX - rect.left) / rect.width) * svgW;
    const sy = ((e.clientY - rect.top) / rect.height) * svgH;
    const factor = e.deltaY < 0 ? 0.85 : 1.18;
    zoomBy(factor, toMathX(sx), toMathY(sy));
  };

  const handleSvgPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    panDragRef.current = {
      startClientX: e.clientX,
      startClientY: e.clientY,
      startVp: { ...vp },
    };
  };

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    e.stopPropagation();
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return;

    if (panDragRef.current) {
      const dxPx = e.clientX - panDragRef.current.startClientX;
      const dyPx = e.clientY - panDragRef.current.startClientY;
      const { startVp } = panDragRef.current;
      const dxMath = -(dxPx / rect.width) * (startVp.xMax - startVp.xMin);
      const dyMath = (dyPx / rect.height) * (startVp.yMax - startVp.yMin);
      setVp({
        xMin: startVp.xMin + dxMath,
        xMax: startVp.xMax + dxMath,
        yMin: startVp.yMin + dyMath,
        yMax: startVp.yMax + dyMath,
      });
      setTracePoint(null);
      return;
    }

    // Live curve tracer: find closest curve to cursor X/Y
    const sx = ((e.clientX - rect.left) / rect.width) * svgW;
    const sy = ((e.clientY - rect.top) / rect.height) * svgH;
    const mx = toMathX(sx);
    const my = toMathY(sy);

    let bestDistPx = 28;
    let bestTrace: typeof tracePoint = null;
    for (const item of compiledFns) {
      if (!item.fn) continue;
      try {
        const fy = item.fn(mx);
        if (!Number.isFinite(fy)) continue;
        const fsy = toSvgY(fy);
        const distPx = Math.abs(fsy - sy);
        if (distPx < bestDistPx) {
          bestDistPx = distPx;
          const h = (vp.xMax - vp.xMin) * 1e-4;
          const slopeRaw = (item.fn(mx + h) - item.fn(mx - h)) / (2 * h);
          bestTrace = {
            x: mx,
            y: fy,
            slope: Number.isFinite(slopeRaw) ? slopeRaw : null,
            color: item.color,
            eq: item.eq,
          };
        }
      } catch {
        // ignore
      }
    }
    void my;
    setTracePoint(bestTrace);
  };

  const handleSvgPointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    e.stopPropagation();
    if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    if (panDragRef.current) {
      onUpdateGraph?.({ viewport: vp });
    }
    panDragRef.current = null;
  };

  const commitEditEquation = () => {
    if (editingIdx === null) return;
    const trimmed = editDraft.trim();
    if (trimmed) {
      updateEquations((prev) =>
        prev.map((eq, i) => (i === editingIdx ? trimmed : eq)),
      );
    }
    setEditingIdx(null);
  };

  const commitAddEquation = () => {
    const trimmed = newEqDraft.trim();
    if (trimmed) {
      updateEquations((prev) => [...prev, trimmed]);
    }
    setNewEqDraft("");
    setAddingEq(false);
  };

  const togglePinPoint = (id: string) => {
    setPinnedPointIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <div
      className="flex h-full flex-col gap-2"
      onPointerDown={(e) => e.stopPropagation()}
    >
      {/* Interactive Equation Pills + Graph Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {equations.map((eq, idx) => {
            const color = PLOT_COLORS[idx % PLOT_COLORS.length];
            if (editingIdx === idx) {
              return (
                <input
                  key={`edit-${idx}`}
                  type="text"
                  autoFocus
                  value={editDraft}
                  onChange={(e) => setEditDraft(e.target.value)}
                  onBlur={commitEditEquation}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") commitEditEquation();
                    if (e.key === "Escape") setEditingIdx(null);
                  }}
                  className="h-6 w-36 rounded-md border border-primary bg-background px-2 font-mono text-xs text-foreground focus:outline-none"
                />
              );
            }
            const isHidden = hiddenEquationSet.has(idx);
            return (
              <span
                key={`${eq}-${idx}`}
                className={
                  isHidden
                    ? "inline-flex items-center gap-1.5 rounded-md border border-border/50 bg-muted/25 px-2 py-0.5 font-mono text-xs font-medium text-muted-foreground opacity-60"
                    : "inline-flex items-center gap-1.5 rounded-md border border-border/70 bg-muted/40 px-2 py-0.5 font-mono text-xs font-medium text-foreground"
                }
              >
                <span
                  className="size-2 rounded-full"
                  style={{
                    backgroundColor: color,
                    opacity: isHidden ? 0.35 : 1,
                  }}
                />
                <button
                  type="button"
                  onClick={() => {
                    setEditingIdx(idx);
                    setEditDraft(eq);
                  }}
                  title="Click to edit equation"
                  className={
                    isHidden
                      ? "line-through hover:text-primary cursor-pointer"
                      : "hover:text-primary cursor-pointer"
                  }
                >
                  {eq}
                </button>
                <button
                  type="button"
                  onClick={() => toggleEquationVisibility(idx)}
                  title={isHidden ? "Show equation on graph" : "Hide equation from graph"}
                  aria-label={isHidden ? "Show equation" : "Hide equation"}
                  className="text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  {isHidden ? (
                    <EyeOff className="size-3" />
                  ) : (
                    <Eye className="size-3" />
                  )}
                </button>
                {equations.length > 1 ? (
                  <button
                    type="button"
                    onClick={() =>
                      updateEquations(
                        (prev) => prev.filter((_, i) => i !== idx),
                        idx,
                      )
                    }
                    className="text-muted-foreground hover:text-destructive cursor-pointer"
                    aria-label="Remove equation"
                  >
                    <X className="size-3" />
                  </button>
                ) : null}
              </span>
            );
          })}

          {addingEq ? (
            <input
              type="text"
              autoFocus
              value={newEqDraft}
              onChange={(e) => setNewEqDraft(e.target.value)}
              onBlur={commitAddEquation}
              onKeyDown={(e) => {
                if (e.key === "Enter") commitAddEquation();
                if (e.key === "Escape") setAddingEq(false);
              }}
              placeholder="e.g. sin(x)"
              className="h-6 w-28 rounded-md border border-primary bg-background px-2 font-mono text-xs text-foreground focus:outline-none"
            />
          ) : (
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              onClick={() => setAddingEq(true)}
              title="Add another equation to plot"
              className="size-6 rounded-md"
            >
              <Plus className="size-3.5" />
            </Button>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-0.5">
          {canEdit && onUpdateGraph ? (
            <Button
              type="button"
              variant={isPinned ? "secondary" : "ghost"}
              size="icon-xs"
              onClick={() => onUpdateGraph({ pinned: !isPinned })}
              title={
                isPinned
                  ? "Pinned to board — click to unpin"
                  : "Pin graph at this position"
              }
              aria-label={isPinned ? "Unpin graph" : "Pin graph"}
              className={
                isPinned
                  ? "size-6.5 border border-primary/40 bg-primary/15 text-primary hover:bg-primary/20"
                  : "size-6.5"
              }
            >
              {isPinned ? (
                <PinOff className="size-3.5" />
              ) : (
                <Pin className="size-3.5" />
              )}
            </Button>
          ) : null}
          <Button
            type="button"
            variant={showGrid ? "secondary" : "ghost"}
            size="icon-xs"
            onClick={() => {
              if (onUpdateGraph) {
                onUpdateGraph({ showGrid: !showGrid });
              } else {
                setLocalShowGrid((g) => !g);
              }
            }}
            title="Toggle coordinate grid"
            className="size-6.5"
          >
            <Grid3X3 className="size-3.5" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            onClick={() => zoomBy(0.75)}
            title="Zoom in"
            className="size-6.5"
          >
            <ZoomIn className="size-3.5" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            onClick={() => zoomBy(1.33)}
            title="Zoom out"
            className="size-6.5"
          >
            <ZoomOut className="size-3.5" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            onClick={() => {
              const resetVp = { xMin: -10, xMax: 10, yMin: -10, yMax: 10 };
              setVp(resetVp);
              onUpdateGraph?.({ viewport: resetVp });
            }}
            title="Reset graph view"
            className="size-6.5"
          >
            <RotateCcw className="size-3.5" />
          </Button>
        </div>
      </div>

      {/* Interactive SVG Coordinate Plane (Drag to Pan, Scroll to Zoom, Hover to Trace) */}
      <div className="relative flex-1 overflow-hidden rounded-lg border border-border/70 bg-background">
        <svg
          ref={svgRef}
          width="100%"
          height="100%"
          viewBox={`0 0 ${svgW} ${svgH}`}
          onWheel={handleSvgWheel}
          onPointerDown={handleSvgPointerDown}
          onPointerMove={handleSvgPointerMove}
          onPointerUp={handleSvgPointerUp}
          onPointerLeave={() => {
            setTracePoint(null);
            setHoveredKeyPoint(null);
          }}
          className="block h-full w-full cursor-grab active:cursor-grabbing select-none"
        >
          {/* Coordinate grid */}
          {showGrid ? (
            <g stroke="currentColor" strokeOpacity="0.1" strokeWidth="1">
              {xTicks.map((x) => {
                const sx = toSvgX(x);
                return (
                  <line key={`gx-${x}`} x1={sx} y1={0} x2={sx} y2={svgH} />
                );
              })}
              {yTicks.map((y) => {
                const sy = toSvgY(y);
                return (
                  <line key={`gy-${y}`} x1={0} y1={sy} x2={svgW} y2={sy} />
                );
              })}
            </g>
          ) : null}

          {/* X and Y Axes */}
          <g stroke="currentColor" strokeOpacity="0.5" strokeWidth="1.4">
            {originY >= 0 && originY <= svgH ? (
              <line x1={0} y1={originY} x2={svgW} y2={originY} />
            ) : null}
            {originX >= 0 && originX <= svgW ? (
              <line x1={originX} y1={0} x2={originX} y2={svgH} />
            ) : null}
          </g>

          {/* Axis tick numbers */}
          <g
            fill="currentColor"
            fillOpacity="0.6"
            fontSize="10"
            fontFamily="monospace"
          >
            {xTicks
              .filter((x) => x !== 0)
              .map((x) => (
                <text
                  key={`tx-${x}`}
                  x={toSvgX(x)}
                  y={Math.min(svgH - 5, Math.max(14, originY + 14))}
                  textAnchor="middle"
                >
                  {fmtNum(x)}
                </text>
              ))}
            {yTicks
              .filter((y) => y !== 0)
              .map((y) => (
                <text
                  key={`ty-${y}`}
                  x={Math.min(svgW - 14, Math.max(18, originX - 8))}
                  y={toSvgY(y) + 3.5}
                  textAnchor="end"
                >
                  {fmtNum(y)}
                </text>
              ))}
          </g>

          {/* Plotted Curves */}
          {curvePaths.map((curve, idx) =>
            curve.d ? (
              <path
                key={`${curve.eq}-${idx}`}
                d={curve.d}
                fill="none"
                stroke={curve.color}
                strokeWidth="2.6"
                strokeLinecap="round"
              />
            ) : null,
          )}

          {/* Live Curve Hover Tracer + Dashed Crosshairs */}
          {tracePoint && !hoveredKeyPoint ? (
            <g className="pointer-events-none">
              <line
                x1={toSvgX(tracePoint.x)}
                y1={toSvgY(tracePoint.y)}
                x2={toSvgX(tracePoint.x)}
                y2={Math.min(svgH, Math.max(0, originY))}
                stroke={tracePoint.color}
                strokeOpacity="0.45"
                strokeDasharray="3 3"
              />
              <line
                x1={toSvgX(tracePoint.x)}
                y1={toSvgY(tracePoint.y)}
                x2={Math.min(svgW, Math.max(0, originX))}
                y2={toSvgY(tracePoint.y)}
                stroke={tracePoint.color}
                strokeOpacity="0.45"
                strokeDasharray="3 3"
              />
              <circle
                cx={toSvgX(tracePoint.x)}
                cy={toSvgY(tracePoint.y)}
                r={5.5}
                fill={tracePoint.color}
                stroke="#ffffff"
                strokeWidth="2"
              />
            </g>
          ) : null}

          {/* Interactive Key Points (x-intercepts, y-intercept, vertices) */}
          {dynamicKeyPoints.map((kp) => {
            const cx = toSvgX(kp.x);
            const cy = toSvgY(kp.y);
            if (cx < -10 || cx > svgW + 10 || cy < -10 || cy > svgH + 10) {
              return null;
            }
            const isHovered = hoveredKeyPoint?.id === kp.id;
            const isPinned = pinnedPointIds.has(kp.id);
            return (
              <g
                key={kp.id}
                className="cursor-pointer"
                onPointerEnter={() => setHoveredKeyPoint(kp)}
                onPointerLeave={() => setHoveredKeyPoint(null)}
                onClick={(e) => {
                  e.stopPropagation();
                  togglePinPoint(kp.id);
                }}
              >
                <circle
                  cx={cx}
                  cy={cy}
                  r={isHovered || isPinned ? 6.5 : 5}
                  fill={kp.color}
                  stroke="#ffffff"
                  strokeWidth="1.8"
                />
                {isHovered || isPinned ? (
                  <g className="pointer-events-none">
                    <rect
                      x={Math.min(svgW - 118, Math.max(6, cx + 8))}
                      y={Math.max(6, cy - 26)}
                      width={112}
                      height={20}
                      rx={5}
                      fill="rgba(15, 23, 42, 0.9)"
                    />
                    <text
                      x={Math.min(svgW - 62, Math.max(62, cx + 64))}
                      y={Math.max(19, cy - 13)}
                      textAnchor="middle"
                      fill="#f8fafc"
                      fontSize="10"
                      fontFamily="monospace"
                    >
                      {kp.label}
                    </text>
                  </g>
                ) : null}
              </g>
            );
          })}
        </svg>

        {/* Floating Live Coordinate Readout Pill */}
        {tracePoint && !hoveredKeyPoint ? (
          <div className="pointer-events-none absolute top-2 left-2 rounded-md border border-border/70 bg-popover/92 px-2 py-1 font-mono text-[11px] text-foreground shadow-sm backdrop-blur-xs">
            ({fmtNum(tracePoint.x)}, {fmtNum(tracePoint.y)})
            {tracePoint.slope !== null ? (
              <span className="ml-2 text-muted-foreground">
                m = {fmtNum(tracePoint.slope)}
              </span>
            ) : null}
          </div>
        ) : null}
      </div>

      {/* Key Points Summary Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
        <div className="flex flex-wrap gap-x-3 gap-y-0.5">
          {dynamicKeyPoints.slice(0, 6).map((kp) => (
            <button
              key={`leg-${kp.id}`}
              type="button"
              onClick={() => togglePinPoint(kp.id)}
              className="inline-flex items-center gap-1 hover:text-foreground cursor-pointer"
            >
              <span
                className="size-2 rounded-full"
                style={{ backgroundColor: kp.color }}
              />
              <span className="font-mono">{kp.label}</span>
            </button>
          ))}
        </div>
        <span className="text-[10px] opacity-75">
          Drag to pan · Scroll to zoom · Click equation to edit
        </span>
      </div>
    </div>
  );
}
