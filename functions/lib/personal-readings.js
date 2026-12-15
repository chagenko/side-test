"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.personalReadings = void 0;
const models_1 = require("./models");
const functions = require("firebase-functions/v2");
const admin = require("firebase-admin");
const scheduler_1 = require("firebase-functions/v2/scheduler");
const params_1 = require("firebase-functions/params");
const sdk_1 = require("@anthropic-ai/sdk");
if (!admin.apps.length)
    admin.initializeApp();
const db = admin.firestore();
const anthropicKey = (0, params_1.defineSecret)('ANTHROPIC_API_KEY');
const SYSTEM_PROMPT = `You are Siderea's astrological guide — warm, wise, psychologically grounded.
Uses Western astrology + Jungian psychology. Concrete and actionable. No fear-mongering. Second person. English.
When generating life-area sections (relationships, career, innerWorld), each section MUST reference a DIFFERENT transit from the active transits list.`;
async function generatePersonalReading(userId, chart, transits, date, client) {
    const sun = chart.positions?.find((p) => p.planet === 'sun');
    const moon = chart.positions?.find((p) => p.planet === 'moon');
    const topTransits = transits.slice(0, 5);
    const prompt = `Generate a personalized daily reading for ${date}.

NATAL CHART:
- Sun: ${sun?.sign} (${sun?.degree?.toFixed(1)}°) House ${sun?.house ?? '?'}
- Moon: ${moon?.sign} (${moon?.degree?.toFixed(1)}°) House ${moon?.house ?? '?'}
- Rising: ${chart.ascendant}

ACTIVE TRANSITS TODAY:
${topTransits.map(t => `- ${t.transitingPlanet} ${t.aspectType} natal ${t.natalPlanet} (orb: ${t.orb}°, ${t.significance})`).join('\n') || 'No major transits'}

Respond with valid JSON only:
{
  "headline": "evocative sentence max 12 words",
  "energy": "2-3 sentences about the day's energy",
  "focus": "1-2 sentences on where to direct attention",
  "relationships": "2-3 sentences. Reference Venus, 7th house, or Moon/Venus aspects.",
  "career": "2-3 sentences. Reference Saturn/Mars, 10th house, or Sun aspects.",
  "innerWorld": "2-3 sentences. Reference Moon sign/phase, 12th house, or Neptune.",
  "doThis": "starts with 'Embrace'",
  "avoidThis": "starts with 'Release'",
  "reflection": "a contemplative journaling question",
  "intention": "a poetic intention max 15 words"
}`;
    const msg = await client.messages.create({
        model: models_1.MODEL_READING,
        max_tokens: 1100,
        temperature: 0.7,
        system: SYSTEM_PROMPT,
        messages: [{ role: 'user', content: prompt }],
    });
    const raw = msg.content[0].type === 'text' ? msg.content[0].text : '{}';
    const text = raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```\s*$/, '').trim();
    const content = JSON.parse(text);
    await db.doc(`users/${userId}/readings/${date}`).set({
        ...content,
        userId,
        date,
        isPremium: true,
        generatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });
}
/**
 * Cron 00:30 UTC: Generate personalized readings for all premium users.
 * Batched to stay within Anthropic rate limits.
 */
exports.personalReadings = (0, scheduler_1.onSchedule)({
    schedule: '30 0 * * *',
    timeZone: 'UTC',
    region: 'europe-west1',
    timeoutSeconds: 540,
    memory: '512MiB',
    secrets: [anthropicKey],
}, async () => {
    const client = new sdk_1.default({ apiKey: anthropicKey.value() });
    const date = new Date().toISOString().split('T')[0];
    // Get all premium users
    const usersSnap = await db.collection('users')
        .where('isPremium', '==', true)
        .where('onboardingComplete', '==', true)
        .get();
    if (usersSnap.empty) {
        functions.logger.info('No premium users to process');
        return;
    }
    functions.logger.info(`Processing ${usersSnap.size} premium users`);
    // Process in batches of 10 to respect rate limits
    const BATCH_SIZE = 10;
    const users = usersSnap.docs;
    for (let i = 0; i < users.length; i += BATCH_SIZE) {
        const batch = users.slice(i, i + BATCH_SIZE);
        await Promise.allSettled(batch.map(async (userDoc) => {
            const userId = userDoc.id;
            try {
                const [chartSnap, transitsSnap] = await Promise.all([
                    db.doc(`users/${userId}/chart/natal`).get(),
                    db.doc(`users/${userId}/transits/${date}`).get(),
                ]);
                if (!chartSnap.exists) {
                    functions.logger.warn(`No natal chart for user ${userId}`);
                    return;
                }
                const chart = chartSnap.data();
                const transits = transitsSnap.exists ? (transitsSnap.data()?.transits ?? []) : [];
                await generatePersonalReading(userId, chart, transits, date, client);
            }
            catch (err) {
                functions.logger.error(`Failed reading for ${userId}`, err);
            }
        }));
        // Small delay between batches to avoid rate limits
        if (i + BATCH_SIZE < users.length) {
            await new Promise(r => setTimeout(r, 2000));
        }
    }
    functions.logger.info(`Readings batch complete for ${date}`);
});
//# sourceMappingURL=personal-readings.js.map