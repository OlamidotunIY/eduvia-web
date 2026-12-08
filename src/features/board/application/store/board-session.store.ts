import { create } from "zustand";
import type {
  BoardEraserMode,
  BoardPenStyle,
  BoardStrokeKind,
  BoardSurfaceStyle,
} from "@/shared/domain";
import { clampZoom, type ViewportState } from "../engine/viewport-transform";

export type BoardSaveStatus = "idle" | "saving" | "saved" | "error";
export type BoardDrawerTab = "plan" | "questions" | "materials" | null;
export type BoardUiMode = "plan" | "teach" | "classwork" | "assignment";
export type BoardToolId =
  | "select"
  | "hand"
  | "pen"
  | "eraser"
  | "shape"
  | "text";

export type BoardPenVariant = Extract<
  BoardPenStyle,
  "ballpoint" | "fountain" | "pencil"
>;

export type BoardShapeKind = Exclude<BoardStrokeKind, "freehand" | "text">;

export const PEN_WIDTH_STOPS = [1, 2, 4, 6, 9, 13] as const;
export const ERASER_WIDTH_STOPS = [12, 20, 30, 42, 56, 72] as const;

// 29 default swatches + 1 custom color slot = 30 cells (5 rows × 6 columns)
export const MAX_RECENT_COLORS = 29;

const DEFAULT_RECENT_COLORS: string[] = [
  "#0f172a",
  "#ffffff",
  "#2563eb",
  "#dc2626",
  "#16a34a",
  "#9333ea",
  "#ea580c",
  "#ca8a04",
  "#0891b2",
  "#db2777",
  "#4f46e5",
  "#059669",
  "#e11d48",
  "#d97706",
  "#7c3aed",
  "#0284c7",
  "#65a30d",
  "#475569",
  "#94a3b8",
  "#38bdf8",
  "#fb7185",
  "#4ade80",
  "#c084fc",
  "#fb923c",
  "#facc15",
  "#2dd4bf",
  "#f472b6",
  "#a16207",
  "#1e293b",
];

const RECENT_COLORS_STORAGE_KEY = "eduvia.board.recentColors.v1";

function loadRecentColors(): string[] {
  if (typeof window === "undefined") return [...DEFAULT_RECENT_COLORS];
  try {
    const raw = window.localStorage.getItem(RECENT_COLORS_STORAGE_KEY);
    if (!raw) return [...DEFAULT_RECENT_COLORS];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return [...DEFAULT_RECENT_COLORS];
    }
    const valid = parsed.filter(
      (c): c is string => typeof c === "string" && /^#[0-9a-fA-F]{6}$/.test(c),
    );
    if (valid.length === 0) return [...DEFAULT_RECENT_COLORS];
    const merged = [...valid];
    for (const fallback of DEFAULT_RECENT_COLORS) {
      if (merged.length >= MAX_RECENT_COLORS) break;
      if (!merged.some((c) => c.toLowerCase() === fallback.toLowerCase())) {
        merged.push(fallback);
      }
    }
    return merged.slice(0, MAX_RECENT_COLORS);
  } catch {
    return [...DEFAULT_RECENT_COLORS];
  }
}

function persistRecentColors(colors: string[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      RECENT_COLORS_STORAGE_KEY,
      JSON.stringify(colors),
    );
  } catch {
    // Ignore storage quota errors
  }
}

function pushColorLru(colors: string[], rawColor: string): string[] {
  const normalized = rawColor.trim().toLowerCase();
  const filtered = colors.filter((c) => c.toLowerCase() !== normalized);
  const next = [normalized, ...filtered].slice(0, MAX_RECENT_COLORS);
  persistRecentColors(next);
  return next;
}

interface BoardSessionState {
  boardId: string | null;
  activeTool: BoardToolId;
  penVariant: BoardPenVariant;
  inkColor: string;
  recentColors: string[];
  strokeWidth: number;
  eraserMode: BoardEraserMode;
  eraserWidth: number;
  activeShape: BoardShapeKind;
  shapeFill: boolean;
  surfaceStyle: BoardSurfaceStyle;
  viewport: ViewportState;
  saveStatus: BoardSaveStatus;
  lastSavedAt: string | null;
  activeDrawerTab: BoardDrawerTab;
  recentOpIds: string[];

  initSession: (boardId: string, surfaceStyle?: BoardSurfaceStyle) => void;
  setActiveTool: (tool: BoardToolId) => void;
  setPenVariant: (variant: BoardPenVariant) => void;
  setInkColor: (color: string) => void;
  setStrokeWidth: (width: number) => void;
  setEraserMode: (mode: BoardEraserMode) => void;
  setEraserWidth: (width: number) => void;
  setActiveShape: (shape: BoardShapeKind) => void;
  setShapeFill: (fill: boolean) => void;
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
  penVariant: "ballpoint",
  inkColor: "#0f172a",
  recentColors: loadRecentColors(),
  strokeWidth: 2,
  eraserMode: "stroke",
  eraserWidth: 30,
  activeShape: "rect",
  shapeFill: false,
  surfaceStyle: "whiteboard",
  viewport: DEFAULT_VIEWPORT,
  saveStatus: "idle",
  lastSavedAt: null,
  activeDrawerTab: null,
  recentOpIds: [],

  initSession: (boardId, surfaceStyle) =>
    set({
      boardId,
      surfaceStyle:
        !surfaceStyle || surfaceStyle === "blank" ? "whiteboard" : surfaceStyle,
      viewport: DEFAULT_VIEWPORT,
      saveStatus: "idle",
      recentOpIds: [],
    }),

  setActiveTool: (activeTool) => set({ activeTool }),
  setPenVariant: (penVariant) => set({ penVariant }),
  setInkColor: (inkColor) =>
    set((state) => ({
      inkColor,
      recentColors: pushColorLru(state.recentColors, inkColor),
    })),
  setStrokeWidth: (strokeWidth) => set({ strokeWidth }),
  setEraserMode: (eraserMode) => set({ eraserMode }),
  setEraserWidth: (eraserWidth) => set({ eraserWidth }),
  setActiveShape: (activeShape) => set({ activeShape, activeTool: "shape" }),
  setShapeFill: (shapeFill) => set({ shapeFill }),

  setSurfaceStyle: (surfaceStyle) =>
    set((state) => {
      const resolved = surfaceStyle === "blank" ? "whiteboard" : surfaceStyle;
      const nextInk =
        resolved === "blackboard" && state.inkColor.toLowerCase() === "#0f172a"
          ? "#ffffff"
          : (resolved === "whiteboard" || resolved === "notebook") &&
              state.inkColor.toLowerCase() === "#ffffff"
            ? "#0f172a"
            : state.inkColor;
      return {
        surfaceStyle: resolved,
        inkColor: nextInk,
        viewport:
          resolved === "notebook"
            ? { panX: 0, panY: Math.min(0, state.viewport.panY), zoom: 1 }
            : state.viewport,
      };
    }),

  setViewport: (partial) =>
    set((state) => {
      if (state.surfaceStyle === "notebook") {
        return {
          viewport: {
            panX: 0,
            panY: Math.min(0, partial.panY ?? state.viewport.panY),
            zoom: 1,
          },
        };
      }
      return {
        viewport: {
          panX: partial.panX ?? state.viewport.panX,
          panY: partial.panY ?? state.viewport.panY,
          zoom: clampZoom(partial.zoom ?? state.viewport.zoom),
        },
      };
    }),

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
