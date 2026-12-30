import { ArrowUpRight, Code2, LineChart, PenLine } from "lucide-react";
import { useEffect, useMemo, useRef } from "react";
import type {
  BoardCanvasStroke,
  BoardSurfaceStyle,
  ClassroomStudent,
  WhiteboardObject,
} from "@/shared/domain";
import { Avatar, AvatarFallback, AvatarImage } from "@/shared/ui/avatar";
import { Badge } from "@/shared/ui/badge";
import {
  computeAllBounds,
  renderStroke,
  renderSurfaceBackground,
} from "../../../application/engine-switch";

interface TaggedStroke extends BoardCanvasStroke {
  workspaceKey?: string;
}

function getStrokeWorkspaceKey(stroke: BoardCanvasStroke): string {
  return (stroke as TaggedStroke).workspaceKey ?? "shared";
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "S";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
}

interface BoardThumbnailCanvasProps {
  strokes: BoardCanvasStroke[];
  surfaceStyle: BoardSurfaceStyle;
}

function BoardThumbnailCanvas({
  strokes,
  surfaceStyle,
}: BoardThumbnailCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const width = 420;
    const height = 240;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const isDarkSurface = surfaceStyle === "blackboard";
    renderSurfaceBackground(
      ctx,
      width,
      height,
      { panX: 0, panY: 0, zoom: 0.6 },
      surfaceStyle,
      isDarkSurface,
    );

    if (strokes.length === 0) return;

    const bounds = computeAllBounds(strokes);
    if (!bounds) return;

    const pad = 24;
    const contentW = Math.max(80, bounds.maxX - bounds.minX + pad * 2);
    const contentH = Math.max(80, bounds.maxY - bounds.minY + pad * 2);
    const scale = Math.min(width / contentW, height / contentH, 1.25);

    const drawW = contentW * scale;
    const drawH = contentH * scale;
    const offsetX = (width - drawW) / 2;
    const offsetY = (height - drawH) / 2;

    ctx.save();
    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);
    ctx.translate(-(bounds.minX - pad), -(bounds.minY - pad));
    for (const stroke of strokes) {
      renderStroke(ctx, stroke, isDarkSurface, false, surfaceStyle);
    }
    ctx.restore();
  }, [strokes, surfaceStyle]);

  return (
    <canvas
      ref={canvasRef}
      className="h-full w-full object-cover"
    />
  );
}

interface StudentBoardsGridProps {
  mode: "classwork" | "assignment";
  students: ClassroomStudent[];
  allStrokes: BoardCanvasStroke[];
  allObjects: WhiteboardObject[];
  surfaceStyle: BoardSurfaceStyle;
  onSelectStudent: (studentId: string) => void;
}

/**
 * Classroom-wide grid overview shown to teachers/managers when entering Classwork or Assignment mode.
 * Clicking any student's board card expands that student's board full screen.
 */
