import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type {
  AiEffortLevel,
  BoardDockToolId,
  BoardEraserMode,
  BoardStrokeToolConfig,
  BoardStrokeToolKey,
  BoardSurfaceStyle,
  NotebookWidthMode,
} from "@/shared/domain";

export const SYSTEM_SETTINGS_STORAGE_KEY = "eduvia-system-settings";

export type DataViewMode = "table" | "card";

export type ViewModeModuleKey =
  | "classrooms"
  | "subjects"
  | "curriculum"
  | "parents"
  | "roles"
  | "questions"
  | "lessonReports"
  | "studentProgress";

export interface ViewModeModuleSettings {
  viewMode: DataViewMode;
}

export type ClassroomsModuleSettings = ViewModeModuleSettings;

export interface BoardModuleSettings {
  surfaceStyle: BoardSurfaceStyle;
  boardBgColor: string | null;
  notebookWidthMode: NotebookWidthMode;
  zoom: number;
  activeTool: BoardDockToolId;
  toolConfigs: Record<BoardStrokeToolKey, BoardStrokeToolConfig>;
  eraserMode: BoardEraserMode;
  eraserSize: number;
  shapeFilled: boolean;
  cardsCollapsed: boolean;
}

export interface MediaModuleSettings {
  camera: string;
  cameraLabel?: string;
  microphone: string;
  microphoneLabel?: string;
  speakers: string;
  speakersLabel?: string;
  noiseSuppression: boolean;
  echoCancellation: boolean;
  autoGain: boolean;
}

export interface CommandCenterModuleSettings {
  effort: AiEffortLevel;
}

export interface SystemSettingsValues {
  classrooms: ViewModeModuleSettings;
  subjects: ViewModeModuleSettings;
  curriculum: ViewModeModuleSettings;
  parents: ViewModeModuleSettings;
  roles: ViewModeModuleSettings;
  questions: ViewModeModuleSettings;
  lessonReports: ViewModeModuleSettings;
  studentProgress: ViewModeModuleSettings;
  board: BoardModuleSettings;
  media: MediaModuleSettings;
  commandCenter: CommandCenterModuleSettings;
}

const DEFAULT_BOARD_TOOL_CONFIGS: Record<
  BoardStrokeToolKey,
  BoardStrokeToolConfig
> = {
  pen: { colorIndex: 0, customColor: null, width: 3 },
  pencil: { colorIndex: 8, customColor: null, width: 2 },
  fountain: { colorIndex: 1, customColor: null, width: 4 },
  highlighter: { colorIndex: 2, customColor: null, width: 7 },
  shape: { colorIndex: 0, customColor: null, width: 3 },
};

export const DEFAULT_SYSTEM_SETTINGS: SystemSettingsValues = {
  classrooms: {
    viewMode: "table",
  },
  subjects: {
    viewMode: "table",
  },
  curriculum: {
    viewMode: "table",
  },
  parents: {
    viewMode: "table",
  },
  roles: {
    viewMode: "table",
  },
  questions: {
    viewMode: "card",
  },
  lessonReports: {
    viewMode: "card",
  },
  studentProgress: {
    viewMode: "card",
  },
  board: {
    surfaceStyle: "blank",
    boardBgColor: null,
    notebookWidthMode: "centered",
    zoom: 1,
    activeTool: "pen",
    toolConfigs: DEFAULT_BOARD_TOOL_CONFIGS,
    eraserMode: "partial",
    eraserSize: 4,
    shapeFilled: false,
    cardsCollapsed: false,
  },
  media: {
    camera: "default",
    microphone: "default",
    speakers: "default",
    noiseSuppression: true,
    echoCancellation: true,
    autoGain: true,
  },
  commandCenter: {
    effort: "low",
  },
};

const VALID_VIEW_MODES: ReadonlySet<DataViewMode> = new Set(["table", "card"]);
const VALID_EFFORTS: ReadonlySet<AiEffortLevel> = new Set([
  "low",
  "medium",
  "high",
  "auto",
]);

function readLegacyJson<T>(key: string): Partial<T> | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { state?: Partial<T> } | Partial<T>;
    if (
      parsed &&
      typeof parsed === "object" &&
      "state" in parsed &&
      parsed.state
    ) {
      return parsed.state;
    }
    return parsed as Partial<T>;
  } catch {
    return null;
  }
}

