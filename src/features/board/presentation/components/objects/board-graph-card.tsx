import { ZoomIn, ZoomOut } from "lucide-react";
import { useMemo, useState } from "react";
import type { GraphObject } from "@/shared/domain";
import { Button } from "@/shared/ui/button";

const PLOT_COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ec4899"];

/**
 * Safely evaluate a normalized math expression in x (e.g. "x^2 - 4x + 3", "sin(x)", "2*x + 1").
 */
function compileMathFn(rawExpr: string): ((x: number) => number) | null {
  let expr = rawExpr.trim();
  if (!expr) return null;
  // Strip leading "y =" or "f(x) ="
  expr = expr.replace(/^(?:y|f\s*\(\s*x\s*\))\s*=\s*/i, "");
  // Convert LaTeX-ish helpers to JS Math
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
    // Implicit multiplication: 2x -> 2*x, 2(x+1) -> 2*(x+1), )x -> )*x, x( -> x*(
    .replace(/(\d)\s*([a-zA-Z(])/g, "$1*$2")
    .replace(/\)\s*([a-zA-Z\d(])/g, ")*$1")
    .replace(/\bx\s*\(/g, "x*(")
    .replace(/\^/g, "**");

  // Whitelist check: only numbers, x, operators, parens, commas, and known Math identifiers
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
    // Quick smoke test
    fn(0);
    return fn;
  } catch {
    return null;
  }
}

interface BoardGraphCardProps {
  graph: GraphObject;
}

export function BoardGraphCard({ graph }: BoardGraphCardProps) {
  const [scaleFactor, setScaleFactor] = useState(1);

  const vp = useMemo(() => {
    const base = graph.viewport ?? { xMin: -10, xMax: 10, yMin: -10, yMax: 10 };
    const cx = (base.xMin + base.xMax) / 2;
    const cy = (base.yMin + base.yMax) / 2;
    const halfW = ((base.xMax - base.xMin) / 2) * scaleFactor;
    const halfH = ((base.yMax - base.yMin) / 2) * scaleFactor;
    return {
      xMin: cx - halfW,
      xMax: cx + halfW,
      yMin: cy - halfH,
      yMax: cy + halfH,
    };
  }, [graph.viewport, scaleFactor]);

  const svgW = Math.max(280, graph.dimensions?.width ?? 360);
  const svgH = Math.max(200, (graph.dimensions?.height ?? 260) - 48);

  const toSvgX = (x: number) => ((x - vp.xMin) / (vp.xMax - vp.xMin)) * svgW;
  const toSvgY = (y: number) =>
    svgH - ((y - vp.yMin) / (vp.yMax - vp.yMin)) * svgH;

  const curvePaths = useMemo(() => {
    const samples = 240;
    return graph.equations.map((eq, idx) => {
      const fn = compileMathFn(eq);
      if (!fn) return { eq, color: PLOT_COLORS[idx % PLOT_COLORS.length], d: "" };
      const segments: string[] = [];
      let penDown = false;
      let prevY = 0;

      for (let i = 0; i <= samples; i++) {
        const x = vp.xMin + ((vp.xMax - vp.xMin) * i) / samples;
        let y: number;
        try {
          y = fn(x);
        } catch {
          penDown = false;
          continue;
        }
        if (!Number.isFinite(y) || Math.abs(y) > (vp.yMax - vp.yMin) * 8) {
          penDown = false;
          continue;
        }
        // Break vertical asymptotes (e.g. tan(x), 1/x)
        if (penDown && Math.abs(y - prevY) > (vp.yMax - vp.yMin) * 1.5) {
          penDown = false;
        }
        const sx = toSvgX(x);
        const sy = toSvgY(y);
        segments.push(`${penDown ? "L" : "M"} ${sx.toFixed(1)} ${sy.toFixed(1)}`);
        penDown = true;
        prevY = y;
      }

      return {
        eq,
        color: PLOT_COLORS[idx % PLOT_COLORS.length],
        d: segments.join(" "),
      };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [graph.equations, vp.xMin, vp.xMax, vp.yMin, vp.yMax, svgW, svgH]);

  // Compute nice grid step
  const rangeX = vp.xMax - vp.xMin;
  const rawStep = rangeX / 8;
  const step = Math.max(0.5, Math.pow(10, Math.floor(Math.log10(rawStep || 1))));
  const gridStep = rangeX / step > 14 ? step * 2 : step;

  const xTicks: number[] = [];
  for (
    let x = Math.ceil(vp.xMin / gridStep) * gridStep;
    x <= vp.xMax;
    x += gridStep
  ) {
    xTicks.push(Math.round(x * 100) / 100);
  }
  const yTicks: number[] = [];
  for (
    let y = Math.ceil(vp.yMin / gridStep) * gridStep;
    y <= vp.yMax;
    y += gridStep
  ) {
    yTicks.push(Math.round(y * 100) / 100);
  }

  const originX = toSvgX(0);
  const originY = toSvgY(0);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <div className="truncate font-mono text-xs font-semibold text-foreground">
          {graph.equations.join(" , ")}
        </div>
        <div className="flex shrink-0 items-center gap-0.5">
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            onClick={() => setScaleFactor((s) => Math.max(0.25, s * 0.75))}
            title="Zoom in graph"
            className="size-6"
          >
            <ZoomIn className="size-3.5" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            onClick={() => setScaleFactor((s) => Math.min(4, s * 1.33))}
            title="Zoom out graph"
            className="size-6"
          >
            <ZoomOut className="size-3.5" />
          </Button>
        </div>
      </div>

      <svg
        width="100%"
        viewBox={`0 0 ${svgW} ${svgH}`}
        className="overflow-hidden rounded-lg border border-border/60 bg-background"
      >
        {/* Coordinate grid */}
        {graph.showGrid ? (
          <g stroke="currentColor" strokeOpacity="0.1" strokeWidth="1">
            {xTicks.map((x) => {
              const sx = toSvgX(x);
              return <line key={`gx-${x}`} x1={sx} y1={0} x2={sx} y2={svgH} />;
            })}
            {yTicks.map((y) => {
              const sy = toSvgY(y);
              return <line key={`gy-${y}`} x1={0} y1={sy} x2={svgW} y2={sy} />;
            })}
          </g>
        ) : null}

        {/* X and Y axes */}
        <g stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.25">
          {originY >= 0 && originY <= svgH ? (
            <line x1={0} y1={originY} x2={svgW} y2={originY} />
          ) : null}
          {originX >= 0 && originX <= svgW ? (
            <line x1={originX} y1={0} x2={originX} y2={svgH} />
          ) : null}
        </g>

        {/* Axis tick labels */}
        <g fill="currentColor" fillOpacity="0.55" fontSize="9" fontFamily="monospace">
          {xTicks
            .filter((x) => x !== 0)
            .map((x) => (
              <text
                key={`tx-${x}`}
                x={toSvgX(x)}
                y={Math.min(svgH - 4, Math.max(12, originY + 12))}
                textAnchor="middle"
              >
                {x}
              </text>
            ))}
          {yTicks
            .filter((y) => y !== 0)
            .map((y) => (
              <text
                key={`ty-${y}`}
                x={Math.min(svgW - 14, Math.max(14, originX - 8))}
                y={toSvgY(y) + 3}
                textAnchor="end"
              >
                {y}
              </text>
            ))}
        </g>

        {/* Plotted curves */}
        {curvePaths.map((curve) =>
          curve.d ? (
            <path
              key={curve.eq}
              d={curve.d}
              fill="none"
              stroke={curve.color}
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          ) : null,
        )}

        {/* Key points: x-intercepts (emerald), y-intercept (amber), vertices (rose) */}
        {graph.keyPoints?.xIntercepts?.map((pt, i) => (
          <circle
            key={`xi-${i}`}
            cx={toSvgX(pt.x)}
            cy={toSvgY(pt.y)}
            r={3.5}
            fill="#10b981"
          >
            <title>{`x-intercept (${pt.x}, ${pt.y})`}</title>
          </circle>
        ))}

        {graph.keyPoints?.yIntercept ? (
          <circle
            cx={toSvgX(graph.keyPoints.yIntercept.x)}
            cy={toSvgY(graph.keyPoints.yIntercept.y)}
            r={3.5}
            fill="#f59e0b"
          >
            <title>{`y-intercept (${graph.keyPoints.yIntercept.x}, ${graph.keyPoints.yIntercept.y})`}</title>
          </circle>
        ) : null}

        {graph.keyPoints?.vertices?.map((pt, i) => (
          <circle
            key={`v-${i}`}
            cx={toSvgX(pt.x)}
            cy={toSvgY(pt.y)}
            r={4}
            fill="#f43f5e"
          >
            <title>{`Vertex (${pt.x}, ${pt.y})`}</title>
          </circle>
        ))}
      </svg>

      {/* Compact key-points summary */}
      {graph.keyPoints ? (
        <div className="flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-muted-foreground">
          {graph.keyPoints.xIntercepts && graph.keyPoints.xIntercepts.length > 0 ? (
            <span>
              <span className="font-medium text-emerald-500">x-int:</span>{" "}
              {graph.keyPoints.xIntercepts
                .map((p) => `(${p.x}, ${p.y})`)
                .join(", ")}
            </span>
          ) : null}
          {graph.keyPoints.yIntercept ? (
            <span>
              <span className="font-medium text-amber-500">y-int:</span> (
              {graph.keyPoints.yIntercept.x}, {graph.keyPoints.yIntercept.y})
            </span>
          ) : null}
          {graph.keyPoints.vertices && graph.keyPoints.vertices.length > 0 ? (
            <span>
              <span className="font-medium text-rose-500">vertex:</span>{" "}
              {graph.keyPoints.vertices
                .map((p) => `(${p.x}, ${p.y})`)
                .join(", ")}
            </span>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
