import * as admin from 'firebase-admin';
import * as crypto from 'node:crypto';
import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { onSchedule } from 'firebase-functions/v2/scheduler';

if (!admin.apps.length) admin.initializeApp();

/**
 * Contact form (Impressum + in-app). Works without sign-in.
 * Stored in contactMessages (no client access in firestore.rules), deleted after 12 months.
 * Abuse limits: honeypot, 5 per IP per day, 300 per day overall.
 */
export const CONTACT_LIMITS = { perIpPerDay: 5, globalPerDay: 300, minChars: 10, maxChars: 3000, keepDays: 365 };
export const CONTACT_TOPICS = ['support', 'privacy', 'billing', 'feedback', 'other'] as const;

export interface ContactInput { email: string; topic: string; message: string }

const EMAIL = /^[^\s@<>()[\],;:"]{1,64}@[^\s@<>()[\],;:"]{1,190}\.[a-z]{2,24}$/i;

/** Pure validation (unit-tested). Returns the cleaned message or an error code. */
export function validateContact(d: unknown): { ok: true; value: ContactInput } | { ok: false; error: string } {
  const x = (d ?? {}) as Record<string, unknown>;
  if (typeof x.website === 'string' && x.website.trim() !== '') return { ok: false, error: 'spam' };   // honeypot
  const email = typeof x.email === 'string' ? x.email.trim().toLowerCase() : '';
  if (email.length > 254 || !EMAIL.test(email)) return { ok: false, error: 'email' };
  const topic = typeof x.topic === 'string' && (CONTACT_TOPICS as readonly string[]).includes(x.topic) ? x.topic : 'other';
  const message = typeof x.message === 'string' ? x.message.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim() : '';
  if (message.length < CONTACT_LIMITS.minChars) return { ok: false, error: 'short' };
  if (message.length > CONTACT_LIMITS.maxChars) return { ok: false, error: 'long' };
  return { ok: true, value: { email, topic, message } };
}

const hash = (s: string) => crypto.createHash('sha256').update(s).digest('hex').slice(0, 32);

export const submitContact = onCall({ region: 'europe-west1', maxInstances: 3 }, async (request) => {
  const v = validateContact(request.data);
  if (!v.ok) {
    if (v.error === 'spam') return { ok: true };   // pretend success, store nothing
    throw new HttpsError('invalid-argument', v.error);
  }
  const db = admin.firestore();
  const day = new Date().toISOString().slice(0, 10);
  const ipHash = hash(request.rawRequest.ip ?? 'unknown');
  const ipRef = db.doc(`_system/contactQuota_${day}_${ipHash}`);
  const gRef = db.doc(`_system/contactQuota_${day}`);
  await db.runTransaction(async tx => {
    const [a, b] = await Promise.all([tx.get(ipRef), tx.get(gRef)]);
    const ipCount = (a.get('count') as number | undefined) ?? 0;
    const gCount = (b.get('count') as number | undefined) ?? 0;
    if (ipCount >= CONTACT_LIMITS.perIpPerDay || gCount >= CONTACT_LIMITS.globalPerDay) {
      throw new HttpsError('resource-exhausted', 'limit');
    }
    tx.set(ipRef, { count: ipCount + 1 }, { merge: true });
    tx.set(gRef, { count: gCount + 1 }, { merge: true });
    tx.create(db.collection('contactMessages').doc(), {
      ...v.value,
      uid: request.auth?.uid ?? null,
      status: 'new',
      createdAt: Date.now(),
    });
  });
  return { ok: true };
});

/** Daily: delete contact messages older than 12 months. */
export const contactCleanup = onSchedule({ schedule: '30 3 * * *', timeZone: 'UTC', region: 'europe-west1' }, async () => {
  const db = admin.firestore();
  const cutoff = Date.now() - CONTACT_LIMITS.keepDays * 86_400_000;
  const old = await db.collection('contactMessages').where('createdAt', '<', cutoff).limit(400).get();
  if (old.empty) return;
  const batch = db.batch();
  old.docs.forEach(d => batch.delete(d.ref));
  await batch.commit();
});
