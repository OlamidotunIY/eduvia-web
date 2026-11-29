import { create } from "zustand";

const COMMAND_CENTER_PREFIX = "eduvia:command-center:last-thread:";
const MESSAGES_PREFIX = "eduvia:messages:last-room:";

function readSessionValue(key: string): string | null {
  try {
    return typeof window !== "undefined"
      ? window.sessionStorage.getItem(key)
      : null;
  } catch {
    return null;
  }
}

function writeSessionValue(key: string, value: string | null): void {
  try {
    if (typeof window === "undefined") return;
    if (value) {
      window.sessionStorage.setItem(key, value);
    } else {
      window.sessionStorage.removeItem(key);
    }
  } catch {
    // Ignore storage access errors
  }
}

interface WorkspaceRouteMemoryState {
  commandCenterByOrg: Record<string, string | null | undefined>;
  messagesByOrg: Record<string, string | null | undefined>;
  setCommandCenterThread: (orgId: string, threadId: string | null) => void;
  setMessagesRoom: (orgId: string, roomId: string | null) => void;
}

export const workspaceRouteMemoryStore = create<WorkspaceRouteMemoryState>(
  (set) => ({
    commandCenterByOrg: {},
    messagesByOrg: {},
    setCommandCenterThread: (orgId, threadId) => {
      writeSessionValue(`${COMMAND_CENTER_PREFIX}${orgId}`, threadId);
      set((state) => ({
        commandCenterByOrg: {
          ...state.commandCenterByOrg,
          [orgId]: threadId,
        },
      }));
    },
    setMessagesRoom: (orgId, roomId) => {
      writeSessionValue(`${MESSAGES_PREFIX}${orgId}`, roomId);
      set((state) => ({
        messagesByOrg: {
          ...state.messagesByOrg,
          [orgId]: roomId,
        },
      }));
    },
  }),
);

export function useRememberedCommandCenterThread(orgId?: string): string | null {
  const stored = workspaceRouteMemoryStore((state) =>
    orgId ? state.commandCenterByOrg[orgId] : undefined,
  );
  if (!orgId) return null;
  return stored !== undefined
    ? stored
    : readSessionValue(`${COMMAND_CENTER_PREFIX}${orgId}`);
}

export function useRememberedMessagesRoom(orgId?: string): string | null {
  const stored = workspaceRouteMemoryStore((state) =>
    orgId ? state.messagesByOrg[orgId] : undefined,
  );
  if (!orgId) return null;
  return stored !== undefined
    ? stored
    : readSessionValue(`${MESSAGES_PREFIX}${orgId}`);
}
