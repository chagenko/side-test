import * as functions from 'firebase-functions/v2';
import * as admin from 'firebase-admin';
import { onSchedule } from 'firebase-functions/v2/scheduler';

if (!admin.apps.length) admin.initializeApp();

const db = admin.firestore();

const SIGNS = [
  'aries','taurus','gemini','cancer','leo','virgo',
  'libra','scorpio','sagittarius','capricorn','aquarius','pisces',
];

const ASPECT_ANGLES: Record<string, number> = {
  conjunction: 0, sextile: 60, square: 90, trine: 120, opposition: 180,
};

// Wider orbs for major outer planets, tighter for personal planets
const BASE_ORBS: Record<string, number> = {
  conjunction: 8, sextile: 4, square: 6, trine: 6, opposition: 8,
};

const MAJOR_PLANETS = new Set(['jupiter', 'saturn', 'uranus', 'neptune', 'pluto']);

function signIndex(sign: string): number {
  return SIGNS.indexOf(sign);
}

function toLongitude(sign: string, degree: number): number {
  return signIndex(sign) * 30 + degree;
}

interface StoredPosition {
  planet: string;
  sign: string;
  degree: number;
  retrograde: boolean;
  house?: number;
}

interface EphemerisPosition {
  longitude: number;
  speed: number;
  retrograde: boolean;
}

interface Transit {
  transitingPlanet: string;
  natalPlanet: string;
  aspectType: string;
  exactDate: string;
  orb: number;
  significance: 'major' | 'minor';
  isApplying: boolean;
}

function calculateTransits(
  natalPositions: StoredPosition[],
  ephemerisPositions: Record<string, EphemerisPosition>,
  date: string,
): Transit[] {
  const transits: Transit[] = [];
  const transitPlanets = Object.keys(ephemerisPositions);

  for (const natalPos of natalPositions) {
    const natalLon = toLongitude(natalPos.sign, natalPos.degree);

    for (const transitPlanet of transitPlanets) {
      const ephPos = ephemerisPositions[transitPlanet];
      if (!ephPos) continue;

      const transitLon = ephPos.longitude;
      let diff = Math.abs(transitLon - natalLon);
      if (diff > 180) diff = 360 - diff;

      const isMajor = MAJOR_PLANETS.has(transitPlanet);
      const orbMultiplier = isMajor ? 1.0 : 0.5;

      for (const [aspectName, angle] of Object.entries(ASPECT_ANGLES)) {
        const orb = Math.abs(diff - angle);
        const maxOrb = BASE_ORBS[aspectName] * orbMultiplier;

        if (orb <= maxOrb) {
          // Determine if applying: transiting planet moving toward exact aspect
          const exactLon = natalLon + angle;
          const isApplying = ephPos.speed > 0
            ? transitLon < exactLon % 360
            : transitLon > exactLon % 360;

          transits.push({
            transitingPlanet: transitPlanet,
            natalPlanet:      natalPos.planet,
            aspectType:       aspectName,
            exactDate:        date,
            orb:              Math.round(orb * 100) / 100,
            significance:     isMajor ? 'major' : 'minor',
            isApplying,
          });
        }
      }
    }
  }

  // Sort: major first, then by tightness of orb
  return transits.sort((a, b) => {
    if (a.significance === 'major' && b.significance !== 'major') return -1;
    if (a.significance !== 'major' && b.significance === 'major') return 1;
    return a.orb - b.orb;
  });
}

/**
 * Cron 00:20 UTC: Calculate personal daily transits for all users with natal charts.
 * Runs after daily-ephemeris (00:00) and before personal-readings (00:30).
 */
export const userTransits = onSchedule(
  {
    schedule: '20 0 * * *',
    timeZone: 'UTC',
    region: 'europe-west1',
    timeoutSeconds: 300,
    memory: '512MiB',
  },
  async () => {
    const date = new Date().toISOString().split('T')[0];

    // Load today's ephemeris
    const ephSnap = await db.doc(`ephemeris/${date}`).get();
    if (!ephSnap.exists) {
      functions.logger.error('Ephemeris not found for', date);
      return;
    }
    const ephemerisPositions = ephSnap.data()?.positions as Record<string, EphemerisPosition>;

    // Get all users with completed onboarding and chart ready
    const usersSnap = await db.collection('users')
      .where('onboardingComplete', '==', true)
      .where('chartReady', '==', true)
      .get();

    if (usersSnap.empty) {
      functions.logger.info('No users with charts to process');
      return;
    }

    functions.logger.info(`Calculating transits for ${usersSnap.size} users`);

    const BATCH_SIZE = 20;
    const users = usersSnap.docs;

    for (let i = 0; i < users.length; i += BATCH_SIZE) {
      const batch = users.slice(i, i + BATCH_SIZE);

      await Promise.allSettled(
        batch.map(async (userDoc) => {
          const userId = userDoc.id;
          try {
            const chartSnap = await db.doc(`users/${userId}/chart/natal`).get();
            if (!chartSnap.exists) return;

            const natalPositions = chartSnap.data()?.positions as StoredPosition[] | undefined;
            if (!natalPositions || !Array.isArray(natalPositions)) return;

            const transits = calculateTransits(natalPositions, ephemerisPositions, date);

            await db.doc(`users/${userId}/transits/${date}`).set({
              date,
              transits,
              calculatedAt: admin.firestore.FieldValue.serverTimestamp(),
            });
          } catch (err) {
            functions.logger.error(`Failed transits for ${userId}`, err);
          }
        }),
      );

      if (i + BATCH_SIZE < users.length) {
        await new Promise(r => setTimeout(r, 500));
      }
    }

    functions.logger.info(`Transits calculated for ${date}`);
  },
);
