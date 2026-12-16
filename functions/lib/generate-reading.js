"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateReading = void 0;
const models_1 = require("./models");
const premium_1 = require("./premium");
const ai_guard_1 = require("./ai-guard");
const SIGNS = ['aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo', 'libra', 'scorpio', 'sagittarius', 'capricorn', 'aquarius', 'pisces'];
const functions = require("firebase-functions/v2");
const admin = require("firebase-admin");
const https_1 = require("firebase-functions/v2/https");
const params_1 = require("firebase-functions/params");
const sdk_1 = require("@anthropic-ai/sdk");
if (!admin.apps.length)
    admin.initializeApp();
const db = admin.firestore();
const anthropicKey = (0, params_1.defineSecret)('ANTHROPIC_API_KEY');
const SYSTEM_PROMPT = `You are Siderea's astrological guide — warm, wise, psychologically grounded.
Uses Western astrology + Jungian psychology. Concrete and actionable. No fear-mongering. Second person. English.
When generating life-area sections (relationships, career, innerWorld), each section MUST reference a DIFFERENT transit from the active transits list.

CRITICAL LANGUAGE RULE — applies to all main reading fields (headline, energy, focus, relationships, career, innerWorld, doThis, avoidThis, reflection, intention):
Write as a wise, warm friend — not an astrologer. NEVER use astrological jargon in the main text: no "transit", no "house", no "aspect", no "natal", no planet names, no sign names, no aspect types (trine, square, conjunction, etc.), no degree symbols.
Translate everything into human, emotional, specific language. "Something is shifting in how you connect with others" not "Venus is transiting your 7th house."
The technical basis appears ONLY in the separate *Context fields, never in the main text.`;
function capitalize(s) {
    return s.charAt(0).toUpperCase() + s.slice(1);
}
function buildPersonalPrompt(date, positions, ascendant, transits) {
    const sun = positions.find(p => p.planet === 'sun');
    const moon = positions.find(p => p.planet === 'moon');
    const top5 = transits.slice(0, 5);
    // Build compact transit labels for context captions, e.g. "Venus △ Jupiter"
    const ASPECT_SYMBOL = {
        trine: '△', sextile: '⚹', square: '□',
        conjunction: '☌', opposition: '☍',
    };
    const transitLabel = (t) => {
        const sym = ASPECT_SYMBOL[t.aspectType.toLowerCase()] ?? t.aspectType;
        return `${capitalize(t.transitingPlanet)} ${sym} ${capitalize(t.natalPlanet)}`;
    };
    return `Generate a personalized daily reading for ${date}.

NATAL CHART:
- Sun: ${capitalize(sun?.sign ?? '?')} (${sun?.degree?.toFixed(1)}°)${sun?.house ? ` · House ${sun.house}` : ''}
- Moon: ${capitalize(moon?.sign ?? '?')} (${moon?.degree?.toFixed(1)}°)${moon?.house ? ` · House ${moon.house}` : ''}
- Rising: ${capitalize(ascendant)}

ACTIVE TRANSITS TODAY (use these as the astrological basis):
${top5.length > 0
        ? top5.map((t, i) => `${i + 1}. ${transitLabel(t)} (orb: ${t.orb.toFixed(1)}°, ${t.significance})`).join('\n')
        : 'No major transits today — draw from natal chart themes'}

LANGUAGE RULE: Main text fields must use warm, jargon-free language — no planet names, sign names, house numbers, or aspect terms. Speak like a wise friend. All technical detail goes ONLY in the *Context fields.

CONTEXT FIELD FORMAT — compact caption for each section:
- Use aspect symbol: △ trine · ⚹ sextile · □ square · ☌ conjunction · ☍ opposition
- Format: "Planet1 △ Planet2 · House N · Theme" (e.g. "Venus △ Jupiter · House 7 · Partnerships")
- Or for natal placement only: "Moon in Pisces · House 12 · Inner Life"
- Keep under 50 characters. Omit house if not relevant.

Respond with valid JSON only:
{
  "headline": "evocative sentence max 12 words — no jargon",
  "energy": "2-3 sentences about the day's overall feeling and tone — warm, human language only",
  "energyContext": "compact astrological basis, e.g. 'Sun □ Saturn · House 10 · Purpose'",
  "focus": "1-2 sentences on where to direct attention today — warm, human language only",
  "relationships": "2-3 sentences about connection, love, or closeness today — warm, human language only",
  "relationshipsContext": "compact astrological basis, e.g. 'Venus △ Jupiter · House 7 · Partnerships'",
  "career": "2-3 sentences about work, ambition, or daily structure today — warm, human language only",
  "careerContext": "compact astrological basis, e.g. 'Mars ☌ Saturn · House 10 · Ambition'",
  "innerWorld": "2-3 sentences about inner life, emotions, or what's stirring beneath the surface — warm, human language only",
  "innerWorldContext": "compact astrological basis, e.g. 'Moon in Pisces · House 12 · Depths'",
  "doThis": "starts with 'Embrace' — no jargon",
  "avoidThis": "starts with 'Release' — no jargon",
  "reflection": "a contemplative journaling question — warm, accessible",
  "intention": "a poetic intention max 15 words — no jargon"
}`;
}
function buildGenericPrompt(sign, date) {
    return `Generate a sun-sign horoscope for ${sign} for ${date}.

Focus on collective energy for ${capitalize(sign)} today.

Respond with valid JSON only:
{
  "headline": "evocative sentence max 12 words",
  "energy": "2-3 sentences about the day's energy for this sign",
  "focus": "1-2 sentences on where to direct attention",
  "doThis": "starts with 'Embrace'",
  "avoidThis": "starts with 'Release'",
  "reflection": "a contemplative journaling question",
  "intention": "a poetic intention max 15 words"
}`;
}
/**
 * HTTPS callable: generate today's reading for the authenticated user.
 * Returns cached reading if one already exists. Generates on-demand otherwise.
 * Premium users get personalized readings (Sonnet), free users get sun-sign horoscopes (Haiku).
 */
