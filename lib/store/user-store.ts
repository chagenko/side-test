import { create } from 'zustand';
import type { UserProfile } from '../../types';

interface UserState {
  user: UserProfile | null;
  isLoaded: boolean;
  setUser: (user: UserProfile | null) => void;
  updateUser: (patch: Partial<UserProfile>) => void;
  setLoaded: (loaded: boolean) => void;
  isPremium: () => boolean;
}

export const useUserStore = create<UserState>((set, get) => ({
  user: null,
  isLoaded: false,

  setUser: (user) => set({ user }),

  updateUser: (patch) =>
    set((state) => ({
      user: state.user ? { ...state.user, ...patch } : (patch as UserProfile),
    })),

  setLoaded: (isLoaded) => set({ isLoaded }),

  isPremium: () => get().user?.isPremium ?? false,
}));
