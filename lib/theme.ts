import AsyncStorage from '@react-native-async-storage/async-storage';
import { useColorScheme } from 'react-native';
import { create } from 'zustand';
import type { ColorScheme } from '../constants/colors';

export type ThemePreference = 'system' | 'light' | 'dark';
const KEY = 'siderea_theme_v1';

interface ThemeStore {
  preference: ThemePreference;
  load: () => Promise<void>;
  setPreference: (p: ThemePreference) => void;
}

export const useThemeStore = create<ThemeStore>((set) => ({
  preference: 'system',
  load: async () => {
    try {
      const v = await AsyncStorage.getItem(KEY);
      if (v === 'light' || v === 'dark' || v === 'system') set({ preference: v });
    } catch { /* keep system */ }
  },
  setPreference: (preference) => {
    set({ preference });
    AsyncStorage.setItem(KEY, preference).catch(() => null);
  },
}));

export function resolveScheme(pref: ThemePreference, system: string | null | undefined): ColorScheme {
  if (pref === 'light' || pref === 'dark') return pref;
  return system === 'dark' ? 'dark' : 'light';
}

/** The scheme the app actually renders in (system setting overridden by the in-app choice). */
export function useResolvedScheme(): ColorScheme {
  const system = useColorScheme();
  const pref = useThemeStore(s => s.preference);
  return resolveScheme(pref, system);
}
