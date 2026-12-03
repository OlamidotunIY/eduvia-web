import { create } from "zustand";
import type { AiConversation } from "@/shared/domain";

interface CommandCenterCacheState {
  threadsByOrg: Record<string, AiConversation[]>;
  hydratedOrgs: Record<string, boolean>;
  setThreads: (
    orgId: string,
    updater:
      | AiConversation[]
      | ((prev: AiConversation[]) => AiConversation[]),
  ) => void;
  markHydrated: (orgId: string) => void;
}

const EMPTY_THREADS: AiConversation[] = [];

export const commandCenterStore = create<CommandCenterCacheState>((set) => ({
  threadsByOrg: {},
  hydratedOrgs: {},
  setThreads: (orgId, updater) =>
    set((state) => {
      const current = state.threadsByOrg[orgId] ?? EMPTY_THREADS;
      const next = typeof updater === "function" ? updater(current) : updater;
      return {
        threadsByOrg: {
          ...state.threadsByOrg,
          [orgId]: next,
        },
      };
    }),
  markHydrated: (orgId) =>
    set((state) => ({
      hydratedOrgs: {
        ...state.hydratedOrgs,
        [orgId]: true,
      },
    })),
}));

export function useCommandCenterThreads(orgId?: string): AiConversation[] {
  return commandCenterStore((state) =>
    orgId ? (state.threadsByOrg[orgId] ?? EMPTY_THREADS) : EMPTY_THREADS,
  );
}
