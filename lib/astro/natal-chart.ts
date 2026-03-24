/**
 * Natal chart calculation.
 * Uses Swiss Ephemeris (swisseph) — runs server-side in Cloud Functions only.
 * The app reads the result from Firestore (users/{uid}/chart/natal).
 *
 * To use directly (e.g. in Cloud Functions), import swisseph at the top of
 * your function file and call calculateNatalChart().
 */

import type { BirthData } from './types';
import type { NatalChart, PlanetPosition, Aspect, Planet, ZodiacSign, HouseCusp } from '../../types';
import { ASPECT_ANGLES, ASPECT_ORBS, SE_PLANET_IDS } from './types';

// Dynamically import swisseph (only available in Node / Cloud Functions)
async function getSwe() {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return require('swisseph') as typeof import('swisseph');
}

function degreeToSign(degree: number): { sign: ZodiacSign; deg: number } {
  const signs: ZodiacSign[] = [
    'aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo',
    'libra', 'scorpio', 'sagittarius', 'capricorn', 'aquarius', 'pisces',
  ];
  const index = Math.floor(degree / 30) % 12;
  return { sign: signs[index], deg: degree % 30 };
}

function birthDataToJulianDay(data: BirthData): number {
  const [year, month, day] = data.date.split('-').map(Number);
  const [hour, minute] = (data.time ?? '12:00').split(':').map(Number);
  const utHour = hour + minute / 60;
  // This is a simplified Julian day — swisseph provides swe_julday()
  // Replace with proper swe.swe_julday(year, month, day, utHour, 1) in prod
  const a = Math.floor((14 - month) / 12);
  const y = year + 4800 - a;
  const m = month + 12 * a - 3;
  const jd =
    day +
    Math.floor((153 * m + 2) / 5) +
    365 * y +
    Math.floor(y / 4) -
    Math.floor(y / 100) +
    Math.floor(y / 400) -
    32045 +
    utHour / 24;
  return jd;
}

export async function calculateNatalChart(
  userId: string,
  birthData: BirthData,
): Promise<NatalChart> {
  const swe = await getSwe();
  const jd = birthDataToJulianDay(birthData);

  const positions: PlanetPosition[] = [];

  for (const [planetName, planetId] of Object.entries(SE_PLANET_IDS)) {
    const result = swe.swe_calc_ut(jd, planetId, swe.SEFLG_SPEED);
    if ('longitude' in result) {
      const { sign, deg } = degreeToSign(result.longitude);
      const retrograde = result.longitudeSpeed < 0;
      positions.push({
        planet: planetName as Planet,
        sign,
        degree: deg,
        retrograde,
      });
    }
  }

  // House calculation (Placidus)
  const housesResult = swe.swe_houses(
    jd,
    birthData.lat,
    birthData.lon,
    'P', // Placidus
  );

  const houses: HouseCusp[] = [];
  if ('house' in housesResult) {
    housesResult.house.forEach((cusp: number, i: number) => {
      if (i === 0) return; // index 0 unused in Swiss Eph output
      const { sign, deg } = degreeToSign(cusp);
      houses.push({ house: i as HouseCusp['house'], sign, degree: deg });
    });

    // Assign house to each planet
    for (const pos of positions) {
      const planetDeg = Object.entries(SE_PLANET_IDS).find(
        ([name]) => name === pos.planet,
      );
      if (planetDeg) {
        const rawResult = swe.swe_calc_ut(jd, planetDeg[1], swe.SEFLG_SPEED);
        if ('longitude' in rawResult) {
          pos.house = swe.swe_house_pos(
            housesResult.armc,
            birthData.lat,
            (housesResult as unknown as { eps: number }).eps ?? 23.4,
            'P',
            rawResult.longitude,
            0,
          ) as HouseCusp['house'];
        }
      }
    }
  }

  const aspects: Aspect[] = calculateAspects(positions);

  const ascResult = swe.swe_calc_ut(jd, swe.SE_ASC, swe.SEFLG_SPEED);
  const ascLon = 'longitude' in ascResult ? ascResult.longitude : 0;
  const { sign: ascendant, deg: ascendantDegree } = degreeToSign(ascLon);

  const mcResult = swe.swe_calc_ut(jd, swe.SE_MC, swe.SEFLG_SPEED);
  const mcLon = 'longitude' in mcResult ? mcResult.longitude : 0;
  const { sign: midheaven, deg: midheavenDegree } = degreeToSign(mcLon);

  return {
    userId,
    positions,
    aspects,
    ascendant,
    ascendantDegree,
    midheaven,
    midheavenDegree,
    houses,
    generatedAt: new Date().toISOString(),
  };
}

function calculateAspects(positions: PlanetPosition[]): Aspect[] {
  const aspects: Aspect[] = [];

  for (let i = 0; i < positions.length; i++) {
    for (let j = i + 1; j < positions.length; j++) {
      const p1 = positions[i];
      const p2 = positions[j];
      const p1Deg = p1.degree + signs.indexOf(p1.sign) * 30;
      const p2Deg = p2.degree + signs.indexOf(p2.sign) * 30;
      let diff = Math.abs(p1Deg - p2Deg);
      if (diff > 180) diff = 360 - diff;

      for (const [aspectName, angle] of Object.entries(ASPECT_ANGLES)) {
        const orb = Math.abs(diff - angle);
        if (orb <= ASPECT_ORBS[aspectName]) {
          aspects.push({
            planet1: p1.planet,
            planet2: p2.planet,
            type: aspectName as Aspect['type'],
            orb: Math.round(orb * 100) / 100,
            applying: false, // Simplified — would need speed data for accuracy
          });
        }
      }
    }
  }

  return aspects;
}

const signs: ZodiacSign[] = [
  'aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo',
  'libra', 'scorpio', 'sagittarius', 'capricorn', 'aquarius', 'pisces',
];
