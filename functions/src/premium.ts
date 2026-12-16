import * as admin from 'firebase-admin';
import { onCall, HttpsError } from 'firebase-functions/v2/https';

if (!admin.apps.length) admin.initializeApp();

/**
 * "Premium day": a registered user who keeps a 3-day rhythm gets 24 h of Premium, once.
 * Guests are told about it (nudge) and receive it right after creating an account.
 * All fields are server-owned (firestore.rules → premiumFields()).
 */
export const PASS_STREAK = 3;
export const PASS_MS = 24 * 60 * 60 * 1000;

type Doc = Record<string, unknown> | undefined | null;

/** Paid premium OR an active premium day. Use this for every premium gate on the server. */
export function hasPremiumAccess(d: Doc, nowMs = Date.now()): boolean {
  if (!d) return false;
  if (d.isPremium === true) return true;
  const until = d.premiumPassUntil;
  return typeof until === 'number' && until > nowMs;
}

export type PassDecision = 'grant' | 'needs-account' | 'not-yet' | 'used' | 'premium';

/** Pure eligibility check (unit-tested). `streakDays` = current (trigger) or longest (after upgrade). */
export function passDecision(d: Doc, streakDays: number, isAnonymous: boolean): PassDecision {
  if (d?.isPremium === true) return 'premium';
  if (d?.premiumPassUsed === true) return 'used';
  if (streakDays < PASS_STREAK) return 'not-yet';
  if (isAnonymous) return 'needs-account';
  return 'grant';
}

async function isAnonymousUser(uid: string): Promise<boolean> {
  try {
    const u = await admin.auth().getUser(uid);
    return u.providerData.length === 0;
  } catch {
    return true; // unknown → never grant
  }
}

/** Grants the premium day if eligible. Idempotent (transaction + premiumPassUsed). */
export async function maybeGrantPass(uid: string, useLongest = false): Promise<PassDecision> {
  const anonymous = await isAnonymousUser(uid);
  const db = admin.firestore();
  const ref = db.doc(`users/${uid}`);
  return db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) return 'not-yet' as PassDecision;
    const d = snap.data();
    const streak = (d?.streak ?? {}) as { current?: number; longest?: number };
    const days = (useLongest ? streak.longest : streak.current) ?? 0;
    const decision = passDecision(d, days, anonymous);
    if (decision === 'grant') {
      const now = Date.now();
      tx.set(ref, {
        premiumPassUntil: now + PASS_MS,
        premiumPassUsed: true,
        premiumPassGrantedAt: now,
      }, { merge: true });
    }
    return decision;
  });
}

/** Called by the app right after a guest created an account (streak may already be ≥ 3). */
export const claimPremiumPass = onCall({ region: 'europe-west1' }, async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Authentication required');
  if (request.auth.token.firebase?.sign_in_provider === 'anonymous') return { result: 'needs-account' };
  const result = await maybeGrantPass(request.auth.uid, true);
  return { result };
});
