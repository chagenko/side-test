import { MODEL_READING } from './models';
import { hasPremiumAccess } from './premium';
import { consumeQuota } from './ai-guard';
import * as functions from 'firebase-functions/v2';
import * as admin from 'firebase-admin';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { defineSecret } from 'firebase-functions/params';
import Anthropic from '@anthropic-ai/sdk';

if (!admin.apps.length) admin.initializeApp();

const db = admin.firestore();
const anthropicKey = defineSecret('ANTHROPIC_API_KEY');

const SYSTEM_PROMPT = `You are Siderea's astrological guide — warm, wise, psychologically grounded.
Uses Western astrology + Jungian psychology. Concrete and actionable. No fear-mongering. Second person. English.`;

interface StoredPosition {
  planet: string;
  sign: string;
  degree: number;
  retrograde: boolean;
  house?: number;
}

interface StoredTransit {
  transitingPlanet: string;
  aspectType: string;
  natalPlanet: string;
  orb: number;
  significance: string;
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Return the ISO date string for Monday of the week containing `date`. */
function getMondayOfWeek(date: Date): string {
  const d = new Date(date);
  const day = d.getUTCDay(); // 0=Sun, 1=Mon, ..., 6=Sat
  const diffToMonday = day === 0 ? -6 : 1 - day;
  d.setUTCDate(d.getUTCDate() + diffToMonday);
  return d.toISOString().split('T')[0];
}

/** Format a date range string like "March 24 – March 30, 2026" from a Monday ISO date. */
function formatDateRange(monday: string): string {
  const start = new Date(monday + 'T12:00:00Z');
  const end   = new Date(monday + 'T12:00:00Z');
  end.setUTCDate(end.getUTCDate() + 6);

  const opts: Intl.DateTimeFormatOptions = { month: 'long', day: 'numeric', timeZone: 'UTC' };
  const endOpts: Intl.DateTimeFormatOptions = { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' };

  return `${start.toLocaleDateString('en-US', opts)} – ${end.toLocaleDateString('en-US', endOpts)}`;
}

function buildWeeklyPrompt(
  weekKey: string,
  dateRange: string,
  positions: StoredPosition[],
  ascendant: string,
  transits: StoredTransit[],
): string {
  const sun  = positions.find(p => p.planet === 'sun');
  const moon = positions.find(p => p.planet === 'moon');
  const top5 = transits.slice(0, 5);

  return `Generate a weekly deep-dive reading for the week of ${dateRange} (week key: ${weekKey}).

NATAL CHART:
- Sun: ${capitalize(sun?.sign ?? '?')} (${sun?.degree?.toFixed(1)}°)${sun?.house ? ` House ${sun.house}` : ''}
- Moon: ${capitalize(moon?.sign ?? '?')} (${moon?.degree?.toFixed(1)}°)${moon?.house ? ` House ${moon.house}` : ''}
- Rising: ${capitalize(ascendant)}

ACTIVE TRANSITS THIS WEEK:
${top5.length > 0
  ? top5.map(t => `- ${capitalize(t.transitingPlanet)} ${t.aspectType} natal ${capitalize(t.natalPlanet)} (orb: ${t.orb}°, ${t.significance})`).join('\n')
  : 'No major transits'}

Respond with valid JSON only:
{
  "weekTitle":        "3-5 word thematic title for the week",
  "dateRange":        "${dateRange}",
  "overview":         "3-4 sentences summarising the week's overarching energy",
  "firstHalf":        "3-4 sentences about Monday through Wednesday",
  "secondHalf":       "3-4 sentences about Thursday through Sunday",
  "keyTransit":       "2-3 sentences on the single most important transit this week",
  "challenge":        "1-2 sentences on the main tension or growth edge",
  "opportunity":      "1-2 sentences on the main opening or gift",
  "weeklyReflection": "One contemplative journaling question for the week",
  "weeklyIntention":  "A poetic weekly intention, max 10 words"
}`;
}

async function generateWeeklyReadingForUser(
  userId: string,
  weekKey: string,
  dateRange: string,
  client: Anthropic,
): Promise<void> {
  const [chartSnap, transitsSnap] = await Promise.all([
    db.doc(`users/${userId}/chart/natal`).get(),
    db.doc(`users/${userId}/transits/${new Date().toISOString().split('T')[0]}`).get(),
  ]);

  if (!chartSnap.exists) {
    functions.logger.warn(`No natal chart for user ${userId}`);
    return;
  }

  const chart = chartSnap.data()!;
  const positions: StoredPosition[] = Array.isArray(chart.positions) ? chart.positions : [];
  const ascendant: string = chart.ascendant ?? 'unknown';
  const transits: StoredTransit[] = transitsSnap.exists
    ? (transitsSnap.data()?.transits ?? [])
    : [];

  const prompt = buildWeeklyPrompt(weekKey, dateRange, positions, ascendant, transits);

  const msg = await client.messages.create({
    model:       MODEL_READING,
    max_tokens:  900,
    temperature: 0.7,
    system:      SYSTEM_PROMPT,
    messages:    [{ role: 'user', content: prompt }],
  });

  const raw = msg.content[0].type === 'text' ? msg.content[0].text : '{}';
  const text = raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```\s*$/, '').trim();
  const content = JSON.parse(text) as Record<string, string>;

  await db.doc(`users/${userId}/readings/${weekKey}`).set({
    ...content,
    userId,
    weekStartDate: weekKey.replace('week_', ''),
    dateRange,
    generatedAt: admin.firestore.FieldValue.serverTimestamp(),
  });
}

/**
 * Cron Sunday 22:00 UTC: Generate weekly deep-dive readings for all premium users.
 */
export const generateWeeklyReadings = onSchedule(
  {
    schedule: '0 22 * * 0',
    timeZone: 'UTC',
    region: 'europe-west1',
    timeoutSeconds: 540,
    memory: '512MiB',
    secrets: [anthropicKey],
  },
  async () => {
    const client = new Anthropic({ apiKey: anthropicKey.value() });

    // Next week's Monday
    const nextMonday = new Date();
    nextMonday.setUTCDate(nextMonday.getUTCDate() + 1); // Sunday + 1 = Monday
    const mondayStr = getMondayOfWeek(nextMonday);
    const weekKey   = `week_${mondayStr}`;
    const dateRange = formatDateRange(mondayStr);

    const usersSnap = await db.collection('users')
      .where('isPremium', '==', true)
      .where('onboardingComplete', '==', true)
      .where('chartReady', '==', true)
      .get();

    if (usersSnap.empty) {
      functions.logger.info('No premium users to process for weekly readings');
      return;
    }

    functions.logger.info(`Generating weekly readings for ${usersSnap.size} users (${weekKey})`);

    const BATCH_SIZE = 10;
    const users = usersSnap.docs;

    for (let i = 0; i < users.length; i += BATCH_SIZE) {
      const batch = users.slice(i, i + BATCH_SIZE);

      await Promise.allSettled(
        batch.map(async (userDoc) => {
          const userId = userDoc.id;
          try {
            // Skip if weekly reading already exists
            const existingSnap = await db.doc(`users/${userId}/readings/${weekKey}`).get();
            if (existingSnap.exists) return;

            await generateWeeklyReadingForUser(userId, weekKey, dateRange, client);
          } catch (err) {
            functions.logger.error(`Failed weekly reading for ${userId}`, err);
          }
        }),
      );

      if (i + BATCH_SIZE < users.length) {
        await new Promise(r => setTimeout(r, 2000));
      }
    }

    functions.logger.info(`Weekly readings batch complete for ${weekKey}`);
  },
);

/**
 * HTTPS callable: generate or return the current week's reading on demand (dev testing / manual trigger).
 */
export const generateWeeklyReadingCallable = onCall(
  {
    region: 'europe-west1',
    enforceAppCheck: false,
    secrets: [anthropicKey],
    timeoutSeconds: 60,
  },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'Authentication required');
    }

    const userId = request.auth.uid;

    // Check premium
    const userSnap = await db.doc(`users/${userId}`).get();
    if (!userSnap.exists || !hasPremiumAccess(userSnap.data())) {
      throw new HttpsError('permission-denied', 'Premium required for weekly readings');
    }

    const today     = new Date();
    const mondayStr = getMondayOfWeek(today);
    const weekKey   = `week_${mondayStr}`;
    const dateRange = formatDateRange(mondayStr);

    // Return cached if exists
    const cachedSnap = await db.doc(`users/${userId}/readings/${weekKey}`).get();
    if (cachedSnap.exists) {
      return { reading: cachedSnap.data(), source: 'cache' };
    }

    const client = new Anthropic({ apiKey: anthropicKey.value() });
    await consumeQuota(request, 'weekly');
    await generateWeeklyReadingForUser(userId, weekKey, dateRange, client);

    const freshSnap = await db.doc(`users/${userId}/readings/${weekKey}`).get();
    return { reading: freshSnap.data(), source: 'generated' };
  },
);
