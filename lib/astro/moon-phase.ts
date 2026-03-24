import type { MoonPhase, MoonPhaseInfo } from '../../types';

/**
 * Moon phase calculation — runs both client and server side.
 * Uses a pure JS algorithm (no native dependency needed).
 */

// Known new moon: Jan 6, 2000 18:14 UTC — Julian Day 2451549.26
const KNOWN_NEW_MOON_JD = 2451549.26;
const SYNODIC_MONTH = 29.53058867; // days

function dateToJulianDay(date: Date): number {
  const a = Math.floor((14 - (date.getUTCMonth() + 1)) / 12);
  const y = date.getUTCFullYear() + 4800 - a;
  const m = (date.getUTCMonth() + 1) + 12 * a - 3;
  return (
    date.getUTCDate() +
    Math.floor((153 * m + 2) / 5) +
    365 * y +
    Math.floor(y / 4) -
    Math.floor(y / 100) +
    Math.floor(y / 400) -
    32045 +
    date.getUTCHours() / 24
  );
}

function getMoonAge(date: Date): number {
  const jd = dateToJulianDay(date);
  const daysSinceNew = (jd - KNOWN_NEW_MOON_JD) % SYNODIC_MONTH;
  return daysSinceNew < 0 ? daysSinceNew + SYNODIC_MONTH : daysSinceNew;
}

function moonAgeToPhase(age: number): MoonPhase {
  const pct = age / SYNODIC_MONTH;
  if (pct < 0.0625)  return 'new';
  if (pct < 0.1875)  return 'waxingCrescent';
  if (pct < 0.3125)  return 'firstQuarter';
  if (pct < 0.4375)  return 'waxingGibbous';
  if (pct < 0.5625)  return 'full';
  if (pct < 0.6875)  return 'waningGibbous';
  if (pct < 0.8125)  return 'lastQuarter';
  if (pct < 0.9375)  return 'waningCrescent';
  return 'new';
}

export function getMoonPhase(date: Date = new Date()): MoonPhaseInfo {
  const age = getMoonAge(date);
  const phase = moonAgeToPhase(age);
  const illumination = (1 - Math.cos((age / SYNODIC_MONTH) * 2 * Math.PI)) / 2;

  return {
    phase,
    illumination: Math.round(illumination * 100) / 100,
    date: date.toISOString().split('T')[0],
  };
}

export const moonPhaseLabels: Record<MoonPhase, string> = {
  new:            'New Moon',
  waxingCrescent: 'Waxing Crescent',
  firstQuarter:   'First Quarter',
  waxingGibbous:  'Waxing Gibbous',
  full:           'Full Moon',
  waningGibbous:  'Waning Gibbous',
  lastQuarter:    'Last Quarter',
  waningCrescent: 'Waning Crescent',
};
