"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.onJournalCreated = exports.onCheckinWritten = exports.MOOD_VALENCE = void 0;
exports.moonPhaseFrom = moonPhaseFrom;
exports.registerActivity = registerActivity;
exports.checkinEnrichment = checkinEnrichment;
const admin = require("firebase-admin");
const firestore_1 = require("firebase-functions/v2/firestore");
const streak_1 = require("./streak");
const local_day_1 = require("./local-day");
const premium_1 = require("./premium");
if (!admin.apps.length)
    admin.initializeApp();
/** Mood → valence (1 = low, 5 = high). Server-owned so charts can't be skewed by clients. */
exports.MOOD_VALENCE = { happy: 5, calm: 4, neutral: 3, sad: 2, frustrated: 1 };
const PHASES = ['new', 'waxing-crescent', 'first-quarter', 'waxing-gibbous', 'full', 'waning-gibbous', 'last-quarter', 'waning-crescent'];
function moonPhaseFrom(sunLon, moonLon) {
    const angle = (((moonLon - sunLon) % 360) + 360) % 360;
    return { angle: Math.round(angle * 10) / 10, phase: PHASES[Math.floor(((angle + 22.5) % 360) / 45)] };
}
/**
 * Count a day for the streak. The day must be the user's local today or yesterday
 * (server-checked in the stored timezone) — back-dated or future entries never count.
 */
async function registerActivity(uid, day) {
    if (!(0, streak_1.isValidDay)(day))
        return null;
    const db = admin.firestore();
    const userRef = db.doc(`users/${uid}`);
    return db.runTransaction(async (tx) => {
        const snap = await tx.get(userRef);
        if (!snap.exists)
            return null;
        const today = (0, local_day_1.localDayIn)(snap.get('timezone'));
        const offset = (0, streak_1.dayDiff)(day, today); // 0 = today, 1 = yesterday
        if (offset < 0 || offset > 1)
            return null;
        const result = (0, streak_1.applyActivity)(snap.get('streak'), day, snap.get('isPremium') === true);
        if (!result.changed)
            return result.state;
        tx.set(userRef, { streak: result.state }, { merge: true });
        return result.state;
    }).then(async (state) => {
        // Premium day at a 3-day rhythm (registered users; guests get it after creating an account)
        if (state && state.current >= premium_1.PASS_STREAK && snapNeedsPass(state))
            await (0, premium_1.maybeGrantPass)(uid).catch(() => null);
        return state;
    });
}
/** Cheap pre-check so the auth lookup only runs around the threshold. */
function snapNeedsPass(state) {
    return state.current >= premium_1.PASS_STREAK && state.current <= premium_1.PASS_STREAK + 30;
}
/** Server-side fields for a check-in. Empty object = nothing to write (prevents trigger loops). */
async function checkinEnrichment(uid, day, d) {
    const db = admin.firestore();
    const updates = {};
    const valence = exports.MOOD_VALENCE[String(d.mood)];
    if (valence !== undefined && d.valence !== valence)
        updates.valence = valence;
    if (!d.enrichedAt) {
        const [transitsSnap, ephSnap] = await Promise.all([
            db.doc(`users/${uid}/transits/${day}`).get(),
            db.doc(`ephemeris/${day}`).get(),
        ]);
        const transits = transitsSnap.get('transits') ?? [];
        updates.transitIds = transits.slice(0, 30).map(t => `${t.transitingPlanet}_${t.aspectType}_${t.natalPlanet}`);
        const pos = ephSnap.get('positions');
        if (pos?.sun && pos?.moon)
            updates.moonPhase = moonPhaseFrom(pos.sun.longitude, pos.moon.longitude).phase;
        updates.enrichedAt = admin.firestore.FieldValue.serverTimestamp();
    }
    return updates;
}
exports.onCheckinWritten = (0, firestore_1.onDocumentWritten)({ document: 'users/{uid}/checkins/{day}', region: 'europe-west1' }, async (event) => {
    const after = event.data?.after;
    if (!after?.exists)
        return;
    const { uid, day } = event.params;
    const d = after.data() ?? {};
    const updates = await checkinEnrichment(uid, day, d);
    if (Object.keys(updates).length)
        await after.ref.set(updates, { merge: true });
    if (!event.data?.before?.exists)
        await registerActivity(uid, day);
});
exports.onJournalCreated = (0, firestore_1.onDocumentCreated)({ document: 'users/{uid}/journal/{entryId}', region: 'europe-west1' }, async (event) => {
    await registerActivity(event.params.uid, event.data?.get('date'));
});
//# sourceMappingURL=rituals.js.map