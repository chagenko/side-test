/**
 * Transit calculation — runs server-side in Cloud Functions.
 * App reads transit data from Firestore (users/{uid}/transits/{date}).
 */

import type { NatalChart, Transit, Planet } from '../../types';
import { ASPECT_ANGLES, ASPECT_ORBS, SE_PLANET_IDS } from './types';

async function getSwe() {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return require('swisseph') as typeof import('swisseph');
}

function birthDataToJulianDay(date: string, time = '00:00'): number {
  const [year, month, day] = date.split('-').map(Number);
  const [hour, minute] = time.split(':').map(Number);
  const utHour = hour + minute / 60;
  const a = Math.floor((14 - month) / 12);
  const y = year + 4800 - a;
  const m = month + 12 * a - 3;
  return (
    day +
    Math.floor((153 * m + 2) / 5) +
    365 * y +
    Math.floor(y / 4) -
    Math.floor(y / 100) +
    Math.floor(y / 400) -
    32045 +
    utHour / 24
  );
}

// Planets considered for transits (outer planets create longer-lasting effects)
const TRANSIT_PLANETS: Planet[] = [
  'moon', 'sun', 'mercury', 'venus', 'mars',
  'jupiter', 'saturn', 'uranus', 'neptune', 'pluto',
];

const MAJOR_PLANETS: Planet[] = ['jupiter', 'saturn', 'uranus', 'neptune', 'pluto'];

export async function calculateDailyTransits(
  date: string,
  natalChart: NatalChart,
): Promise<Transit[]> {
  const swe = await getSwe();
  const jd = birthDataToJulianDay(date);
  const transits: Transit[] = [];

  // Get current positions of transiting planets
  const currentPositions: Record<Planet, number> = {} as Record<Planet, number>;
  for (const planet of TRANSIT_PLANETS) {
    const result = swe.swe_calc_ut(jd, SE_PLANET_IDS[planet], swe.SEFLG_SPEED);
    if ('longitude' in result) {
      currentPositions[planet] = result.longitude;
    }
  }

  // Compare to natal positions
  for (const natalPos of natalChart.positions) {
    const natalLon = natalPos.degree + indexOf(natalPos.sign) * 30;

    for (const transitPlanet of TRANSIT_PLANETS) {
      const transitLon = currentPositions[transitPlanet];
      if (transitLon === undefined) continue;

      let diff = Math.abs(transitLon - natalLon);
      if (diff > 180) diff = 360 - diff;

      for (const [aspectName, angle] of Object.entries(ASPECT_ANGLES)) {
        const orb = Math.abs(diff - angle);
        const maxOrb = MAJOR_PLANETS.includes(transitPlanet)
          ? ASPECT_ORBS[aspectName]
          : ASPECT_ORBS[aspectName] * 0.5;

        if (orb <= maxOrb) {
          transits.push({
            transitingPlanet: transitPlanet,
            natalPlanet: natalPos.planet,
            aspectType: aspectName as Transit['aspectType'],
            exactDate: date,
            orb: Math.round(orb * 100) / 100,
            significance: MAJOR_PLANETS.includes(transitPlanet) ? 'major' : 'minor',
            isApplying: false, // Simplified
          });
        }
      }
    }
  }

  return transits.sort((a, b) => {
    if (a.significance === 'major' && b.significance === 'minor') return -1;
    if (a.significance === 'minor' && b.significance === 'major') return 1;
    return a.orb - b.orb;
  });
}

const SIGNS = [
  'aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo',
  'libra', 'scorpio', 'sagittarius', 'capricorn', 'aquarius', 'pisces',
];

function indexOf(sign: string): number {
  return SIGNS.indexOf(sign);
}
