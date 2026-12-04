import { create } from "zustand";
import type { BoardSurfaceStyle } from "@/shared/domain";
import { clampZoom, type ViewportState } from "../engine/viewport-transform";

export type BoardSaveStatus = "idle" | "saving" | "saved" | "error";
export type BoardDrawerTab = "plan" | "classwork" | "materials" | null;
export type BoardToolId =
  | "select"
  | "hand"
  | "pen"
  | "highlighter"
  | "eraser"
  | "line"
  | "arrow"
  | "rectangle"
  | "circle"
  | "text";

interface BoardSessionState {
  boardId: string | null;
  activeTool: BoardToolId;
  inkColor: string;
  strokeWidth: number;
  surfaceStyle: BoardSurfaceStyle;
  viewport: ViewportState;
  saveStatus: BoardSaveStatus;
  lastSavedAt: string | null;
  activeDrawerTab: BoardDrawerTab;
  recentOpIds: string[];

  initSession: (boardId: string, surfaceStyle?: BoardSurfaceStyle) => void;
  setActiveTool: (tool: BoardToolId) => void;
  setInkColor: (color: string) => void;
  setStrokeWidth: (width: number) => void;
  setSurfaceStyle: (style: BoardSurfaceStyle) => void;
  setViewport: (viewport: Partial<ViewportState>) => void;
  resetViewport: () => void;
  setSaveStatus: (status: BoardSaveStatus) => void;
  setActiveDrawerTab: (tab: BoardDrawerTab) => void;
  recordLocalOpId: (opId: string) => void;
  hasSeenOpId: (opId: string) => boolean;
}

const DEFAULT_VIEWPORT: ViewportState = { panX: 0, panY: 0, zoom: 1 };

export const boardSessionStore = create<BoardSessionState>((set, get) => ({
  boardId: null,
  activeTool: "pen",
  inkColor: "#0f172a",
  strokeWidth: 3,
  surfaceStyle: "blank",
  viewport: DEFAULT_VIEWPORT,
  saveStatus: "idle",
  lastSavedAt: null,
  activeDrawerTab: null,
  recentOpIds: [],

  initSession: (boardId, surfaceStyle) =>
    set({
      boardId,
      surfaceStyle: surfaceStyle ?? "blank",
      viewport: DEFAULT_VIEWPORT,
      saveStatus: "idle",
      recentOpIds: [],
    }),

  setActiveTool: (activeTool) => set({ activeTool }),
  setInkColor: (inkColor) => set({ inkColor }),
  setStrokeWidth: (strokeWidth) => set({ strokeWidth }),
  setSurfaceStyle: (surfaceStyle) => set({ surfaceStyle }),

  setViewport: (partial) =>
    set((state) => ({
      viewport: {
        panX: partial.panX ?? state.viewport.panX,
        panY: partial.panY ?? state.viewport.panY,
        zoom: clampZoom(partial.zoom ?? state.viewport.zoom),
      },
    })),

  resetViewport: () => set({ viewport: DEFAULT_VIEWPORT }),

  setSaveStatus: (saveStatus) =>
    set((state) => ({
      saveStatus,
      lastSavedAt:
        saveStatus === "saved" ? new Date().toISOString() : state.lastSavedAt,
    })),

  setActiveDrawerTab: (activeDrawerTab) => set({ activeDrawerTab }),

  recordLocalOpId: (opId) =>
    set((state) => {
      const next = [...state.recentOpIds, opId];
      if (next.length > 200) next.shift();
      return { recentOpIds: next };
    }),

  hasSeenOpId: (opId) => get().recentOpIds.includes(opId),
}));
