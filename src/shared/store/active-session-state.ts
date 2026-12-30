/**
 * Purpose:
 *   Tracks the currently active live lesson call session across Web routes so
 *   LiveKit audio remains connected when a user navigates away from the board.
 *
 * Responsibilities:
 *   - Hold active session metadata (`lessonId`, `boardId`, `lessonTitle`, `displayName`, `canManageBoard`, `startedAt`).
 *   - Mirror LiveKit connection state and local microphone state for the floating dock.
 *   - Store registered disconnect / mic-toggle callbacks owned by the persistent audio host.
 *
 * Non-responsibilities:
 *   - Does not manage board canvas strokes, objects, or UI mode state.
 *   - Does not call REST APIs or create LiveKit `Room` instances directly.
 *
 * Collaborators:
 *   - `MainLayout` (`PersistentBoardAudioHost`) owns the `BoardVideoSidebar` bound to `session`.
 *   - `ActiveSessionDock` renders controls whenever the user is off the active board route.
 *   - `LessonBoardPage` calls `startOrFocusSession` on mount and `endSession` on explicit Hang Up.
 */
import { create } from "zustand";

export type ActiveSessionConnState =
  | "idle"
  | "connecting"
  | "connected"
  | "unavailable";

export interface ActiveLessonSession {
  lessonId: string;
  boardId: string;
  lessonTitle: string;
  displayName: string;
  canManageBoard: boolean;
  startedAt: number;
}

interface ActiveSessionControls {
  toggleMic: () => void;
  disconnect: () => void;
}

interface ActiveSessionState {
  session: ActiveLessonSession | null;
  connState: ActiveSessionConnState;
  micOn: boolean;
  controls: ActiveSessionControls | null;
  startOrFocusSession: (next: Omit<ActiveLessonSession, "startedAt">) => void;
  setConnState: (connState: ActiveSessionConnState) => void;
  setMicOn: (micOn: boolean) => void;
  registerControls: (controls: ActiveSessionControls | null) => void;
  toggleMic: () => void;
  endSession: () => void;
}

export const activeSessionStore = create<ActiveSessionState>((set, get) => ({
  session: null,
  connState: "idle",
  micOn: false,
  controls: null,

  startOrFocusSession: (next) => {
    const existing = get().session;
    if (existing && existing.boardId === next.boardId) {
      if (
        existing.lessonTitle !== next.lessonTitle ||
        existing.displayName !== next.displayName ||
        existing.canManageBoard !== next.canManageBoard
      ) {
        set({
          session: {
            ...existing,
            lessonTitle: next.lessonTitle,
            displayName: next.displayName,
            canManageBoard: next.canManageBoard,
          },
        });
      }
      return;
    }

    if (existing) {
      get().controls?.disconnect();
    }

    set({
      session: {
        ...next,
        startedAt: Date.now(),
      },
      connState: "idle",
      micOn: false,
    });
  },

  setConnState: (connState) => set({ connState }),
  setMicOn: (micOn) => set({ micOn }),
  registerControls: (controls) => set({ controls }),

  toggleMic: () => {
    get().controls?.toggleMic();
  },

  endSession: () => {
    get().controls?.disconnect();
    set({
      session: null,
      connState: "idle",
      micOn: false,
      controls: null,
    });
  },
}));
