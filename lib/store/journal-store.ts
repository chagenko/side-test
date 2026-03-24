import { create } from 'zustand';
import type { JournalEntry } from '../../types';

interface JournalState {
  entries: JournalEntry[];
  activePrompt: string | null;
  isLoading: boolean;

  setEntries: (entries: JournalEntry[]) => void;
  addEntry: (entry: JournalEntry) => void;
  updateEntry: (id: string, patch: Partial<JournalEntry>) => void;
  removeEntry: (id: string) => void;
  setActivePrompt: (prompt: string | null) => void;
  setLoading: (loading: boolean) => void;
}

export const useJournalStore = create<JournalState>((set) => ({
  entries: [],
  activePrompt: null,
  isLoading: false,

  setEntries: (entries) => set({ entries }),

  addEntry: (entry) =>
    set((state) => ({ entries: [entry, ...state.entries] })),

  updateEntry: (id, patch) =>
    set((state) => ({
      entries: state.entries.map((e) =>
        e.id === id ? { ...e, ...patch, updatedAt: new Date().toISOString() } : e,
      ),
    })),

  removeEntry: (id) =>
    set((state) => ({ entries: state.entries.filter((e) => e.id !== id) })),

  setActivePrompt: (activePrompt) => set({ activePrompt }),
  setLoading: (isLoading) => set({ isLoading }),
}));
