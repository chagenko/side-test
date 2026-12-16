import { create } from 'zustand';

export interface ToastMsg { id: number; title: string; body?: string; cta?: { label: string; href: string }; tone?: 'default' | 'premium' }

interface ToastStore {
  current: ToastMsg | null;
  show: (t: Omit<ToastMsg, 'id'>) => void;
  hide: () => void;
}

let seq = 0;
export const useToast = create<ToastStore>((set) => ({
  current: null,
  show: (t) => set({ current: { ...t, id: ++seq } }),
  hide: () => set({ current: null }),
}));