export function StudentBoardsGrid({
  mode,
  students,
  allStrokes,
  allObjects,
  surfaceStyle,
  onSelectStudent,
}: StudentBoardsGridProps) {
  const modeLabel = mode === "classwork" ? "Classwork" : "Assignment";

  const strokesByWorkspace = useMemo(() => {
    const map = new Map<string, BoardCanvasStroke[]>();
    for (const stroke of allStrokes) {
      const key = getStrokeWorkspaceKey(stroke);
      const bucket = map.get(key);
      if (bucket) bucket.push(stroke);
      else map.set(key, [stroke]);
    }
    return map;
  }, [allStrokes]);

  const codeBlocksByWorkspace = useMemo(() => {
    const map = new Map<string, number>();
    for (const obj of allObjects) {
      if (obj.type !== "code_runner" || !obj.workspaceKey) continue;
      map.set(obj.workspaceKey, (map.get(obj.workspaceKey) ?? 0) + 1);
    }
    return map;
  }, [allObjects]);

  const sharedGraphCount = useMemo(
    () => allObjects.filter((o) => o.type === "graph").length,
    [allObjects],
  );

  return (
    <div className="h-full min-h-0 w-full overflow-y-auto bg-background/96 px-6 pt-6 pb-24">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-semibold tracking-tight text-foreground">
                Student {modeLabel} Boards
              </h2>
              <Badge variant="secondary" className="text-xs font-medium">
                {students.length} student{students.length === 1 ? "" : "s"}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              Click any student&apos;s board card to open their {modeLabel.toLowerCase()} canvas full screen.
            </p>
          </div>
        </div>

        {students.length === 0 ? (
          <div className="flex min-h-64 flex-col items-center justify-center rounded-2xl bg-card/70 px-6 py-12 text-center">
            <PenLine className="mb-2 size-6 text-muted-foreground/60" />
            <p className="text-sm font-medium text-foreground">
              No active students enrolled yet
            </p>
            <p className="mt-1 max-w-sm text-xs text-muted-foreground">
              Enrolled students will automatically appear here with their own isolated {modeLabel.toLowerCase()} board.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {students.map((enrollment) => {
              const workspaceKey = `${mode}:${enrollment.studentId}`;
              const studentStrokes = strokesByWorkspace.get(workspaceKey) ?? [];
              const codeCount = codeBlocksByWorkspace.get(workspaceKey) ?? 0;
              const hasActivity = studentStrokes.length > 0 || codeCount > 0;
              const name = enrollment.getDisplayName();

              return (
                <button
                  key={enrollment.studentId}
                  type="button"
                  onClick={() => onSelectStudent(enrollment.studentId)}
                  className="group flex flex-col overflow-hidden rounded-2xl bg-card/85 p-3 text-left shadow-sm ring-1 ring-border/40 transition-all hover:bg-card hover:shadow-md hover:ring-primary/50 cursor-pointer"
                >
                  {/* Live Board Canvas Preview */}
                  <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl ring-1 ring-border/40">
                    <BoardThumbnailCanvas
                      strokes={studentStrokes}
                      surfaceStyle={surfaceStyle}
                    />

                    {!hasActivity ? (
                      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                        <span className="rounded-full bg-background/85 px-2.5 py-1 text-[11px] font-medium text-muted-foreground shadow-xs backdrop-blur-xs">
                          Blank board
                        </span>
                      </div>
                    ) : null}

                    {/* Quick object indicators */}
                    {(codeCount > 0 || sharedGraphCount > 0) && (
                      <div className="pointer-events-none absolute top-2 right-2 flex items-center gap-1">
                        {codeCount > 0 ? (
                          <span className="inline-flex items-center gap-1 rounded-md bg-background/90 px-1.5 py-0.5 text-[10px] font-medium text-foreground shadow-xs">
                            <Code2 className="size-2.5 text-primary" />
                            {codeCount}
                          </span>
                        ) : null}
                        {sharedGraphCount > 0 ? (
                          <span className="inline-flex items-center gap-1 rounded-md bg-background/90 px-1.5 py-0.5 text-[10px] font-medium text-foreground shadow-xs">
                            <LineChart className="size-2.5 text-primary" />
                          </span>
                        ) : null}
                      </div>
                    )}

                    <div className="pointer-events-none absolute right-2 bottom-2 inline-flex items-center gap-1 rounded-full bg-primary px-2.5 py-1 text-[11px] font-medium text-primary-foreground opacity-0 shadow-sm transition-opacity group-hover:opacity-100">
                      <span>Open</span>
                      <ArrowUpRight className="size-3" />
                    </div>
                  </div>

                  {/* Student Footer Info */}
                  <div className="mt-3 flex items-center justify-between gap-2.5 px-0.5">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <Avatar size="sm">
                        <AvatarImage
                          src={enrollment.learner?.image ?? undefined}
                          alt={name}
                        />
                        <AvatarFallback>{getInitials(name)}</AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-foreground">
                          {name}
                        </p>
                        {enrollment.learner?.email ? (
                          <p className="truncate text-[11px] text-muted-foreground">
                            {enrollment.learner.email}
                          </p>
                        ) : null}
                      </div>
                    </div>

                    <Badge
                      variant={hasActivity ? "default" : "outline"}
                      className="shrink-0 text-[10px]"
                    >
                      {hasActivity
                        ? `${studentStrokes.length + codeCount} item${studentStrokes.length + codeCount === 1 ? "" : "s"}`
                        : "Empty"}
                    </Badge>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
