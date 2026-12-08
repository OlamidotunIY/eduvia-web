import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

interface ParentInviteState {
  pendingToken: string | null;
  setPendingToken: (token: string | null) => void;
  clearPendingToken: () => void;
}

export const parentInviteStore = create<ParentInviteState>()(
  persist(
    (set) => ({
      pendingToken: null,
      setPendingToken: (token) => set({ pendingToken: token }),
      clearPendingToken: () => set({ pendingToken: null }),
    }),
    {
      name: "eduvia:parent-invite-token",
      storage: createJSONStorage(() => window.localStorage),
    },
  ),
);
