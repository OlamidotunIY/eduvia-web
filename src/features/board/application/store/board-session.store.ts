import { create } from "zustand";
import type {
  BoardEraserMode,
  BoardPenStyle,
  BoardStrokeKind,
  BoardSurfaceStyle,
} from "@/shared/domain";
import { clampZoom, type ViewportState } from "../engine/viewport-transform";
import type { BoardQuestionInput } from "../engine/handwriting-stroke-writer";

export type BoardSaveStatus = "idle" | "saving" | "saved" | "error";
export type BoardDrawerTab = "guide" | "chat" | null;
export type BoardUiMode = "teach" | "classwork" | "assignment";
export type BoardSurfaceView = "board" | "code" | "split";
export type BoardToolId =
  | "pointer"
  | "select"
  | "hand"
  | "pen"
  | "eraser"
  | "shape"
  | "symbol"
  | "text";

export type BoardPenVariant = Extract<
  BoardPenStyle,
  "ballpoint" | "fountain" | "pencil"
>;

export type BoardShapeKind = Exclude<
  BoardStrokeKind,
  "freehand" | "text" | "polygon" | "symbol"
>;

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
const TOOL_PREFS_STORAGE_KEY = "eduvia.board.toolPrefs.v1";
const VIEWPORT_STORAGE_PREFIX = "eduvia.board.viewport.v1:";
const WRITTEN_QUESTIONS_STORAGE_PREFIX = "eduvia.board.writtenQuestions.v1:";

function loadWrittenQuestions(boardId: string): BoardQuestionInput[] {
  if (typeof window === "undefined" || !boardId) return [];
  try {
    const raw = window.localStorage.getItem(
      `${WRITTEN_QUESTIONS_STORAGE_PREFIX}${boardId}`,
    );
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as BoardQuestionInput[]) : [];
  } catch {
    return [];
  }
}

function persistWrittenQuestions(
  boardId: string | null,
  items: BoardQuestionInput[],
): void {
  if (typeof window === "undefined" || !boardId) return;
  try {
    window.localStorage.setItem(
      `${WRITTEN_QUESTIONS_STORAGE_PREFIX}${boardId}`,
      JSON.stringify(items.slice(0, 15)),
    );
  } catch {
    // Ignore storage quota errors
  }
}

interface PersistedBoardViewport {
  viewport: ViewportState;
  isViewportLocked: boolean;
}

function loadBoardViewport(boardId: string): PersistedBoardViewport | null {
  if (typeof window === "undefined" || !boardId) return null;
  try {
    const raw = window.localStorage.getItem(
      `${VIEWPORT_STORAGE_PREFIX}${boardId}`,
    );
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PersistedBoardViewport>;
    const vp = parsed.viewport;
    if (
      !vp ||
      typeof vp.panX !== "number" ||
      typeof vp.panY !== "number" ||
      typeof vp.zoom !== "number"
    ) {
      return null;
    }
    return {
      viewport: {
        panX: Number.isFinite(vp.panX) ? vp.panX : 0,
        panY: Number.isFinite(vp.panY) ? vp.panY : 0,
        zoom: clampZoom(vp.zoom),
      },
      isViewportLocked: Boolean(parsed.isViewportLocked),
    };
  } catch {
    return null;
  }
}

function persistBoardViewport(
  boardId: string | null,
  viewport: ViewportState,
  isViewportLocked: boolean,
): void {
  if (typeof window === "undefined" || !boardId) return;
  try {
    window.localStorage.setItem(
      `${VIEWPORT_STORAGE_PREFIX}${boardId}`,
      JSON.stringify({ viewport, isViewportLocked }),
    );
  } catch {
    // Ignore storage quota errors
  }
}

interface PersistedToolPrefs {
  activeTool: BoardToolId;
  penVariant: BoardPenVariant;
  inkColor: string;
  strokeWidth: number;
  eraserMode: BoardEraserMode;
  eraserWidth: number;
  activeShape: BoardShapeKind;
  activeSymbol: string;
  shapeFill: boolean;
  shapeShowLabels: boolean;
}

