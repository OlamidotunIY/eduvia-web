import { create } from 'zustand';

export interface LoadingStep {
  label: string;
  status: 'done' | 'active' | 'pending';
}

export interface GlobalLoadingPayload {
  title: string;
  subtitle?: string;
  steps?: LoadingStep[];
}

interface GlobalLoadingState {
  active: boolean;
  title: string;
  subtitle?: string;
  steps: LoadingStep[];
  show: (payload: GlobalLoadingPayload) => void;
  hide: () => void;
}

export const globalLoadingStore = create<GlobalLoadingState>((set) => ({
  active: false,
  title: 'Loading Eduvia…',
  subtitle: undefined,
  steps: [],
  show: ({ title, subtitle, steps = [] }) =>
    set({ active: true, title, subtitle, steps }),
  hide: () =>
    set({ active: false, title: 'Loading Eduvia…', subtitle: undefined, steps: [] }),
}));
