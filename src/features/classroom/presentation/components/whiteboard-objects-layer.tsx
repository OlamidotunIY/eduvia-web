import {
  ChevronRight,
  Grid,
  Minus,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type {
  GraphObject,
  MathExpressionObject,
  WhiteboardObject,
} from '@/shared/domain';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';

interface WhiteboardObjectsLayerProps {
  objects: WhiteboardObject[];
  isTeacher: boolean;
  onUpsertObject: (obj: WhiteboardObject) => void;
  onDeleteObject: (objectId: string) => void;
  onGraphSliderChange: (objectId: string, param: string, value: number) => void;
  onAskAiAboutObject?: (objectId: string) => void;
}

function evaluateExpression(
  expr: string,
  x: number,
  params: Record<string, number>,
): number | null {
  try {
    let normalized = expr
      .replace(/^y\s*=\s*/i, '')
      .replace(/\^/g, '**')
      .replace(/(\d)([a-zA-Z(])/g, '$1*$2')
      .replace(/([a-zA-Z)])(\d)/g, '$1*$2');

    for (const [k, v] of Object.entries(params)) {
      normalized = normalized.replace(
        new RegExp(`\\b${k}\\b`, 'g'),
        `(${v})`,
      );
    }

    const fn = new Function(
      'x',
      'Math',
      `const { sin, cos, tan, sqrt, abs, log, exp, pow, PI, E } = Math; return (${normalized});`,
    );
    const val = fn(x, Math) as number;
    return typeof val === 'number' && Number.isFinite(val) ? val : null;
  } catch {
    return null;
  }
}

function MathExpressionCard({
  item,
  isTeacher,
  onUpsert,
  onDelete,
  onAskAi,
}: {
  item: MathExpressionObject;
  isTeacher: boolean;
  onUpsert: (obj: WhiteboardObject) => void;
  onDelete: (id: string) => void;
  onAskAi?: (id: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draftLatex, setDraftLatex] = useState(item.latex);

  const steps = item.solutionSteps ?? [];
  const revealed =
    item.displayMode === 'full_working'
      ? steps.length
      : item.displayMode === 'step_reveal'
        ? Math.min(item.revealedStepCount ?? 1, steps.length)
        : 0;

  return (
    <div
      style={{ left: item.boundingBox.x, top: item.boundingBox.y }}
      className="pointer-events-auto absolute z-20 w-80 rounded-xl border bg-card/95 p-3.5 shadow-lg backdrop-blur-xs"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Badge variant="outline" className="text-[10px]">
            Math
          </Badge>
          {item.verifiedByTeacher && (
            <Badge className="text-[10px]">Verified</Badge>
          )}
        </div>
        {isTeacher && (
          <div className="flex items-center gap-1">
            {onAskAi && (
              <Button
                type="button"
                size="icon-xs"
                variant="ghost"
                title="Solve or plot with AI"
                onClick={() => onAskAi(item.id)}
              >
                <Sparkles className="size-3.5 text-primary" />
              </Button>
            )}
            <Button
              type="button"
              size="icon-xs"
              variant="ghost"
              title="Edit LaTeX"
              onClick={() => {
                setDraftLatex(item.latex);
                setEditing((v) => !v);
              }}
            >
              <Pencil className="size-3.5" />
            </Button>
            <Button
              type="button"
              size="icon-xs"
              variant="ghost"
              title="Remove"
              onClick={() => onDelete(item.id)}
            >
              <Trash2 className="size-3.5 text-destructive" />
            </Button>
          </div>
        )}
      </div>

      {editing ? (
        <div className="mt-2 flex items-center gap-1.5">
          <input
            value={draftLatex}
            onChange={(e) => setDraftLatex(e.target.value)}
            className="flex-1 rounded border bg-background px-2 py-1 font-mono text-xs"
          />
          <Button
            type="button"
            size="xs"
            onClick={() => {
              onUpsert({
                ...item,
                latex: draftLatex,
                verifiedByTeacher: true,
              });
              setEditing(false);
            }}
          >
            Save
          </Button>
        </div>
      ) : (
        <p className="mt-2 rounded-md bg-muted/50 px-2.5 py-1.5 font-mono text-sm font-semibold">
          {item.latex}
        </p>
      )}

      {isTeacher && steps.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {(['answer_only', 'full_working', 'step_reveal'] as const).map(
            (mode) => (
              <button
                key={mode}
                type="button"
                onClick={() =>
                  onUpsert({
                    ...item,
                    displayMode: mode,
                    revealedStepCount:
                      mode === 'step_reveal'
                        ? Math.max(1, item.revealedStepCount ?? 1)
                        : item.revealedStepCount,
                  })
                }
                className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
                  item.displayMode === mode
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted text-muted-foreground'
                }`}
              >
                {mode.replace('_', ' ')}
              </button>
            ),
          )}
        </div>
      )}

      {revealed > 0 && (
        <ol className="mt-2.5 space-y-1.5 border-t pt-2 text-xs">
          {steps.slice(0, revealed).map((step) => (
            <li key={step.stepNumber} className="space-y-0.5">
              <div className="font-mono font-medium">
                {step.stepNumber}. {step.expressionLatex}
              </div>
              {step.explanation && (
                <p className="text-[11px] text-muted-foreground">
                  {step.explanation}
                </p>
              )}
            </li>
          ))}
        </ol>
      )}

      {isTeacher &&
        item.displayMode === 'step_reveal' &&
        revealed < steps.length && (
          <Button
            type="button"
            size="xs"
            variant="outline"
            className="mt-2 w-full"
            onClick={() =>
              onUpsert({
                ...item,
                revealedStepCount: revealed + 1,
              })
            }
          >
            Next Step <ChevronRight className="ml-1 size-3.5" />
          </Button>
        )}

      {item.finalAnswerLatex &&
        (item.displayMode === 'answer_only' || revealed >= steps.length) && (
          <div className="mt-2 rounded-md border border-primary/30 bg-primary/5 px-2.5 py-1.5 font-mono text-xs font-semibold text-primary">
            Answer: {item.finalAnswerLatex}
          </div>
        )}
    </div>
  );
}

function InteractiveGraphCard({
  item,
  isTeacher,
  onUpsert,
  onDelete,
  onSliderChange,
}: {
  item: GraphObject;
  isTeacher: boolean;
  onUpsert: (obj: WhiteboardObject) => void;
  onDelete: (id: string) => void;
  onSliderChange: (objectId: string, param: string, value: number) => void;
}) {
  const sliderValues = useMemo(() => {
    const out: Record<string, number> = {};
    for (const [k, s] of Object.entries(item.sliders ?? {})) {
      out[k] = s.value;
    }
    return out;
  }, [item.sliders]);

  const w = item.dimensions?.width || 340;
  const h = item.dimensions?.height || 240;
  const { xMin, xMax, yMin, yMax } = item.viewport;

  const toSvgX = (x: number) => ((x - xMin) / (xMax - xMin)) * w;
  const toSvgY = (y: number) => h - ((y - yMin) / (yMax - yMin)) * h;

  const paths = useMemo(() => {
    return item.equations.map((eq) => {
      const samples = 120;
      const pts: string[] = [];
      for (let i = 0; i <= samples; i++) {
        const x = xMin + (i / samples) * (xMax - xMin);
        const y = evaluateExpression(eq, x, sliderValues);
        if (y === null || y < yMin - 20 || y > yMax + 20) continue;
        const sx = toSvgX(x).toFixed(1);
        const sy = toSvgY(y).toFixed(1);
        pts.push(`${pts.length === 0 ? 'M' : 'L'}${sx},${sy}`);
      }
      return pts.join(' ');
    });
  }, [h, item.equations, sliderValues, w, xMax, xMin, yMax, yMin]);

  const zoom = (factor: number) => {
    const cx = (xMin + xMax) / 2;
    const cy = (yMin + yMax) / 2;
    const hw = ((xMax - xMin) / 2) * factor;
    const hh = ((yMax - yMin) / 2) * factor;
    onUpsert({
      ...item,
      viewport: {
        xMin: cx - hw,
        xMax: cx + hw,
        yMin: cy - hh,
        yMax: cy + hh,
      },
    });
  };

  return (
    <div
      style={{ left: item.position.x, top: item.position.y }}
      className="pointer-events-auto absolute z-20 rounded-xl border bg-card/95 p-3 shadow-lg backdrop-blur-xs"
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="truncate font-mono text-xs font-semibold">
          {item.equations.join(' ; ')}
        </span>
        {isTeacher && (
          <div className="flex items-center gap-1">
            <Button
              type="button"
              size="icon-xs"
              variant="ghost"
              title="Toggle grid"
              onClick={() => onUpsert({ ...item, showGrid: !item.showGrid })}
            >
              <Grid className="size-3.5" />
            </Button>
            <Button
              type="button"
              size="icon-xs"
              variant="ghost"
              title="Zoom in"
              onClick={() => zoom(0.75)}
            >
              <Plus className="size-3.5" />
            </Button>
            <Button
              type="button"
              size="icon-xs"
              variant="ghost"
              title="Zoom out"
              onClick={() => zoom(1.35)}
            >
              <Minus className="size-3.5" />
            </Button>
            <Button
              type="button"
              size="icon-xs"
              variant="ghost"
              title="Remove graph"
              onClick={() => onDelete(item.id)}
            >
              <Trash2 className="size-3.5 text-destructive" />
            </Button>
          </div>
        )}
      </div>

      <svg
        width={w}
        height={h}
        viewBox={`0 0 ${w} ${h}`}
        className="rounded-lg border bg-background"
      >
        {item.showGrid &&
          Array.from({ length: 9 }).map((_, idx) => {
            const gx = ((idx + 1) / 10) * w;
            const gy = ((idx + 1) / 10) * h;
            return (
              <g key={idx} stroke="currentColor" strokeOpacity={0.08}>
                <line x1={gx} y1={0} x2={gx} y2={h} />
                <line x1={0} y1={gy} x2={w} y2={gy} />
              </g>
            );
          })}

        {yMin <= 0 && yMax >= 0 && (
          <line
            x1={0}
            y1={toSvgY(0)}
            x2={w}
            y2={toSvgY(0)}
            stroke="currentColor"
            strokeOpacity={0.35}
          />
        )}
        {xMin <= 0 && xMax >= 0 && (
          <line
            x1={toSvgX(0)}
            y1={0}
            x2={toSvgX(0)}
            y2={h}
            stroke="currentColor"
            strokeOpacity={0.35}
          />
        )}

        {paths.map((d, idx) => (
          <path
            key={idx}
            d={d}
            fill="none"
            stroke="#10b981"
            strokeWidth={2.2}
          />
        ))}

        {item.keyPoints?.vertices?.map((pt, idx) => (
          <circle
            key={`v-${idx}`}
            cx={toSvgX(pt.x)}
            cy={toSvgY(pt.y)}
            r={4}
            fill="#f59e0b"
          />
        ))}
        {item.keyPoints?.xIntercepts?.map((pt, idx) => (
          <circle
            key={`xi-${idx}`}
            cx={toSvgX(pt.x)}
            cy={toSvgY(pt.y)}
            r={3.5}
            fill="#3b82f6"
          />
        ))}
      </svg>

      {item.sliders && Object.keys(item.sliders).length > 0 && (
        <div className="mt-2.5 space-y-1.5">
          {Object.entries(item.sliders).map(([param, slider]) => (
            <label
              key={param}
              className="flex items-center gap-2 text-xs font-medium"
            >
              <span className="w-8 font-mono">
                {param}={slider.value}
              </span>
              <input
                type="range"
                min={slider.min}
                max={slider.max}
                step={slider.step}
                value={slider.value}
                disabled={!isTeacher}
                onChange={(e) =>
                  onSliderChange(item.id, param, Number(e.target.value))
                }
                className="flex-1 accent-primary"
              />
            </label>
          ))}
        </div>
      )}
    </div>
  );
}

export function WhiteboardObjectsLayer({
  objects,
  isTeacher,
  onUpsertObject,
  onDeleteObject,
  onGraphSliderChange,
  onAskAiAboutObject,
}: WhiteboardObjectsLayerProps) {
  const mathAndGraphObjects = objects.filter(
    (obj): obj is MathExpressionObject | GraphObject =>
      obj.type === 'math_expression' || obj.type === 'graph',
  );

  if (mathAndGraphObjects.length === 0) return null;

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {mathAndGraphObjects.map((obj) =>
        obj.type === 'math_expression' ? (
          <MathExpressionCard
            key={obj.id}
            item={obj}
            isTeacher={isTeacher}
            onUpsert={onUpsertObject}
            onDelete={onDeleteObject}
            onAskAi={onAskAiAboutObject}
          />
        ) : (
          <InteractiveGraphCard
            key={obj.id}
            item={obj}
            isTeacher={isTeacher}
            onUpsert={onUpsertObject}
            onDelete={onDeleteObject}
            onSliderChange={onGraphSliderChange}
          />
        ),
      )}
    </div>
  );
}
