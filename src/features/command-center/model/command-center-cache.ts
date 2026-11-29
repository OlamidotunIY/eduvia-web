import { create } from "zustand";
import type { CommandThread } from "./command-center.types";

interface CommandCenterCacheState {
  threadsByOrg: Record<string, CommandThread[]>;
  hydratedOrgs: Record<string, boolean>;
  setThreads: (
    orgId: string,
    updater:
      | CommandThread[]
      | ((prev: CommandThread[]) => CommandThread[]),
  ) => void;
  markHydrated: (orgId: string) => void;
}

const EMPTY_THREADS: CommandThread[] = [];

export const commandCenterCacheStore = create<CommandCenterCacheState>(
  (set) => ({
    threadsByOrg: {},
    hydratedOrgs: {},
    setThreads: (orgId, updater) =>
      set((state) => {
        const current = state.threadsByOrg[orgId] ?? EMPTY_THREADS;
        const next =
          typeof updater === "function" ? updater(current) : updater;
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
  }),
);

export function useCommandCenterThreads(orgId?: string): CommandThread[] {
  return commandCenterCacheStore((state) =>
    orgId ? (state.threadsByOrg[orgId] ?? EMPTY_THREADS) : EMPTY_THREADS,
  );
}
