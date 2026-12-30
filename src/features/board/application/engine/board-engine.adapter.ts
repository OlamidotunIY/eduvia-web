/**
 * Purpose:
 *   Thin Web adapter delegating pure board computation to the published
 *   `@olamidotun/eduvia-board-engine` WASM npm package.
 *
 * Responsibilities:
 *   - Lazily initialize and cache the singleton WASM module once per browser session.
 *   - Provide strongly typed helper methods that marshal Eduvia Web domain types to/from JSON.
 *
 * Non-responsibilities:
 *   - Contains zero duplicated geometry, ink, handwriting, math, or recognition algorithms.
 *   - Does not render Canvas2D pixels or mutate React/Zustand stores.
 *
 * Collaborators:
 *   - `@olamidotun/eduvia-board-engine` (published from `eduvia-board-engine`).
 *   - `lesson-board.page.tsx` calls `preloadBoardEngine()` on mount.
 */
import {
  initBoardEngine,
  type BoardEngineModule,
  type BoardSurfaceStyle as EngineSurfaceStyle,
} from "@olamidotun/eduvia-board-engine";
import type { BoardCanvasStroke, BoardSurfaceStyle } from "@/shared/domain";
import { getActiveBoardEngineMode } from "../engine-shared/engine-mode";
import type { ViewportState } from "./viewport-transform";

let cachedEngine: BoardEngineModule | null = null;
let loadingPromise: Promise<BoardEngineModule> | null = null;

function isRustActive(): boolean {
  return getActiveBoardEngineMode() === "rust" && cachedEngine !== null;
}

function toEngineSurface(surface: BoardSurfaceStyle): EngineSurfaceStyle {
  if (
    surface === "blackboard" ||
    surface === "grid" ||
    surface === "notebook"
  ) {
    return surface;
  }
  return "whiteboard";
}

/**
 * Starts loading the WASM engine in the background and caches the resolved instance.
 */
export function preloadBoardEngine(): Promise<BoardEngineModule> {
  if (cachedEngine) return Promise.resolve(cachedEngine);
  if (!loadingPromise) {
    loadingPromise = initBoardEngine()
      .then((mod) => {
        cachedEngine = mod;
        return mod;
      })
      .catch((err) => {
        loadingPromise = null;
        throw err;
      });
  }
  return loadingPromise;
}

/**
 * Returns the initialized WASM engine synchronously, or `null` if still loading.
 */
export function getBoardEngine(): BoardEngineModule | null {
  return cachedEngine;
}

export function resolveColorViaEngine(
  color: string | null | undefined,
  colorIndex: number,
  surface: BoardSurfaceStyle,
  hostDark: boolean,
): string | null {
  if (!isRustActive() || !cachedEngine) return null;
  return cachedEngine.resolveColor(
    color,
    colorIndex,
    toEngineSurface(surface),
    hostDark,
  );
}

export function flattenMathViaEngine(input: string): string | null {
  if (!isRustActive() || !cachedEngine) return null;
  return cachedEngine.flattenMath(input);
}

export function selectInLassoViaEngine(
  strokes: BoardCanvasStroke[],
  polygon: Array<{ x: number; y: number }>,
): string[] | null {
  if (!isRustActive() || !cachedEngine) return null;
  return JSON.parse(
    cachedEngine.selectInLassoJson(
      JSON.stringify(strokes),
      JSON.stringify(polygon),
    ),
  ) as string[];
}

export function erasePartialViaEngine(
  segStart: { x: number; y: number },
  segEnd: { x: number; y: number },
  radius: number,
  strokes: BoardCanvasStroke[],
): { changed: boolean; nextStrokes: BoardCanvasStroke[] } | null {
  if (!isRustActive() || !cachedEngine) return null;
  return JSON.parse(
    cachedEngine.erasePartialJson(
      JSON.stringify(segStart),
      JSON.stringify(segEnd),
      radius,
      JSON.stringify(strokes),
    ),
  ) as { changed: boolean; nextStrokes: BoardCanvasStroke[] };
}

export function beautifyViaEngine(
  strokes: BoardCanvasStroke[],
  targetIds: string[] | undefined,
  surface: BoardSurfaceStyle,
  blendStrength = 0.65,
): BoardCanvasStroke[] | null {
  if (!isRustActive() || !cachedEngine) return null;
  return JSON.parse(
    cachedEngine.beautifyHandwritingJson(
      JSON.stringify(strokes),
      targetIds ? JSON.stringify(targetIds) : null,
      toEngineSurface(surface),
      blendStrength,
    ),
  ) as BoardCanvasStroke[];
}

export function findPlacementViaEngine(
  strokes: BoardCanvasStroke[],
  viewport: ViewportState,
  canvasWidth: number,
  canvasHeight: number,
  estimatedHeight = 260,
): { originX: number; originY: number; maxWidth: number; suggestedPanY?: number } | null {
  if (!isRustActive() || !cachedEngine) return null;
  return JSON.parse(
    cachedEngine.findPlacementInViewportJson(
      JSON.stringify(strokes),
      JSON.stringify(viewport),
      canvasWidth,
      canvasHeight,
      estimatedHeight,
    ),
  ) as { originX: number; originY: number; maxWidth: number; suggestedPanY?: number };
}

export function canWriteWorkspaceViaEngine(
  workspaceKey: string,
  userId: string,
  isClassManager: boolean,
): boolean | null {
  if (!cachedEngine) return null;
  return cachedEngine.canWriteWorkspace(workspaceKey, userId, isClassManager);
}

export function mergeWorkspaceViaEngine(
  existing: BoardCanvasStroke[],
  nextWorkspaceStrokes: BoardCanvasStroke[],
  workspaceKey: string,
): BoardCanvasStroke[] | null {
  if (!cachedEngine) return null;
  return JSON.parse(
    cachedEngine.mergeWorkspaceJson(
      JSON.stringify(existing),
      JSON.stringify(nextWorkspaceStrokes),
      workspaceKey,
    ),
  ) as BoardCanvasStroke[];
}
