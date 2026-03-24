import * as functions from 'firebase-functions/v2';
import * as admin from 'firebase-admin';
import { onSchedule } from 'firebase-functions/v2/scheduler';

if (!admin.apps.length) admin.initializeApp();

const db = admin.firestore();

const PLANETS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]; // Swiss Eph IDs: Sun–Pluto
const PLANET_NAMES = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'];

function todayUTC(): string {
  return new Date().toISOString().split('T')[0];
}

/**
 * Cron 00:00 UTC: Calculate and store today's planetary positions.
 * All personal readings and horoscopes depend on this running first.
 */
export const dailyEphemeris = onSchedule(
  { schedule: '0 0 * * *', timeZone: 'UTC', region: 'europe-west1' },
  async () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const swe = require('swisseph');
    const date = todayUTC();
    const now = new Date();

    // Julian day for midnight UTC
    const jd = swe.swe_julday(
      now.getUTCFullYear(),
      now.getUTCMonth() + 1,
      now.getUTCDate(),
      0,
      1, // Gregorian
    );

    const positions: Record<string, { longitude: number; speed: number; retrograde: boolean }> = {};

    for (let i = 0; i < PLANETS.length; i++) {
      const result = swe.swe_calc_ut(jd, PLANETS[i], swe.SEFLG_SPEED);
      if ('longitude' in result) {
        positions[PLANET_NAMES[i]] = {
          longitude: result.longitude,
          speed: result.longitudeSpeed,
          retrograde: result.longitudeSpeed < 0,
        };
      }
    }

    await db.doc(`ephemeris/${date}`).set({
      date,
      positions,
      julianDay: jd,
      calculatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    functions.logger.info(`Ephemeris calculated for ${date}`, { positions: Object.keys(positions) });
  },
);
