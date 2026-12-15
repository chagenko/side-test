"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.genericHoroscopes = void 0;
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
const SIGNS = [
    'aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo',
    'libra', 'scorpio', 'sagittarius', 'capricorn', 'aquarius', 'pisces',
];
const SYSTEM_PROMPT = `You are Siderea's astrological guide — warm, wise, psychologically grounded. No fear-mongering. Second person. English.`;
async function generateHoroscope(sign, date, ephemerisData, client) {
    const prompt = `Generate a sun-sign horoscope for ${sign} for ${date}.

Today's planetary positions are provided for context. Focus on collective energy for ${sign}.

Respond with valid JSON only:
{
  "headline": "evocative sentence, max 12 words",
  "energy": "2-3 sentences about the day's energy for this sign",
  "focus": "1-2 sentences on where to direct attention",
  "doThis": "starts with 'Embrace'",
  "avoidThis": "starts with 'Release'",
  "reflection": "a contemplative journaling question",
  "intention": "a poetic intention, max 15 words"
}`;
    const msg = await client.messages.create({
        model: models_1.MODEL_FAST,
        max_tokens: 500,
        temperature: 0.6,
        system: SYSTEM_PROMPT,
        messages: [{ role: 'user', content: prompt }],
    });
    const raw = msg.content[0].type === 'text' ? msg.content[0].text : '{}';
    // Strip markdown code fences Claude sometimes wraps around JSON
    const text = raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```\s*$/, '').trim();
    return JSON.parse(text);
}
/**
 * Cron 00:15 UTC: Generate 12 generic sun-sign horoscopes via Claude Haiku.
 */
exports.genericHoroscopes = (0, scheduler_1.onSchedule)({ schedule: '15 0 * * *', timeZone: 'UTC', region: 'europe-west1', secrets: [anthropicKey] }, async () => {
    const client = new sdk_1.default({ apiKey: anthropicKey.value() });
    const date = new Date().toISOString().split('T')[0];
    // Get today's ephemeris
    const ephSnap = await db.doc(`ephemeris/${date}`).get();
    if (!ephSnap.exists) {
        functions.logger.error('Ephemeris not found for', date);
        return;
    }
    const ephemerisData = ephSnap.data();
    // Generate all 12 horoscopes in parallel (batched to avoid rate limits)
    const results = await Promise.allSettled(SIGNS.map(async (sign) => {
        const content = await generateHoroscope(sign, date, ephemerisData, client);
        await db.doc(`horoscopes/${date}_${sign}`).set({
            ...content,
            sign,
            date,
            generatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });
        return sign;
    }));
    const succeeded = results.filter(r => r.status === 'fulfilled').length;
    functions.logger.info(`Generated ${succeeded}/12 horoscopes for ${date}`);
});
//# sourceMappingURL=generic-horoscopes.js.map