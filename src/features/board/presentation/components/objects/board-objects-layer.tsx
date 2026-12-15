import { ExternalLink, FileText, GripHorizontal, Pin, PinOff, Trash2 } from "lucide-react";
import { useState } from "react";
import type { BoardSurfaceStyle, WhiteboardObject } from "@/shared/domain";
import { Button } from "@/shared/ui/button";
import { BoardCodeBlockCard } from "./board-code-block-card";
import { BoardGraphCard } from "./board-graph-card";

interface BoardObjectsLayerProps {
  objects: WhiteboardObject[];
  canEdit: boolean;
  surfaceStyle?: BoardSurfaceStyle;
  onUpdateObject?: (object: WhiteboardObject) => void;
  onDeleteObject?: (objectId: string) => void;
}

interface ObjectBoxOverride {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Unified world-space overlay for sticky notes, math step-by-step cards, and interactive graphs.
 * Mounted inside BoardCanvasStage's viewport-transformed layer so coordinates
 * always stay 1:1 aligned with canvas ink at every zoom/pan level.
 */
export function BoardObjectsLayer({
  objects,
  canEdit,
  surfaceStyle = "whiteboard",
  onUpdateObject,
  onDeleteObject,
}: BoardObjectsLayerProps) {
  const [boxOverrides, setBoxOverrides] = useState<
    Record<string, ObjectBoxOverride>
  >({});

  if (!objects.length) return null;

  const commitGeometry = (obj: WhiteboardObject, finalBox: ObjectBoxOverride) => {
    if (!onUpdateObject) return;
    if (obj.type === "graph" || obj.type === "media" || obj.type === "code_runner") {
      onUpdateObject({
        ...obj,
        position: { x: finalBox.x, y: finalBox.y },
        dimensions: { width: finalBox.width, height: finalBox.height },
      });
    } else if (obj.type === "text") {
      onUpdateObject({
        ...obj,
        position: { x: finalBox.x, y: finalBox.y },
        dimensions: {
          width: finalBox.width,
          height: finalBox.height || obj.dimensions.height,
        },
      });
    } else if (obj.type === "math_expression") {
      onUpdateObject({
        ...obj,
        boundingBox: {
          ...obj.boundingBox,
          x: finalBox.x,
          y: finalBox.y,
          width: finalBox.width,
        },
      });
    }
  };

  const startDragMove = (
    e: React.PointerEvent,
    obj: WhiteboardObject,
    initBox: ObjectBoxOverride,
  ) => {
    e.stopPropagation();
    e.preventDefault();
    const startX = e.clientX;
    const startY = e.clientY;
    const parentEl = (e.currentTarget as HTMLElement).closest(
      "[data-board-world-layer]",
    ) as HTMLElement | null;
    const scale = parentEl
      ? parentEl.getBoundingClientRect().width /
          (parentEl.offsetWidth || 1) || 1
      : 1;

    let latestBox = initBox;

    const onMove = (ev: PointerEvent) => {
      const dx = (ev.clientX - startX) / scale;
      const dy = (ev.clientY - startY) / scale;
      latestBox = {
        ...initBox,
        x: Math.round(initBox.x + dx),
        y: Math.round(initBox.y + dy),
      };
      setBoxOverrides((prev) => ({
        ...prev,
        [obj.id]: latestBox,
      }));
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      commitGeometry(obj, latestBox);
      setBoxOverrides((prev) => {
        const next = { ...prev };
        delete next[obj.id];
        return next;
      });
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const startResize = (
    e: React.PointerEvent,
    obj: WhiteboardObject,
    initBox: ObjectBoxOverride,
  ) => {
    e.stopPropagation();
    e.preventDefault();
    const startX = e.clientX;
    const startY = e.clientY;
    const parentEl = (e.currentTarget as HTMLElement).closest(
      "[data-board-world-layer]",
    ) as HTMLElement | null;
    const scale = parentEl
      ? parentEl.getBoundingClientRect().width /
          (parentEl.offsetWidth || 1) || 1
      : 1;

    let latestBox = initBox;

    const onMove = (ev: PointerEvent) => {
      const dx = (ev.clientX - startX) / scale;
      const dy = (ev.clientY - startY) / scale;
      const minW = obj.type === "graph" ? 460 : 260;
      const minH =
        obj.type === "graph" ? 340 : obj.type === "code_runner" ? 140 : 180;
      latestBox = {
        ...initBox,
        width: Math.round(Math.max(minW, Math.min(980, initBox.width + dx))),
        height: Math.round(Math.max(minH, Math.min(740, initBox.height + dy))),
      };
      setBoxOverrides((prev) => ({
        ...prev,
        [obj.id]: latestBox,
      }));
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      commitGeometry(obj, latestBox);
      setBoxOverrides((prev) => {
        const next = { ...prev };
        delete next[obj.id];
        return next;
      });
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  return (
    <>
      {objects.map((obj) => {
        const isPinned =
          (obj.type === "graph" ||
            obj.type === "media" ||
            obj.type === "code_runner") &&
          Boolean(obj.pinned);
        const baseX =
          obj.type === "graph" ||
          obj.type === "text" ||
          obj.type === "media" ||
          obj.type === "code_runner"
            ? obj.position.x
            : obj.type === "math_expression"
              ? obj.boundingBox.x
              : 80;
        const baseY =
          obj.type === "graph" ||
          obj.type === "text" ||
          obj.type === "media" ||
          obj.type === "code_runner"
            ? obj.position.y
            : obj.type === "math_expression"
              ? obj.boundingBox.y
              : 80;
        const baseWidth =
          obj.type === "graph"
            ? Math.max(620, obj.dimensions.width)
            : obj.type === "code_runner"
              ? Math.max(480, obj.dimensions.width)
              : obj.type === "media"
                ? Math.max(320, obj.dimensions.width)
                : obj.type === "text"
                  ? Math.max(200, obj.dimensions.width)
                  : obj.type === "math_expression"
                    ? Math.max(280, obj.boundingBox.width)
                    : 240;
        const baseHeight =
          obj.type === "graph"
            ? Math.max(460, obj.dimensions.height)
            : obj.type === "code_runner"
              ? Math.max(180, obj.dimensions.height)
              : obj.type === "media"
                ? Math.max(240, obj.dimensions.height)
                : 0;

        const box: ObjectBoxOverride = boxOverrides[obj.id] ?? {
          x: baseX,
          y: baseY,
          width: baseWidth,
          height: baseHeight,
        };
        const isCodeCell = obj.type === "code_runner";

        return (
          <div
            key={obj.id}
            style={{ left: box.x, top: box.y, width: box.width }}
            onPointerDown={(e) => e.stopPropagation()}
            className={
              isCodeCell
                ? "pointer-events-auto group absolute"
                : isPinned
                  ? "pointer-events-auto group absolute rounded-xl border border-primary/50 bg-background/96 p-3 shadow-xl ring-1 ring-primary/20 backdrop-blur-md"
                  : "pointer-events-auto group absolute rounded-xl border border-border/80 bg-background/96 p-3 shadow-xl backdrop-blur-md"
            }
          >
            {/* Pinned badge OR drag handle to reposition card anywhere on the board */}
            {isPinned ? (
              <div
                title="Pinned in place on this board"
                className="absolute -top-2.5 left-3 z-10 inline-flex items-center gap-1 rounded-full border border-primary/40 bg-background px-2 py-0.5 text-[10px] font-medium text-primary shadow-sm"
              >
                <Pin className="size-2.5" />
                <span>Pinned</span>
              </div>
            ) : canEdit ? (
              <div
                onPointerDown={(e) => startDragMove(e, obj, box)}
                title="Drag to move"
                className="absolute -top-2.5 left-1/2 z-10 flex h-5 w-10 -translate-x-1/2 cursor-grab items-center justify-center rounded-full border border-border/80 bg-background text-muted-foreground opacity-0 shadow-sm transition-opacity active:cursor-grabbing group-hover:opacity-100"
              >
                <GripHorizontal className="size-3" />
              </div>
            ) : null}

            {canEdit && onDeleteObject && !isPinned ? (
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
              <>
                <BoardGraphCard
                  graph={obj}
                  width={box.width}
                  height={box.height}
                  canEdit={canEdit}
                  onUpdateGraph={(patch) =>
                    onUpdateObject?.({ ...obj, ...patch })
                  }
                />
                {canEdit && !isPinned ? (
                  <div
                    onPointerDown={(e) => startResize(e, obj, box)}
                    title="Drag to resize graph"
                    className="absolute right-0.5 bottom-0.5 z-10 flex size-4 cursor-nwse-resize items-end justify-end rounded-br-lg p-0.5 text-muted-foreground/70 hover:text-foreground"
                  >
                    <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                      <path
                        d="M9 1L1 9M9 5L5 9"
                        stroke="currentColor"
                        strokeWidth="1.4"
                        strokeLinecap="round"
                      />
                    </svg>
                  </div>
                ) : null}
              </>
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
            ) : obj.type === "code_runner" ? (
              <BoardCodeBlockCard
                block={obj}
                height={box.height}
                canEdit={canEdit}
                isDarkSurface={surfaceStyle === "blackboard"}
                onUpdate={(patch) => onUpdateObject?.({ ...obj, ...patch })}
                resizeHandle={
                  canEdit && !isPinned ? (
                    <div
                      onPointerDown={(e) => startResize(e, obj, box)}
                      title="Drag to resize code cell"
                      className="absolute right-0.5 bottom-0.5 z-10 flex size-4 cursor-nwse-resize items-end justify-end rounded-br-lg p-0.5 text-zinc-500 hover:text-zinc-200"
                    >
                      <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                        <path
                          d="M9 1L1 9M9 5L5 9"
                          stroke="currentColor"
                          strokeWidth="1.4"
                          strokeLinecap="round"
                        />
                      </svg>
                    </div>
                  ) : null
                }
              />
            ) : obj.type === "media" ? (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="inline-flex min-w-0 items-center gap-1.5 truncate font-medium text-foreground">
                    <FileText className="size-3.5 shrink-0 text-primary" />
                    <span className="truncate">{obj.filename}</span>
                  </span>
                  <div className="flex shrink-0 items-center gap-0.5">
                    {canEdit && onUpdateObject ? (
                      <Button
                        type="button"
                        variant={obj.pinned ? "secondary" : "ghost"}
                        size="icon-xs"
                        onClick={() =>
                          onUpdateObject({ ...obj, pinned: !obj.pinned })
                        }
                        title={obj.pinned ? "Unpin" : "Pin to board"}
                        className="size-6"
                      >
                        {obj.pinned ? (
                          <PinOff className="size-3" />
                        ) : (
                          <Pin className="size-3" />
                        )}
                      </Button>
                    ) : null}
                    <a
                      href={obj.url}
                      target="_blank"
                      rel="noreferrer"
                      title="Open in new tab"
                      className="grid size-6 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
                    >
                      <ExternalLink className="size-3" />
                    </a>
                  </div>
                </div>
                {obj.mediaKind === "image" ? (
                  <img
                    src={obj.url}
                    alt={obj.filename}
                    style={{ maxHeight: Math.max(180, box.height - 44) }}
                    className="w-full rounded-lg object-contain bg-muted/20"
                  />
                ) : (
                  <iframe
                    src={obj.url}
                    title={obj.filename}
                    style={{ height: Math.max(260, box.height - 44) }}
                    className="w-full rounded-lg border border-border/60 bg-background"
                  />
                )}
                {canEdit && !isPinned ? (
                  <div
                    onPointerDown={(e) => startResize(e, obj, box)}
                    title="Drag to resize"
                    className="absolute right-0.5 bottom-0.5 z-10 flex size-4 cursor-nwse-resize items-end justify-end rounded-br-lg p-0.5 text-muted-foreground/70 hover:text-foreground"
                  >
                    <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                      <path
                        d="M9 1L1 9M9 5L5 9"
                        stroke="currentColor"
                        strokeWidth="1.4"
                        strokeLinecap="round"
                      />
                    </svg>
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