function readLegacyString(key: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function buildInitialSettings(): SystemSettingsValues {
  const legacyBoard = readLegacyJson<BoardModuleSettings>(
    "eduvia-board-settings",
  );
  const legacyMedia = readLegacyJson<MediaModuleSettings>(
    "eduvia.settings.audioVideo.v1",
  );
  const legacyEffort = readLegacyString("eduvia:ai-effort");

  return {
    classrooms: { ...DEFAULT_SYSTEM_SETTINGS.classrooms },
    subjects: { ...DEFAULT_SYSTEM_SETTINGS.subjects },
    curriculum: { ...DEFAULT_SYSTEM_SETTINGS.curriculum },
    parents: { ...DEFAULT_SYSTEM_SETTINGS.parents },
    roles: { ...DEFAULT_SYSTEM_SETTINGS.roles },
    questions: { ...DEFAULT_SYSTEM_SETTINGS.questions },
    lessonReports: { ...DEFAULT_SYSTEM_SETTINGS.lessonReports },
    studentProgress: { ...DEFAULT_SYSTEM_SETTINGS.studentProgress },
    board: {
      ...DEFAULT_SYSTEM_SETTINGS.board,
      ...legacyBoard,
      toolConfigs: {
        ...DEFAULT_BOARD_TOOL_CONFIGS,
        ...(legacyBoard?.toolConfigs ?? {}),
      },
    },
    media: {
      ...DEFAULT_SYSTEM_SETTINGS.media,
      ...legacyMedia,
    },
    commandCenter: {
      effort:
        legacyEffort && VALID_EFFORTS.has(legacyEffort as AiEffortLevel)
          ? (legacyEffort as AiEffortLevel)
          : DEFAULT_SYSTEM_SETTINGS.commandCenter.effort,
    },
  };
}

export interface SystemSettingsStoreState extends SystemSettingsValues {
  updateModule: <K extends keyof SystemSettingsValues>(
    module: K,
    patch:
      | Partial<SystemSettingsValues[K]>
      | ((prev: SystemSettingsValues[K]) => SystemSettingsValues[K]),
  ) => void;
  setViewMode: (module: ViewModeModuleKey, viewMode: DataViewMode) => void;
  setClassroomsViewMode: (viewMode: DataViewMode) => void;
  setMediaSettings: (
    patch:
      | Partial<MediaModuleSettings>
      | ((prev: MediaModuleSettings) => MediaModuleSettings),
  ) => void;
  setCommandCenterEffort: (effort: AiEffortLevel) => void;
  resetModule: (module: keyof SystemSettingsValues) => void;
}

export const systemSettingsStore = create<SystemSettingsStoreState>()(
  persist(
    (set) => ({
      ...buildInitialSettings(),

      updateModule: (module, patch) =>
        set((state) => {
          const prevModule = state[module];
          const nextModule =
            typeof patch === "function"
              ? patch(prevModule)
              : { ...prevModule, ...patch };
          return { [module]: nextModule } as Pick<
            SystemSettingsValues,
            typeof module
          >;
        }),

      setViewMode: (module, viewMode) =>
        set((state) => ({
          [module]: {
            ...state[module],
            viewMode: VALID_VIEW_MODES.has(viewMode) ? viewMode : "table",
          },
        }) as Pick<SystemSettingsValues, ViewModeModuleKey>),

      setClassroomsViewMode: (viewMode) =>
        set((state) => ({
          classrooms: {
            ...state.classrooms,
            viewMode: VALID_VIEW_MODES.has(viewMode) ? viewMode : "table",
          },
        })),

      setMediaSettings: (patch) =>
        set((state) => ({
          media:
            typeof patch === "function"
              ? patch(state.media)
              : { ...state.media, ...patch },
        })),

      setCommandCenterEffort: (effort) =>
        set((state) => ({
          commandCenter: {
            ...state.commandCenter,
            effort: VALID_EFFORTS.has(effort) ? effort : "low",
          },
        })),

      resetModule: (module) =>
        set({
          [module]: DEFAULT_SYSTEM_SETTINGS[module],
        } as Pick<SystemSettingsValues, typeof module>),
    }),
    {
      name: SYSTEM_SETTINGS_STORAGE_KEY,
      storage: createJSONStorage(() => localStorage),
      partialize: (state): SystemSettingsValues => ({
        classrooms: state.classrooms,
        subjects: state.subjects,
        curriculum: state.curriculum,
        parents: state.parents,
        roles: state.roles,
        questions: state.questions,
        lessonReports: state.lessonReports,
        studentProgress: state.studentProgress,
        board: state.board,
        media: state.media,
        commandCenter: state.commandCenter,
      }),
      merge: (persisted, current) => {
        const incoming = (persisted ?? {}) as Partial<SystemSettingsValues>;
        const mergeViewModule = (key: ViewModeModuleKey): ViewModeModuleSettings => {
          const rawMode = incoming[key]?.viewMode;
          return {
            ...current[key],
            ...incoming[key],
            viewMode:
              rawMode && VALID_VIEW_MODES.has(rawMode)
                ? rawMode
                : current[key].viewMode,
          };
        };
        const rawEffort = incoming.commandCenter?.effort;
        return {
          ...current,
          classrooms: mergeViewModule("classrooms"),
          subjects: mergeViewModule("subjects"),
          curriculum: mergeViewModule("curriculum"),
          parents: mergeViewModule("parents"),
          roles: mergeViewModule("roles"),
          questions: mergeViewModule("questions"),
          lessonReports: mergeViewModule("lessonReports"),
          studentProgress: mergeViewModule("studentProgress"),
          board: {
            ...current.board,
            ...incoming.board,
            toolConfigs: {
              ...DEFAULT_BOARD_TOOL_CONFIGS,
              ...(current.board.toolConfigs ?? {}),
              ...(incoming.board?.toolConfigs ?? {}),
            },
          },
          media: {
            ...current.media,
            ...incoming.media,
          },
          commandCenter: {
            ...current.commandCenter,
            ...incoming.commandCenter,
            effort:
              rawEffort && VALID_EFFORTS.has(rawEffort)
                ? rawEffort
                : current.commandCenter.effort,
          },
        };
      },
    },
  ),
);
