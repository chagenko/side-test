import * as admin from 'firebase-admin';
import { onDocumentWritten, onDocumentCreated } from 'firebase-functions/v2/firestore';
import { applyActivity, dayDiff, isValidDay, type StreakState } from './streak';
import { localDayIn } from './local-day';
import { maybeGrantPass, PASS_STREAK } from './premium';

if (!admin.apps.length) admin.initializeApp();

/** Mood → valence (1 = low, 5 = high). Server-owned so charts can't be skewed by clients. */
export const MOOD_VALENCE: Record<string, number> = { happy: 5, calm: 4, neutral: 3, sad: 2, frustrated: 1 };

const PHASES = ['new', 'waxing-crescent', 'first-quarter', 'waxing-gibbous', 'full', 'waning-gibbous', 'last-quarter', 'waning-crescent'];

export function moonPhaseFrom(sunLon: number, moonLon: number): { angle: number; phase: string } {
  const angle = (((moonLon - sunLon) % 360) + 360) % 360;
  return { angle: Math.round(angle * 10) / 10, phase: PHASES[Math.floor(((angle + 22.5) % 360) / 45)] };
}

/**
 * Count a day for the streak. The day must be the user's local today or yesterday
 * (server-checked in the stored timezone) — back-dated or future entries never count.
 */
export async function registerActivity(uid: string, day: unknown): Promise<StreakState | null> {
  if (!isValidDay(day)) return null;
  const db = admin.firestore();
  const userRef = db.doc(`users/${uid}`);
  return db.runTransaction(async (tx) => {
    const snap = await tx.get(userRef);
    if (!snap.exists) return null;
    const today = localDayIn(snap.get('timezone') as string | undefined);
    const offset = dayDiff(day, today);          // 0 = today, 1 = yesterday
    if (offset < 0 || offset > 1) return null;
    const result = applyActivity(snap.get('streak') as StreakState | undefined, day, snap.get('isPremium') === true);
    if (!result.changed) return result.state;
    tx.set(userRef, { streak: result.state }, { merge: true });
    return result.state;
  }).then(async (state) => {
    // Premium day at a 3-day rhythm (registered users; guests get it after creating an account)
    if (state && state.current >= PASS_STREAK && snapNeedsPass(state)) await maybeGrantPass(uid).catch(() => null);
    return state;
  });
}

/** Cheap pre-check so the auth lookup only runs around the threshold. */
function snapNeedsPass(state: StreakState): boolean {
  return state.current >= PASS_STREAK && state.current <= PASS_STREAK + 30;
}

/** Server-side fields for a check-in. Empty object = nothing to write (prevents trigger loops). */
export async function checkinEnrichment(uid: string, day: string, d: Record<string, unknown>): Promise<Record<string, unknown>> {
  const db = admin.firestore();
  const updates: Record<string, unknown> = {};

  const valence = MOOD_VALENCE[String(d.mood)];
  if (valence !== undefined && d.valence !== valence) updates.valence = valence;

  if (!d.enrichedAt) {
    const [transitsSnap, ephSnap] = await Promise.all([
      db.doc(`users/${uid}/transits/${day}`).get(),
      db.doc(`ephemeris/${day}`).get(),
    ]);
    const transits = (transitsSnap.get('transits') as { transitingPlanet: string; aspectType: string; natalPlanet: string }[] | undefined) ?? [];
    updates.transitIds = transits.slice(0, 30).map(t => `${t.transitingPlanet}_${t.aspectType}_${t.natalPlanet}`);
    const pos = ephSnap.get('positions') as Record<string, { longitude: number }> | undefined;
    if (pos?.sun && pos?.moon) updates.moonPhase = moonPhaseFrom(pos.sun.longitude, pos.moon.longitude).phase;
    updates.enrichedAt = admin.firestore.FieldValue.serverTimestamp();
  }

  return updates;
}

export const onCheckinWritten = onDocumentWritten(
  { document: 'users/{uid}/checkins/{day}', region: 'europe-west1' },
  async (event) => {
    const after = event.data?.after;
    if (!after?.exists) return;
    const { uid, day } = event.params;
    const d = after.data() ?? {};
    const updates = await checkinEnrichment(uid, day, d);
    if (Object.keys(updates).length) await after.ref.set(updates, { merge: true });
    if (!event.data?.before?.exists) await registerActivity(uid, day);
  },
);

export const onJournalCreated = onDocumentCreated(
  { document: 'users/{uid}/journal/{entryId}', region: 'europe-west1' },
  async (event) => {
    await registerActivity(event.params.uid, event.data?.get('date'));
  },
);
