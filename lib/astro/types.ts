// Re-export from root types for convenience; astro-specific internals live here.
export type { Planet, ZodiacSign, House, AspectType, PlanetPosition, Aspect, NatalChart, Transit, MoonPhase, MoonPhaseInfo } from '../../types';

// Swiss Ephemeris planet IDs
export const SE_PLANET_IDS = {
  sun:     0,
  moon:    1,
  mercury: 2,
  venus:   3,
  mars:    4,
  jupiter: 5,
  saturn:  6,
  uranus:  7,
  neptune: 8,
  pluto:   9,
} as const;

// Aspect orb tolerances (degrees)
export const ASPECT_ORBS: Record<string, number> = {
  conjunction: 8,
  opposition:  8,
  trine:       6,
  square:      6,
  sextile:     4,
};

// Aspect angles
export const ASPECT_ANGLES: Record<string, number> = {
  conjunction: 0,
  sextile:     60,
  square:      90,
  trine:       120,
  opposition:  180,
};

export interface BirthData {
  date: string;       // YYYY-MM-DD
  time?: string;      // HH:MM (undefined = unknown, use noon)
  lat: number;
  lon: number;
  timezone: string;   // IANA
}
