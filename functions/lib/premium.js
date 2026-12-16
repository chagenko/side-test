"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.claimPremiumPass = exports.PASS_MS = exports.PASS_STREAK = void 0;
exports.hasPremiumAccess = hasPremiumAccess;
exports.passDecision = passDecision;
exports.maybeGrantPass = maybeGrantPass;
const admin = require("firebase-admin");
const https_1 = require("firebase-functions/v2/https");
if (!admin.apps.length)
    admin.initializeApp();
/**
 * "Premium day": a registered user who keeps a 3-day rhythm gets 24 h of Premium, once.
 * Guests are told about it (nudge) and receive it right after creating an account.
 * All fields are server-owned (firestore.rules → premiumFields()).
 */
exports.PASS_STREAK = 3;
exports.PASS_MS = 24 * 60 * 60 * 1000;
/** Paid premium OR an active premium day. Use this for every premium gate on the server. */
function hasPremiumAccess(d, nowMs = Date.now()) {
    if (!d)
        return false;
    if (d.isPremium === true)
        return true;
    const until = d.premiumPassUntil;
    return typeof until === 'number' && until > nowMs;
}
/** Pure eligibility check (unit-tested). `streakDays` = current (trigger) or longest (after upgrade). */
function passDecision(d, streakDays, isAnonymous) {
    if (d?.isPremium === true)
        return 'premium';
    if (d?.premiumPassUsed === true)
        return 'used';
    if (streakDays < exports.PASS_STREAK)
        return 'not-yet';
    if (isAnonymous)
        return 'needs-account';
    return 'grant';
}
async function isAnonymousUser(uid) {
    try {
        const u = await admin.auth().getUser(uid);
        return u.providerData.length === 0;
    }
    catch {
        return true; // unknown → never grant
    }
}
/** Grants the premium day if eligible. Idempotent (transaction + premiumPassUsed). */
async function maybeGrantPass(uid, useLongest = false) {
    const anonymous = await isAnonymousUser(uid);
    const db = admin.firestore();
    const ref = db.doc(`users/${uid}`);
    return db.runTransaction(async (tx) => {
        const snap = await tx.get(ref);
        if (!snap.exists)
            return 'not-yet';
        const d = snap.data();
        const streak = (d?.streak ?? {});
        const days = (useLongest ? streak.longest : streak.current) ?? 0;
        const decision = passDecision(d, days, anonymous);
        if (decision === 'grant') {
            const now = Date.now();
            tx.set(ref, {
                premiumPassUntil: now + exports.PASS_MS,
                premiumPassUsed: true,
                premiumPassGrantedAt: now,
            }, { merge: true });
        }
        return decision;
    });
}
/** Called by the app right after a guest created an account (streak may already be ≥ 3). */
exports.claimPremiumPass = (0, https_1.onCall)({ region: 'europe-west1' }, async (request) => {
    if (!request.auth)
        throw new https_1.HttpsError('unauthenticated', 'Authentication required');
    if (request.auth.token.firebase?.sign_in_provider === 'anonymous')
        return { result: 'needs-account' };
    const result = await maybeGrantPass(request.auth.uid, true);
    return { result };
});
//# sourceMappingURL=premium.js.map