const DEFAULT_TOOL_PREFS: PersistedToolPrefs = {
  activeTool: "pen",
  penVariant: "ballpoint",
  inkColor: "#0f172a",
  strokeWidth: 2,
  eraserMode: "stroke",
  eraserWidth: 30,
  activeShape: "rect",
  activeSymbol: "θ",
  shapeFill: false,
  shapeShowLabels: true,
};

function loadToolPrefs(): PersistedToolPrefs {
  if (typeof window === "undefined") return { ...DEFAULT_TOOL_PREFS };
  try {
    const raw = window.localStorage.getItem(TOOL_PREFS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_TOOL_PREFS };
    const parsed = JSON.parse(raw) as Partial<PersistedToolPrefs>;
    return {
      activeTool: parsed.activeTool ?? DEFAULT_TOOL_PREFS.activeTool,
      penVariant: parsed.penVariant ?? DEFAULT_TOOL_PREFS.penVariant,
      inkColor:
        typeof parsed.inkColor === "string" &&
        /^#[0-9a-fA-F]{6}$/.test(parsed.inkColor)
          ? parsed.inkColor
          : DEFAULT_TOOL_PREFS.inkColor,
      strokeWidth:
        typeof parsed.strokeWidth === "number" && parsed.strokeWidth > 0
          ? parsed.strokeWidth
          : DEFAULT_TOOL_PREFS.strokeWidth,
      eraserMode: parsed.eraserMode ?? DEFAULT_TOOL_PREFS.eraserMode,
      eraserWidth:
        typeof parsed.eraserWidth === "number" && parsed.eraserWidth > 0
          ? parsed.eraserWidth
          : DEFAULT_TOOL_PREFS.eraserWidth,
      activeShape: parsed.activeShape ?? DEFAULT_TOOL_PREFS.activeShape,
      activeSymbol:
        typeof parsed.activeSymbol === "string" && parsed.activeSymbol.length > 0
          ? parsed.activeSymbol
          : DEFAULT_TOOL_PREFS.activeSymbol,
      shapeFill:
        typeof parsed.shapeFill === "boolean"
          ? parsed.shapeFill
          : DEFAULT_TOOL_PREFS.shapeFill,
      shapeShowLabels:
        typeof parsed.shapeShowLabels === "boolean"
          ? parsed.shapeShowLabels
          : DEFAULT_TOOL_PREFS.shapeShowLabels,
    };
  } catch {
    return { ...DEFAULT_TOOL_PREFS };
  }
}

function persistToolPrefs(prefs: PersistedToolPrefs): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(TOOL_PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors
  }
}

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

interface BoardSessionState extends PersistedToolPrefs {
  boardId: string | null;
  recentColors: string[];
  surfaceStyle: BoardSurfaceStyle;
  viewport: ViewportState;
  isViewportLocked: boolean;
  saveStatus: BoardSaveStatus;
  lastSavedAt: string | null;
  activeDrawerTab: BoardDrawerTab;
  surfaceView: BoardSurfaceView;
  recentOpIds: string[];
  writtenQuestions: BoardQuestionInput[];

  initSession: (boardId: string, surfaceStyle?: BoardSurfaceStyle) => void;
  setActiveTool: (tool: BoardToolId) => void;
  setPenVariant: (variant: BoardPenVariant) => void;
  setInkColor: (color: string) => void;
  setStrokeWidth: (width: number) => void;
  setEraserMode: (mode: BoardEraserMode) => void;
  setEraserWidth: (width: number) => void;
  setActiveShape: (shape: BoardShapeKind) => void;
  setActiveSymbol: (symbol: string) => void;
  setShapeFill: (fill: boolean) => void;
  setShapeShowLabels: (show: boolean) => void;
  setSurfaceStyle: (style: BoardSurfaceStyle) => void;
  setViewport: (
    viewport: Partial<ViewportState>,
    options?: { force?: boolean },
  ) => void;
  setViewportLocked: (locked: boolean) => void;
  toggleViewportLocked: () => void;
  resetViewport: () => void;
  setSaveStatus: (status: BoardSaveStatus) => void;
  setActiveDrawerTab: (tab: BoardDrawerTab) => void;
  setSurfaceView: (view: BoardSurfaceView) => void;
  recordLocalOpId: (opId: string) => void;
  hasSeenOpId: (opId: string) => boolean;
  recordWrittenQuestion: (question: BoardQuestionInput) => void;
  dismissWrittenQuestion: (questionId: string) => void;
}

