"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.explainTransit = void 0;
const admin = require("firebase-admin");
const https_1 = require("firebase-functions/v2/https");
const params_1 = require("firebase-functions/params");
const sdk_1 = require("@anthropic-ai/sdk");
const models_1 = require("./models");
const ai_guard_1 = require("./ai-guard");
if (!admin.apps.length)
    admin.initializeApp();
const anthropicKey = (0, params_1.defineSecret)('ANTHROPIC_API_KEY');
const PLANETS = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto', 'chiron', 'northnode', 'ascendant', 'midheaven'];
const ASPECTS = ['conjunction', 'opposition', 'trine', 'square', 'sextile', 'quincunx', 'semisextile'];
const SIGNIFICANCE = ['major', 'minor', 'low', 'medium', 'high'];
const SYSTEM_PROMPT = "You are Siderea's astrological guide: warm, wise, psychologically grounded. Western astrology plus Jungian psychology. " +
    'Concrete and actionable. Second person. English. Never give medical, legal or financial advice.';
function cap(s) {
    return s.charAt(0).toUpperCase() + s.slice(1);
}
/**
 * Replaces the old open `callAI` proxy. The prompt is built here from validated,
 * structured transit data — clients can no longer send arbitrary prompts.
 * Per-user daily limit + per-user cache keep cost bounded.
 */
exports.explainTransit = (0, https_1.onCall)({ region: 'europe-west1', secrets: [anthropicKey], maxInstances: 10 }, async (request) => {
    if (!request.auth)
        throw new https_1.HttpsError('unauthenticated', 'Authentication required');
    const uid = request.auth.uid;
    const d = (request.data ?? {});
    const transiting = String(d.transitingPlanet ?? '').toLowerCase();
    const natal = String(d.natalPlanet ?? '').toLowerCase();
    const aspect = String(d.aspectType ?? '').toLowerCase();
    const orb = Number(d.orb);
    const isApplying = d.isApplying === true;
    const significance = String(d.significance ?? 'minor').toLowerCase();
    if (!PLANETS.includes(transiting) || !PLANETS.includes(natal) || !ASPECTS.includes(aspect)
        || !Number.isFinite(orb) || orb < 0 || orb > 15 || !SIGNIFICANCE.includes(significance)) {
        throw new https_1.HttpsError('invalid-argument', 'Invalid transit');
    }
    const db = admin.firestore();
    const today = new Date().toISOString().slice(0, 10);
    const cacheKey = `${today}_${transiting}_${aspect}_${natal}`;
    const cacheRef = db.doc(`users/${uid}/transitExplanations/${cacheKey}`);
    const cached = await cacheRef.get();
    if (cached.exists)
        return { content: cached.get('content'), cached: true };
    await (0, ai_guard_1.consumeQuota)(request, 'explainTransit');
    const prompt = `Explain this astrological transit in 3-4 sentences:
Transit: ${cap(transiting)} ${aspect} natal ${cap(natal)}
Orb: ${orb.toFixed(1)}° (${isApplying ? 'applying' : 'separating'})
Significance: ${significance}

Be warm, specific, and psychologically grounded. Use second person. No jargon without explanation.`;
    const client = new sdk_1.default({ apiKey: anthropicKey.value() });
    let content = '';
    try {
        const msg = await client.messages.create({
            model: models_1.MODEL_FAST,
            max_tokens: 300,
            temperature: 0.5,
            system: SYSTEM_PROMPT,
            messages: [{ role: 'user', content: prompt }],
        });
        content = msg.content[0]?.type === 'text' ? msg.content[0].text : '';
    }
    catch (err) {
        console.error('explainTransit: Anthropic call failed', err);
        throw new https_1.HttpsError('unavailable', 'Explanation temporarily unavailable');
    }
    await cacheRef.set({ content, createdAt: admin.firestore.FieldValue.serverTimestamp() });
    return { content, cached: false };
});
//# sourceMappingURL=explain-transit.js.map