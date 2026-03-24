import { create } from 'zustand';
import type { DailyReading, GenericHoroscope, Transit, MoonPhaseInfo } from '../../types';

interface ReadingState {
  dailyReading: DailyReading | null;
  genericHoroscope: GenericHoroscope | null;
  transits: Transit[];
  moonPhase: MoonPhaseInfo | null;
  isLoading: boolean;
  error: string | null;

  setDailyReading: (reading: DailyReading | null) => void;
  setGenericHoroscope: (horoscope: GenericHoroscope | null) => void;
  setTransits: (transits: Transit[]) => void;
  setMoonPhase: (moonPhase: MoonPhaseInfo | null) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
}

export const useReadingStore = create<ReadingState>((set) => ({
  dailyReading: null,
  genericHoroscope: null,
  transits: [],
  moonPhase: null,
  isLoading: false,
  error: null,

  setDailyReading: (dailyReading) => set({ dailyReading }),
  setGenericHoroscope: (genericHoroscope) => set({ genericHoroscope }),
  setTransits: (transits) => set({ transits }),
  setMoonPhase: (moonPhase) => set({ moonPhase }),
  setLoading: (isLoading) => set({ isLoading }),
  setError: (error) => set({ error }),
}));