const DEFAULT_VIEWPORT: ViewportState = { panX: 0, panY: 0, zoom: 1 };
const initialToolPrefs = loadToolPrefs();

function extractPrefs(state: BoardSessionState): PersistedToolPrefs {
  return {
    activeTool: state.activeTool,
    penVariant: state.penVariant,
    inkColor: state.inkColor,
    strokeWidth: state.strokeWidth,
    eraserMode: state.eraserMode,
    eraserWidth: state.eraserWidth,
    activeShape: state.activeShape,
    activeSymbol: state.activeSymbol,
    shapeFill: state.shapeFill,
    shapeShowLabels: state.shapeShowLabels,
  };
}

export const boardSessionStore = create<BoardSessionState>((set, get) => ({
  boardId: null,
  ...initialToolPrefs,
  recentColors: loadRecentColors(),
  surfaceStyle: "whiteboard",
  viewport: DEFAULT_VIEWPORT,
  isViewportLocked: false,
  saveStatus: "idle",
  lastSavedAt: null,
  activeDrawerTab: null,
  surfaceView: "board",
  recentOpIds: [],
  writtenQuestions: [],

  initSession: (boardId, surfaceStyle) =>
    set(() => {
      const resolvedSurface =
        !surfaceStyle || surfaceStyle === "blank" ? "whiteboard" : surfaceStyle;
      const saved = loadBoardViewport(boardId);
      const restoredViewport =
        resolvedSurface === "notebook"
          ? {
              panX: 0,
              panY: Math.min(0, saved?.viewport.panY ?? 0),
              zoom: 1,
            }
          : (saved?.viewport ?? DEFAULT_VIEWPORT);
      return {
        boardId,
        surfaceStyle: resolvedSurface,
        viewport: restoredViewport,
        isViewportLocked:
          resolvedSurface === "notebook"
            ? false
            : (saved?.isViewportLocked ?? false),
        saveStatus: "idle",
        recentOpIds: [],
        writtenQuestions: loadWrittenQuestions(boardId),
      };
    }),

  setActiveTool: (activeTool) =>
    set((state) => {
      const next = { ...state, activeTool };
      persistToolPrefs(extractPrefs(next));
      return { activeTool };
    }),

  setPenVariant: (penVariant) =>
    set((state) => {
      const next = { ...state, penVariant };
      persistToolPrefs(extractPrefs(next));
      return { penVariant };
    }),

  setInkColor: (inkColor) =>
    set((state) => {
      const next = { ...state, inkColor };
      persistToolPrefs(extractPrefs(next));
      return {
        inkColor,
        recentColors: pushColorLru(state.recentColors, inkColor),
      };
    }),

  setStrokeWidth: (strokeWidth) =>
    set((state) => {
      const next = { ...state, strokeWidth };
      persistToolPrefs(extractPrefs(next));
      return { strokeWidth };
    }),

  setEraserMode: (eraserMode) =>
    set((state) => {
      const next = { ...state, eraserMode };
      persistToolPrefs(extractPrefs(next));
      return { eraserMode };
    }),

  setEraserWidth: (eraserWidth) =>
    set((state) => {
      const next = { ...state, eraserWidth };
      persistToolPrefs(extractPrefs(next));
      return { eraserWidth };
    }),

  setActiveShape: (activeShape) =>
    set((state) => {
      const next = { ...state, activeShape, activeTool: "shape" as const };
      persistToolPrefs(extractPrefs(next));
      return { activeShape, activeTool: "shape" };
    }),

  setActiveSymbol: (activeSymbol) =>
    set((state) => {
      const next = { ...state, activeSymbol, activeTool: "symbol" as const };
      persistToolPrefs(extractPrefs(next));
      return { activeSymbol, activeTool: "symbol" };
    }),

  setShapeFill: (shapeFill) =>
    set((state) => {
      const next = { ...state, shapeFill };
      persistToolPrefs(extractPrefs(next));
      return { shapeFill };
    }),

  setShapeShowLabels: (shapeShowLabels) =>
    set((state) => {
      const next = { ...state, shapeShowLabels };
      persistToolPrefs(extractPrefs(next));
      return { shapeShowLabels };
    }),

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
      const next = { ...state, inkColor: nextInk };
      persistToolPrefs(extractPrefs(next));
      return {
        surfaceStyle: resolved,
        inkColor: nextInk,
        viewport:
          resolved === "notebook"
            ? { panX: 0, panY: Math.min(0, state.viewport.panY), zoom: 1 }
            : state.viewport,
      };
    }),

  setViewport: (partial, options) =>
    set((state) => {
      const widthLocked = state.isViewportLocked && !options?.force;
      const nextViewport: ViewportState =
        state.surfaceStyle === "notebook"
          ? {
              panX: 0,
              panY: Math.min(0, partial.panY ?? state.viewport.panY),
              zoom: 1,
            }
          : {
              panX: widthLocked
                ? state.viewport.panX
                : (partial.panX ?? state.viewport.panX),
              panY: partial.panY ?? state.viewport.panY,
              zoom: widthLocked
                ? state.viewport.zoom
                : clampZoom(partial.zoom ?? state.viewport.zoom),
            };
      persistBoardViewport(state.boardId, nextViewport, state.isViewportLocked);
      return { viewport: nextViewport };
    }),

  setViewportLocked: (isViewportLocked) =>
    set((state) => {
      persistBoardViewport(state.boardId, state.viewport, isViewportLocked);
      return { isViewportLocked };
    }),

  toggleViewportLocked: () =>
    set((state) => {
      const nextLocked = !state.isViewportLocked;
      persistBoardViewport(state.boardId, state.viewport, nextLocked);
      return { isViewportLocked: nextLocked };
    }),

  resetViewport: () =>
    set((state) => {
      if (state.isViewportLocked) {
        const nextViewport = { ...state.viewport, panY: 0 };
        persistBoardViewport(state.boardId, nextViewport, true);
        return { viewport: nextViewport };
      }
      persistBoardViewport(state.boardId, DEFAULT_VIEWPORT, false);
      return { viewport: DEFAULT_VIEWPORT };
    }),

  setSaveStatus: (saveStatus) =>
    set((state) => ({
      saveStatus,
      lastSavedAt:
        saveStatus === "saved" ? new Date().toISOString() : state.lastSavedAt,
    })),

  setActiveDrawerTab: (activeDrawerTab) => set({ activeDrawerTab }),

  setSurfaceView: (surfaceView) => set({ surfaceView }),

  recordLocalOpId: (opId) =>
    set((state) => {
      const next = [...state.recentOpIds, opId];
      if (next.length > 200) next.shift();
      return { recentOpIds: next };
    }),

  hasSeenOpId: (opId) => get().recentOpIds.includes(opId),

  recordWrittenQuestion: (question) =>
    set((state) => {
      const next = [
        question,
        ...state.writtenQuestions.filter((item) => item.id !== question.id),
      ].slice(0, 15);
      persistWrittenQuestions(state.boardId, next);
      return { writtenQuestions: next };
    }),

  dismissWrittenQuestion: (questionId) =>
    set((state) => {
      const next = state.writtenQuestions.filter(
        (item) => item.id !== questionId,
      );
      persistWrittenQuestions(state.boardId, next);
      return { writtenQuestions: next };
    }),
}));
