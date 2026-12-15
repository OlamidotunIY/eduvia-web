import { create } from 'zustand';

interface CreateOrganizationDialogState {
  isOpen: boolean;
  open: () => void;
  close: () => void;
}

export const useCreateOrganizationDialog = create<CreateOrganizationDialogState>(
  (set) => ({
    isOpen: false,
    open: () => set({ isOpen: true }),
    close: () => set({ isOpen: false }),
  }),
);
