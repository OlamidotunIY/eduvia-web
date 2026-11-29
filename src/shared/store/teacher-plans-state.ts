import { create } from 'zustand';

interface TeacherPlansDialogState {
  isOpen: boolean;
  open: () => void;
  close: () => void;
}

export const useTeacherPlansDialog = create<TeacherPlansDialogState>((set) => ({
  isOpen: false,
  open: () => set({ isOpen: true }),
  close: () => set({ isOpen: false }),
}));
