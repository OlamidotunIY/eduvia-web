import { create } from 'zustand';

interface AiDrawerState {
  isOpen: boolean;
  activeConversationId: string | null;
  selectedBoardObjectIds: string[];
  open: (conversationId?: string) => void;
  close: () => void;
  toggle: () => void;
  setActiveConversationId: (conversationId: string | null) => void;
  setSelectedBoardObjectIds: (ids: string[]) => void;
}

export const aiDrawerStore = create<AiDrawerState>((set) => ({
  isOpen: false,
  activeConversationId: null,
  selectedBoardObjectIds: [],
  open: (conversationId) =>
    set((state) => ({
      isOpen: true,
      activeConversationId: conversationId ?? state.activeConversationId,
    })),
  close: () => set({ isOpen: false }),
  toggle: () => set((state) => ({ isOpen: !state.isOpen })),
  setActiveConversationId: (activeConversationId) => set({ activeConversationId }),
  setSelectedBoardObjectIds: (selectedBoardObjectIds) =>
    set({ selectedBoardObjectIds }),
}));
