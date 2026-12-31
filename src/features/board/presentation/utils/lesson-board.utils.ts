/**
 * Purpose: Pure helper utilities for LessonBoardPage state caching, single-graph merging, and workspace key normalization.
 * Responsibilities: Reads/writes cached board objects, enforces single GraphObject per board, reads stroke workspaceKey tags, and normalizes board UI modes.
 * Non-responsibilities: Does not render React UI, call APIs, or manage WebSocket subscriptions.
 * Collaborators: lesson-board.page.tsx.
 */
import type { BoardCanvasStroke, WhiteboardObject } from "@/shared/domain";
import type { BoardUiMode } from "../../application";

export function readCachedBoardObjects(boardId: string): WhiteboardObject[] {
  try {
    const raw = window.localStorage.getItem(`eduvia.board.objects.${boardId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as WhiteboardObject[]) : [];
  } catch {
    return [];
  }
}

export function writeCachedBoardObjects(
  boardId: string,
  objs: WhiteboardObject[],
): void {
  try {
    window.localStorage.setItem(
      `eduvia.board.objects.${boardId}`,
      JSON.stringify(objs),
    );
  } catch {
    // ignore storage quota errors
  }
}

/**
 * Enforce a single GraphObject instance per board:
 * - If a new GraphObject is plotted while one already exists, merge its equations into the existing graph
 *   and keep the existing graph's position, dimensions, and pinned state intact.
 * - If updating the same object by id, replace it in place.
 */
export function mergeUpsertBoardObject(
  prev: WhiteboardObject[],
  incoming: WhiteboardObject,
): { nextObjects: WhiteboardObject[]; emitted: WhiteboardObject } {
  if (incoming.type === "graph") {
    const existingGraph = prev.find((o) => o.type === "graph");
    if (existingGraph && existingGraph.type === "graph") {
      if (existingGraph.id === incoming.id) {
        return {
          nextObjects: prev.map((o) => (o.id === incoming.id ? incoming : o)),
          emitted: incoming,
        };
      }
      const existingSet = new Set(
        existingGraph.equations.map((eq) => eq.trim().toLowerCase()),
      );
      const mergedEquations = [...existingGraph.equations];
      for (const eq of incoming.equations) {
        const trimmed = eq.trim();
        if (trimmed && !existingSet.has(trimmed.toLowerCase())) {
          mergedEquations.push(trimmed);
          existingSet.add(trimmed.toLowerCase());
        }
      }
      const mergedGraph: WhiteboardObject = {
        ...existingGraph,
        equations: mergedEquations,
      };
      return {
        nextObjects: prev.map((o) =>
          o.id === existingGraph.id ? mergedGraph : o,
        ),
        emitted: mergedGraph,
      };
    }
  }

  const exists = prev.some((o) => o.id === incoming.id);
  return {
    nextObjects: exists
      ? prev.map((o) => (o.id === incoming.id ? incoming : o))
      : [...prev, incoming],
    emitted: incoming,
  };
}

export interface TaggedStroke extends BoardCanvasStroke {
  workspaceKey?: string;
}

export function getStrokeWorkspaceKey(stroke: BoardCanvasStroke): string {
  return (stroke as TaggedStroke).workspaceKey ?? "shared";
}

export function normalizeUiMode(rawMode?: string): BoardUiMode {
  if (rawMode === "classwork") return "classwork";
  if (rawMode === "assignment") return "assignment";
  return "teach";
}
