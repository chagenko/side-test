import { cacheGet, cacheSet } from '../lib/offline-cache';
import { useEffect, useRef, useState, useCallback } from 'react';
import { httpsCallable } from 'firebase/functions';
import {
  getDailyReading,
  getGenericHoroscope,
  getTransits,
  getNatalChart,
  getWeeklyReading,
  getUpcomingTransits,
} from '../lib/firebase/firestore';
import { getMoonPhase } from '../lib/astro/moon-phase';
import { useReadingStore } from '../lib/store/reading-store';
import { useUserStore } from '../lib/store/user-store';
import { useJournalStore } from '../lib/store/journal-store';
import { functions } from '../lib/firebase/config';
import type { DailyReading, GenericHoroscope, ZodiacSign } from '../types';

export function todayString(): string {
  return new Date().toISOString().split('T')[0];
}

/** Return the ISO date string for Monday of the week containing today. */
function currentWeekMonday(): string {
  const d = new Date();
  const day = d.getUTCDay(); // 0=Sun, 1=Mon, ..., 6=Sat
  const diffToMonday = day === 0 ? -6 : 1 - day;
  d.setUTCDate(d.getUTCDate() + diffToMonday);
  return d.toISOString().split('T')[0];
}

export function useReading() {
  const { user } = useUserStore();
  const {
    dailyReading,
    genericHoroscope,
    moonPhase,
    weeklyReading,
    upcomingTransits,
    isLoading,
    error,
    setDailyReading,
    setGenericHoroscope,
    setMoonPhase,
    setTransits,
    setWeeklyReading,
    setUpcomingTransits,
    setLoading,
    setError,
  } = useReadingStore();
  const { setActivePrompt } = useJournalStore();

  // Bump this to force a re-fetch (pull-to-refresh)
  const [refreshKey, setRefreshKey] = useState(0);

  // Prevent firing generation multiple times per refresh cycle
  const generationAttempted = useRef(false);

  // Stable primitives to avoid re-running on every object reference change
  const uid        = user?.uid;
  const isPremium  = user?.isPremium ?? false;
  const chartReady = user?.chartReady ?? false;
  const sunSign    = user?.sunSign;

  useEffect(() => {
    if (!uid) return;
    generationAttempted.current = false; // reset when user changes
  }, [uid]);

  useEffect(() => {
    if (!uid) return;

    async function fetchReadings() {
      setLoading(true);
      setError(null);

      const date = todayString();
      const cacheKey = `reading:${uid}:${date}:${isPremium ? 'p' : 'f'}`;
      // Paint the last known reading immediately (offline / slow network)
      const cached = await cacheGet<DailyReading | GenericHoroscope>(cacheKey);
      if (cached) {
        if (isPremium) setDailyReading(cached as DailyReading);
        else setGenericHoroscope(cached as GenericHoroscope);
      }

      try {
        setMoonPhase(getMoonPhase());

        // Fetch transits in background (non-blocking)
        if (uid && chartReady) {
          getTransits(uid, date)
            .then(t => setTransits(t))
            .catch(() => setTransits([]));

          // Fetch upcoming transits (non-blocking)
          getUpcomingTransits(uid)
            .then(t => setUpcomingTransits(t))
            .catch(() => setUpcomingTransits([]));
        }

        if (isPremium) {
          // On refresh (refreshKey > 0) skip cache and generate fresh
          let reading = refreshKey === 0 ? await getDailyReading(uid!, date) : null;

          if (!reading && !generationAttempted.current) {
            generationAttempted.current = true;
            reading = await generateReadingOnDemand();
          }

          setDailyReading(reading ?? (cached as DailyReading | null));
          if (reading) cacheSet(cacheKey, reading);
          if (reading?.reflection) setActivePrompt(reading.reflection);

          // Fetch weekly reading in background (non-blocking)
          if (uid && chartReady) {
            const weekKey = `week_${currentWeekMonday()}`;
            getWeeklyReading(uid, weekKey)
              .then(w => setWeeklyReading(w))
              .catch(() => setWeeklyReading(null));
          }

        } else {
          const resolvedSign = sunSign ?? await resolveSunSignFromChart(uid!);
          let horoscope: GenericHoroscope | null = null;

          if (resolvedSign) {
            horoscope = refreshKey === 0 ? await getGenericHoroscope(resolvedSign, date) : null;

            if (!horoscope && !generationAttempted.current) {
              generationAttempted.current = true;
              const result = await generateReadingOnDemand();
              horoscope = result as GenericHoroscope | null;
            }
          }

          setGenericHoroscope(horoscope ?? (cached as GenericHoroscope | null));
          if (horoscope) cacheSet(cacheKey, horoscope);
          if (horoscope?.reflection) setActivePrompt(horoscope.reflection);
        }
      } catch (err) {
        // Offline with a cached reading: keep showing it, no error state
        if (!cached) setError(err instanceof Error ? err.message : 'Failed to load reading');
      } finally {
        setLoading(false);
      }
    }

    fetchReadings();
  }, [
    uid,
    isPremium,
    chartReady,
    sunSign,
    refreshKey,
    setDailyReading,
    setError,
    setGenericHoroscope,
    setLoading,
    setMoonPhase,
    setTransits,
    setWeeklyReading,
    setUpcomingTransits,
    setActivePrompt,
  ]);

  const refresh = useCallback(() => {
    generationAttempted.current = false;
    setRefreshKey(k => k + 1);
  }, []);

  return { dailyReading, genericHoroscope, moonPhase, weeklyReading, upcomingTransits, isLoading, error, refresh };
}

async function generateReadingOnDemand(): Promise<DailyReading | null> {
  try {
    const fn = httpsCallable<void, { reading: DailyReading }>(functions, 'generateReading');
    const result = await fn();
    return result.data.reading ?? null;
  } catch {
    return null;
  }
}

async function resolveSunSignFromChart(uid: string): Promise<ZodiacSign | null> {
  const chart = await getNatalChart(uid);
  const sunPos = chart?.positions?.find?.(p => p.planet === 'sun');
  return (sunPos?.sign as ZodiacSign) ?? null;
}
