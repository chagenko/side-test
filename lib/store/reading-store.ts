import { create } from 'zustand';
import type { DailyReading, GenericHoroscope, Transit, MoonPhaseInfo, WeeklyReading, UpcomingTransit } from '../../types';

interface ReadingState {
  dailyReading: DailyReading | null;
  genericHoroscope: GenericHoroscope | null;
  transits: Transit[];
  moonPhase: MoonPhaseInfo | null;
  weeklyReading: WeeklyReading | null;
  upcomingTransits: UpcomingTransit[];
  isLoading: boolean;
  error: string | null;

  setDailyReading: (reading: DailyReading | null) => void;
  setGenericHoroscope: (horoscope: GenericHoroscope | null) => void;
  setTransits: (transits: Transit[]) => void;
  setMoonPhase: (moonPhase: MoonPhaseInfo | null) => void;
  setWeeklyReading: (reading: WeeklyReading | null) => void;
  setUpcomingTransits: (transits: UpcomingTransit[]) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
}

export const useReadingStore = create<ReadingState>((set) => ({
  dailyReading: null,
  genericHoroscope: null,
  transits: [],
  moonPhase: null,
  weeklyReading: null,
  upcomingTransits: [],
  isLoading: false,
  error: null,

  setDailyReading: (dailyReading) => set({ dailyReading }),
  setGenericHoroscope: (genericHoroscope) => set({ genericHoroscope }),
  setTransits: (transits) => set({ transits }),
  setMoonPhase: (moonPhase) => set({ moonPhase }),
  setWeeklyReading: (weeklyReading) => set({ weeklyReading }),
  setUpcomingTransits: (upcomingTransits) => set({ upcomingTransits }),
  setLoading: (isLoading) => set({ isLoading }),
  setError: (error) => set({ error }),
}));
