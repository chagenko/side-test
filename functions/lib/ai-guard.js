"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LIMITS = exports.GLOBAL_DAILY_AI_CALLS = void 0;
exports.isGuest = isGuest;
exports.utcDay = utcDay;
exports.consumeQuota = consumeQuota;
const admin = require("firebase-admin");
const https_1 = require("firebase-functions/v2/https");
if (!admin.apps.length)
    admin.initializeApp();
/**
 * Cost guard for every user-triggered call that can reach the Anthropic API.
 * Two layers:
 *  1. per-user, per-kind daily limit (guests lower)  → stops a single account
 *  2. global daily cap across ALL users             → stops account farming
 *     (unlimited anonymous sign-ups would otherwise bypass layer 1)
 * Scheduled crons are not counted here: they are bounded by the number of users.
 * Hard backstop outside the code: monthly spend limit in the Anthropic Console.
 */
exports.GLOBAL_DAILY_AI_CALLS = 3000;
exports.LIMITS = {
    explainTransit: { member: 20, guest: 5 },
    reading: { member: 5, guest: 3 }, // cache misses only (normal use: 1/day)
    weekly: { member: 3, guest: 0 },
    chart: { member: 5, guest: 5 }, // no AI, but CPU + overwrites chart
};
function isGuest(request) {
    return request.auth?.token.firebase?.sign_in_provider === 'anonymous';
}
function utcDay() {
    return new Date().toISOString().slice(0, 10);
}
/** Throws resource-exhausted when a limit is hit. Counts atomically. */
async function consumeQuota(request, kind, countsTowardsGlobalAi = true) {
    if (!request.auth)
        throw new https_1.HttpsError('unauthenticated', 'Authentication required');
    const db = admin.firestore();
    const day = utcDay();
    const limit = isGuest(request) ? exports.LIMITS[kind].guest : exports.LIMITS[kind].member;
    const userRef = db.doc(`users/${request.auth.uid}/_meta/usage_${kind}`);
    const globalRef = db.doc(`_system/aiUsage_${day}`);
    await db.runTransaction(async (tx) => {
        const [u, g] = await Promise.all([tx.get(userRef), countsTowardsGlobalAi ? tx.get(globalRef) : Promise.resolve(null)]);
        const userCount = u.exists && u.get('date') === day ? u.get('count') : 0;
        if (userCount >= limit)
            throw new https_1.HttpsError('resource-exhausted', 'Daily limit reached');
        if (g) {
            const globalCount = g.exists ? g.get('count') : 0;
            if (globalCount >= exports.GLOBAL_DAILY_AI_CALLS) {
                console.error(`GLOBAL AI CAP HIT (${exports.GLOBAL_DAILY_AI_CALLS}) on ${day}`);
                throw new https_1.HttpsError('resource-exhausted', 'Service busy, please try again tomorrow');
            }
            tx.set(globalRef, { count: globalCount + 1, day }, { merge: true });
        }
        tx.set(userRef, { date: day, count: userCount + 1 }, { merge: true });
    });
}
//# sourceMappingURL=ai-guard.js.map