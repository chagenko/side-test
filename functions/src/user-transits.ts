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

// Swiss Eph planet IDs for future-projection scanning (skipping Moon for upcoming forecast — too fast)
const FORECAST_PLANET_IDS: number[] = [0, 2, 3, 4, 5, 6, 7, 8, 9]; // Sun, Mercury, Venus, Mars, Jupiter, Saturn, Uranus, Neptune, Pluto
const FORECAST_PLANET_NAMES = ['sun', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'];

const HOUSE_LABELS: Record<number, string> = {
  1: '1st House', 2: '2nd House', 3: '3rd House', 4: '4th House',
  5: '5th House', 6: '6th House', 7: '7th House', 8: '8th House',
  9: '9th House', 10: '10th House', 11: '11th House', 12: '12th House',
};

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

interface UpcomingTransit {
  date: string;
  daysFromNow: number;
  transitPlanet: string;
  aspect: string;
  natalPlanet: string;
  house?: number;
  houseLabel?: string;
  significance: 'high' | 'medium' | 'low';
  summary: string;
  orb: number;
}

// Minimal static summaries for CF — client-side constants/transit-summaries.ts has the full set
const TRANSIT_SUMMARIES: Record<string, string> = {
  jupiter_conjunction: 'Amplification and growth energy arrives — something here is ready to expand.',
  jupiter_trine:       'A wave of optimism and expansion opens doors in this area of your life.',
  jupiter_sextile:     'A gentle opportunity for growth arrives — reach out and meet it halfway.',
  jupiter_square:      'Growth meets friction — the expansion you want requires you to stretch past comfort.',
  jupiter_opposition:  'Balance is needed between where you are expanding and where you need to let go.',
  saturn_conjunction:  'A defining moment that asks for commitment and long-term thinking.',
  saturn_trine:        'Structure supports you now — build on what you have with confidence.',
  saturn_sextile:      'Discipline pays off; small consistent efforts bring lasting reward.',
  saturn_square:       'Friction that asks you to get serious — this is growth through resistance.',
  saturn_opposition:   'A reality check arrives, inviting you to reckon honestly with your foundations.',
  uranus_conjunction:  'Sudden change or breakthrough energy arrives — expect the unexpected.',
  uranus_trine:        'Innovation flows naturally; welcome the unconventional path that opens.',
  uranus_sextile:      'An unusual opportunity appears — your willingness to adapt is rewarded.',
  uranus_square:       'Disruption challenges your routines; liberation often looks like chaos first.',
  uranus_opposition:   'Tension between stability and freedom asks you to renegotiate familiar structures.',
  neptune_conjunction: 'Dissolution and transcendence — boundaries soften, intuition deepens.',
  neptune_trine:       'Spiritual sensitivity is heightened; creativity and compassion flow easily.',
  neptune_sextile:     'Imagination and intuition offer guidance; trust what arrives in dreams and stillness.',
  neptune_square:      'Confusion or disillusionment asks you to ground yourself before making decisions.',
  neptune_opposition:  'Ideals meet reality; clarity comes through letting go of what was never real.',
  pluto_conjunction:   'Deep transformation is underway — something is ending so something truer can begin.',
  pluto_trine:         'Empowerment flows through aligned intensity; your depths are working for you.',
  pluto_sextile:       'Power and resources move in your favour when you stay true to your core.',
  pluto_square:        'Pressure builds to transform — resistance only intensifies what needs to change.',
  pluto_opposition:    'A confrontation with power, shadow, or loss calls you into deeper wholeness.',
  sun_conjunction:     'Vitality and identity are highlighted — a moment to step into your full expression.',
  sun_trine:           'Energy and confidence flow easily; this is a day to act on what matters.',
  sun_sextile:         'A warm opening for self-expression and connection; take initiative.',
  sun_square:          'Tension between who you are and what is being asked — clarity comes through the friction.',
  sun_opposition:      'A mirror moment — relationships or circumstances reflect something important back to you.',
  venus_conjunction:   'Attraction, pleasure, and connection are heightened here.',
  venus_trine:         'Ease and appreciation flow through your relationships and creative work.',
  venus_sextile:       'A soft opening for love, beauty, and collaboration — reach toward it.',
  venus_square:        'Tension between desire and values; what you want and what you need may differ.',
  venus_opposition:    'Relationship dynamics surface for reconsideration — balance is being renegotiated.',
  mars_conjunction:    'Drive and assertion activate this area — energy is high, direction matters.',
  mars_trine:          'Motivation and action align; momentum builds toward what you are pursuing.',
  mars_sextile:        'Energy is available for initiative — take a purposeful step forward.',
  mars_square:         'Tension between drive and resistance — energy is high, direction matters.',
  mars_opposition:     'A clash between your will and external forces; patience and strategy serve you better than force.',
  mercury_conjunction: 'Thinking sharpens around this area; conversations and insights are significant.',
  mercury_trine:       'Communication flows naturally; ideas connect and articulate themselves with ease.',
  mercury_sextile:     'Good timing for conversation, planning, and putting thoughts into words.',
  mercury_square:      'Mental friction asks you to think more carefully before speaking or deciding.',
  mercury_opposition:  'A difference of perspective arrives — listening carefully reveals something useful.',
};

function getSignificance(transitPlanet: string, aspectType: string): 'high' | 'medium' | 'low' {
  const isMajorPlanet = MAJOR_PLANETS.has(transitPlanet);
  const isHardAspect  = ['conjunction', 'opposition', 'square'].includes(aspectType);
  const isSoftAspect  = ['trine', 'sextile'].includes(aspectType);

  if (isMajorPlanet && isHardAspect) return 'high';
  if (isMajorPlanet && isSoftAspect) return 'medium';
  return 'low';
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
 * Compute the 14-day upcoming transits forecast for a user.
 * Uses swisseph to project each transit planet's position day-by-day.
 * Keeps applying transits within orb ≤ 2°, projects exact date, deduplicates,
 * sorts by date, and limits to 8.
 */
function computeUpcomingTransits(
  swe: Record<string, (...args: unknown[]) => unknown>,
  todayJd: number,
  todayDate: Date,
  natalPositions: StoredPosition[],
): UpcomingTransit[] {
  const seen = new Map<string, UpcomingTransit>(); // key: `planet_aspect_natalPlanet`

  for (let dayOffset = 1; dayOffset <= 14; dayOffset++) {
    const jd = todayJd + dayOffset;

    for (let pi = 0; pi < FORECAST_PLANET_IDS.length; pi++) {
      const planetId   = FORECAST_PLANET_IDS[pi];
      const planetName = FORECAST_PLANET_NAMES[pi];

      const sweFlags = (swe as unknown as Record<string, number>).SEFLG_SPEED;
      const result = swe.swe_calc_ut(jd, planetId, sweFlags) as Record<string, number>;
      if (!('longitude' in result)) continue;

      const transitLon = result.longitude;
      const speed      = result.longitudeSpeed ?? 0;

      for (const natalPos of natalPositions) {
        const natalLon = toLongitude(natalPos.sign, natalPos.degree);

        for (const [aspectName, angle] of Object.entries(ASPECT_ANGLES)) {
          let diff = Math.abs(transitLon - (natalLon + angle));
          if (diff > 180) diff = 360 - diff;
          const orb = diff;

          if (orb > 2) continue;

          // Check applying: orb is decreasing toward zero
          const isApplying = speed > 0
            ? transitLon < (natalLon + angle) % 360
            : transitLon > (natalLon + angle) % 360;

          if (!isApplying) continue;

          // Project exact date
          const daysToExact = Math.abs(speed) > 0.001
            ? Math.round(orb / Math.abs(speed))
            : dayOffset;
          const exactDate = new Date(todayDate);
          exactDate.setUTCDate(exactDate.getUTCDate() + daysToExact);
          const exactDateStr = exactDate.toISOString().split('T')[0];
          const daysFromNow  = Math.max(0, daysToExact);

          const key = `${planetName}_${aspectName}_${natalPos.planet}`;
          const existing = seen.get(key);
          if (!existing || orb < existing.orb) {
            const summaryKey = `${planetName}_${aspectName}`;
            const summary = TRANSIT_SUMMARIES[summaryKey] ?? 'A notable planetary influence is forming.';

            seen.set(key, {
              date:        exactDateStr,
              daysFromNow,
              transitPlanet: planetName,
              aspect:        aspectName,
              natalPlanet:   natalPos.planet,
              house:         natalPos.house,
              houseLabel:    natalPos.house ? HOUSE_LABELS[natalPos.house] : undefined,
              significance:  getSignificance(planetName, aspectName),
              summary,
              orb:           Math.round(orb * 100) / 100,
            });
          }
        }
      }
    }
  }

  return Array.from(seen.values())
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 8);
}

/**
 * Cron 00:20 UTC: Calculate personal daily transits for all users with natal charts.
 * Runs after daily-ephemeris (00:00) and before personal-readings (00:30).
 * Also computes a 14-day upcoming transits forecast per user.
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
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const swe = require('swisseph') as Record<string, (...args: unknown[]) => unknown>;

    const date    = new Date().toISOString().split('T')[0];
    const todayDate = new Date();

    // Compute today's Julian day
    const todayJd = (swe.swe_julday as (y: number, m: number, d: number, h: number, cal: number) => number)(
      todayDate.getUTCFullYear(),
      todayDate.getUTCMonth() + 1,
      todayDate.getUTCDate(),
      0,
      1,
    );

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

            // Today's transits
            const transits = calculateTransits(natalPositions, ephemerisPositions, date);
            await db.doc(`users/${userId}/transits/${date}`).set({
              date,
              transits,
              calculatedAt: admin.firestore.FieldValue.serverTimestamp(),
            });

            // 14-day upcoming transits forecast
            const upcomingTransits = computeUpcomingTransits(swe, todayJd, todayDate, natalPositions);
            await db.doc(`users/${userId}/transits/upcoming`).set({
              updatedAt: admin.firestore.FieldValue.serverTimestamp(),
              transits:  upcomingTransits,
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
