import { Trash2 } from "lucide-react";
import type { WhiteboardObject } from "@/shared/domain";
import { Button } from "@/shared/ui/button";
import { BoardGraphCard } from "./board-graph-card";

interface BoardObjectsLayerProps {
  objects: WhiteboardObject[];
  canEdit: boolean;
  onDeleteObject?: (objectId: string) => void;
}

/**
 * Unified world-space overlay for sticky notes, math step-by-step cards, and interactive graphs.
 * Mounted inside BoardCanvasStage's viewport-transformed layer so coordinates
 * always stay 1:1 aligned with canvas ink at every zoom/pan level.
 */
export function BoardObjectsLayer({
  objects,
  canEdit,
  onDeleteObject,
}: BoardObjectsLayerProps) {
  if (!objects.length) return null;

  return (
    <>
      {objects.map((obj) => {
        const x =
          obj.type === "graph" || obj.type === "text"
            ? obj.position.x
            : obj.type === "math_expression"
              ? obj.boundingBox.x
              : 80;
        const y =
          obj.type === "graph" || obj.type === "text"
            ? obj.position.y
            : obj.type === "math_expression"
              ? obj.boundingBox.y
              : 80;
        const width =
          obj.type === "graph"
            ? Math.max(320, obj.dimensions.width)
            : obj.type === "text"
              ? Math.max(200, obj.dimensions.width)
              : obj.type === "math_expression"
                ? Math.max(260, obj.boundingBox.width)
                : 240;

        return (
          <div
            key={obj.id}
            style={{ left: x, top: y, width }}
            className="pointer-events-auto group absolute rounded-xl border border-border/80 bg-background/96 p-3 shadow-lg backdrop-blur-md"
          >
            {canEdit && onDeleteObject ? (
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                onClick={() => onDeleteObject(obj.id)}
                aria-label="Remove board object"
                className="absolute -top-2.5 -right-2.5 z-10 size-6 rounded-full border border-border bg-background opacity-0 transition-opacity group-hover:opacity-100 text-destructive"
              >
                <Trash2 className="size-3" />
              </Button>
            ) : null}

            {obj.type === "graph" ? (
              <BoardGraphCard graph={obj} />
            ) : obj.type === "math_expression" ? (
              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2 border-b border-border/60 pb-1.5">
                  <code className="font-mono font-semibold text-foreground">
                    {obj.latex}
                  </code>
                </div>

                {obj.solutionSteps && obj.solutionSteps.length > 0 ? (
                  <ol className="space-y-1.5">
                    {obj.solutionSteps.map((step) => (
                      <li
                        key={step.stepNumber}
                        className="rounded-lg bg-muted/40 px-2 py-1"
                      >
                        <div className="font-mono text-foreground">
                          {step.stepNumber}. {step.expressionLatex}
                        </div>
                        {step.ruleApplied ? (
                          <div className="text-[10px] text-muted-foreground">
                            {step.ruleApplied}
                          </div>
                        ) : null}
                      </li>
                    ))}
                  </ol>
                ) : null}

                {obj.finalAnswerLatex ? (
                  <div className="rounded-lg border border-primary/30 bg-primary/10 px-2.5 py-1.5 font-mono font-semibold text-primary">
                    = {obj.finalAnswerLatex}
                  </div>
                ) : null}
              </div>
            ) : obj.type === "text" ? (
              <p className="whitespace-pre-wrap text-xs text-foreground">
                {obj.content}
              </p>
            ) : (
              <div className="text-xs text-muted-foreground capitalize">
                {obj.type}
              </div>
            )}
          </div>
        );
      })}
    </>
  );
}