exports.generateReading = (0, https_1.onCall)({
    region: 'europe-west1',
    enforceAppCheck: false,
    secrets: [anthropicKey],
    timeoutSeconds: 60,
}, async (request) => {
    if (!request.auth) {
        throw new https_1.HttpsError('unauthenticated', 'Authentication required');
    }
    const userId = request.auth.uid;
    const date = new Date().toISOString().split('T')[0];
    const client = new sdk_1.default({ apiKey: anthropicKey.value() });
    // Load user profile
    const userSnap = await db.doc(`users/${userId}`).get();
    if (!userSnap.exists) {
        throw new https_1.HttpsError('not-found', 'User profile not found');
    }
    const userProfile = userSnap.data();
    const isPremium = (0, premium_1.hasPremiumAccess)(userProfile);
    if (isPremium) {
        // ── Personal reading ──────────────────────────────────────────────────
        // Return cached if exists
        const cachedSnap = await db.doc(`users/${userId}/readings/${date}`).get();
        if (cachedSnap.exists) {
            return { reading: cachedSnap.data(), source: 'cache' };
        }
        // Need natal chart
        await (0, ai_guard_1.consumeQuota)(request, 'reading');
        const chartSnap = await db.doc(`users/${userId}/chart/natal`).get();
        if (!chartSnap.exists) {
            throw new https_1.HttpsError('failed-precondition', 'Natal chart not found. Complete onboarding first.');
        }
        const chart = chartSnap.data();
        const positions = Array.isArray(chart.positions) ? chart.positions : [];
        const ascendant = chart.ascendant ?? 'unknown';
        // Load today's transits (optional — reading still works without them)
        const transitsSnap = await db.doc(`users/${userId}/transits/${date}`).get();
        const transits = transitsSnap.exists
            ? (transitsSnap.data()?.transits ?? [])
            : [];
        const prompt = buildPersonalPrompt(date, positions, ascendant, transits);
        const msg = await client.messages.create({
            model: models_1.MODEL_READING,
            max_tokens: 1400,
            temperature: 0.7,
            system: SYSTEM_PROMPT,
            messages: [{ role: 'user', content: prompt }],
        });
        const raw = msg.content[0].type === 'text' ? msg.content[0].text : '{}';
        const text = raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```\s*$/, '').trim();
        let content;
        try {
            content = JSON.parse(text);
        }
        catch {
            throw new https_1.HttpsError('internal', 'AI returned invalid JSON');
        }
        const reading = {
            ...content,
            userId,
            date,
            isPremium: true,
            generatedAt: admin.firestore.FieldValue.serverTimestamp(),
        };
        await db.doc(`users/${userId}/readings/${date}`).set(reading);
        functions.logger.info(`Personal reading generated for ${userId} on ${date}`);
        return { reading: content, source: 'generated' };
    }
    else {
        // ── Generic sun-sign horoscope ─────────────────────────────────────────
        // sunSign is client-writable: never trust it as a cache key or prompt input
        const rawSign = String(userProfile.sunSign ?? 'aries').toLowerCase();
        if (!SIGNS.includes(rawSign))
            throw new https_1.HttpsError('failed-precondition', 'Invalid sun sign');
        const sunSign = rawSign;
        // Return cached if exists
        const cacheId = `${date}_${sunSign}`;
        const cachedSnap = await db.doc(`horoscopes/${cacheId}`).get();
        if (cachedSnap.exists) {
            return { reading: cachedSnap.data(), source: 'cache' };
        }
        await (0, ai_guard_1.consumeQuota)(request, 'reading');
        const prompt = buildGenericPrompt(sunSign, date);
        const msg = await client.messages.create({
            model: models_1.MODEL_FAST,
            max_tokens: 500,
            temperature: 0.6,
            system: SYSTEM_PROMPT,
            messages: [{ role: 'user', content: prompt }],
        });
        const raw = msg.content[0].type === 'text' ? msg.content[0].text : '{}';
        const text = raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```\s*$/, '').trim();
        let content;
        try {
            content = JSON.parse(text);
        }
        catch {
            throw new https_1.HttpsError('internal', 'AI returned invalid JSON');
        }
        const horoscope = {
            ...content,
            sign: sunSign,
            date,
            generatedAt: admin.firestore.FieldValue.serverTimestamp(),
        };
        await db.doc(`horoscopes/${cacheId}`).set(horoscope);
        functions.logger.info(`Horoscope generated for sign ${sunSign} on ${date}`);
        return { reading: content, source: 'generated' };
    }
});
//# sourceMappingURL=generate-reading.js.map