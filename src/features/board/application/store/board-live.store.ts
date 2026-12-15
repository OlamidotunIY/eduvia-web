import type { Track } from "livekit-client";
import { create } from "zustand";

export interface BoardLiveParticipant {
  identity: string;
  name: string;
  isLocal: boolean;
  isSpeaking: boolean;
  isMicEnabled: boolean;
  isCamEnabled: boolean;
  audioTrackSid?: string;
  videoTrack?: Track | null;
}

export type BoardLiveConnState =
  | "idle"
  | "connecting"
  | "connected"
  | "unavailable";

export interface BoardLiveActions {
  toggleMic: () => void;
  toggleCam: () => void;
  moderate: (participant: BoardLiveParticipant) => void;
}

interface BoardLiveState {
  connState: BoardLiveConnState;
  participants: BoardLiveParticipant[];
  localMicOn: boolean;
  localCamOn: boolean;
  isPanelOpen: boolean;
  actions: BoardLiveActions | null;
  setPanelOpen: (open: boolean) => void;
  togglePanel: () => void;
}

export const boardLiveStore = create<BoardLiveState>((set) => ({
  connState: "idle",
  participants: [],
  localMicOn: false,
  localCamOn: false,
  isPanelOpen: false,
  actions: null,
  setPanelOpen: (isPanelOpen) => set({ isPanelOpen }),
  togglePanel: () => set((s) => ({ isPanelOpen: !s.isPanelOpen })),
}));

export function resetBoardLiveStore(): void {
  boardLiveStore.setState({
    connState: "idle",
    participants: [],
    localMicOn: false,
    localCamOn: false,
    isPanelOpen: false,
    actions: null,
  });
}
