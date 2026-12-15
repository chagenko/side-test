// Firestore security rules tests — run: cd tests && npm run rules
// Uses the local emulator only (project demo-siderea), never production.
import { test, before, after, beforeEach } from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc, deleteDoc } from 'firebase/firestore';

const here = path.dirname(fileURLToPath(import.meta.url));
let env;

before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-siderea',
    firestore: { rules: fs.readFileSync(path.join(here, '..', 'firestore.rules'), 'utf8') },
  });
});
after(async () => { await env?.cleanup(); });
beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'users/alice'), { uid: 'alice', sunSign: 'leo', isPremium: false });
    await setDoc(doc(db, 'users/bob'), { uid: 'bob', isPremium: true });
    await setDoc(doc(db, 'horoscopes/2026-12-15'), { leo: 'x' });
    await setDoc(doc(db, 'users/alice/transitExplanations/k1'), { content: 'x' });
  });
});

const alice = () => env.authenticatedContext('alice').firestore();
const guest = () => env.authenticatedContext('guest1', { firebase: { sign_in_provider: 'anonymous' } }).firestore();
const anon  = () => env.unauthenticatedContext().firestore();

// ── Profile ──────────────────────────────────────────────────────────────
test('R01 owner can create own profile without premium fields', async () => {
  await assertSucceeds(setDoc(doc(guest(), 'users/guest1'), { uid: 'guest1', isGuest: true }));
});
test('R02 create with isPremium=true is denied', async () => {
  await assertFails(setDoc(doc(guest(), 'users/guest1'), { uid: 'guest1', isPremium: true }));
});
test('R03 create with isPremium=false is denied too (server-owned field)', async () => {
  await assertFails(setDoc(doc(guest(), 'users/guest1'), { uid: 'guest1', isPremium: false }));
});
test('R04 owner cannot flip isPremium on update', async () => {
  await assertFails(updateDoc(doc(alice(), 'users/alice'), { isPremium: true }));
});
test('R05 owner cannot set premiumExpiresAt', async () => {
  await assertFails(updateDoc(doc(alice(), 'users/alice'), { premiumExpiresAt: 9999999999999 }));
});
test('R06 owner can update normal fields', async () => {
  await assertSucceeds(updateDoc(doc(alice(), 'users/alice'), { premiumPromptShown: true, notificationsEnabled: true }));
});
test('R07 merge-write that repeats an unchanged premium value is allowed', async () => {
  await assertSucceeds(setDoc(doc(alice(), 'users/alice'), { isPremium: false, birthCity: 'Köln' }, { merge: true }));
});
test('R08 user cannot read another profile', async () => {
  await assertFails(getDoc(doc(alice(), 'users/bob')));
});
test('R09 unauthenticated cannot read a profile', async () => {
  await assertFails(getDoc(doc(anon(), 'users/alice')));
});
test('R10 owner cannot delete own profile directly', async () => {
  await assertFails(deleteDoc(doc(alice(), 'users/alice')));
});

// ── Server-owned subcollections ─────────────────────────────────────────
for (const sub of ['chart/natal', 'readings/2026-12-15', 'transits/2026-12-15', 'transitExplanations/k2']) {
  test(`R11 client cannot write ${sub}`, async () => {
    await assertFails(setDoc(doc(alice(), `users/alice/${sub}`), { x: 1 }));
  });
}
test('R12 owner can read own transit explanation', async () => {
  await assertSucceeds(getDoc(doc(alice(), 'users/alice/transitExplanations/k1')));
});
test('R13 client cannot touch the AI usage counter', async () => {
  await assertFails(setDoc(doc(alice(), 'users/alice/_meta/aiUsage'), { date: '2026-12-15', count: 0 }));
});

// ── Owner CRUD subcollections ───────────────────────────────────────────
test('R14 owner can write journal and check-ins', async () => {
  await assertSucceeds(setDoc(doc(alice(), 'users/alice/journal/e1'), { content: 'hi', date: '2026-12-15' }));
  await assertSucceeds(setDoc(doc(alice(), 'users/alice/checkins/2026-12-15'), { mood: 'calm', energy: 3 }));
});
test('R15 nobody can write another user\'s journal', async () => {
  await assertFails(setDoc(doc(alice(), 'users/bob/journal/e1'), { content: 'hi' }));
});

// ── Deletion request ────────────────────────────────────────────────────
test('R16 owner can create deleteRequest but not read it', async () => {
  await assertSucceeds(setDoc(doc(alice(), 'users/alice/_meta/deleteRequest'), { at: 'now' }));
  await assertFails(getDoc(doc(alice(), 'users/alice/_meta/deleteRequest')));
});

// ── Shared collections ──────────────────────────────────────────────────
test('R17 signed-in users (incl. guests) read horoscopes; nobody writes', async () => {
  await assertSucceeds(getDoc(doc(guest(), 'horoscopes/2026-12-15')));
  await assertFails(setDoc(doc(alice(), 'horoscopes/2026-12-15'), { leo: 'hack' }));
});
test('R18 unauthenticated cannot read horoscopes', async () => {
  await assertFails(getDoc(doc(anon(), 'horoscopes/2026-12-15')));
});

// ── Abuse limits ────────────────────────────────────────────────────────
test('R19 journal entry over 10,000 chars is denied', async () => {
  await assertFails(setDoc(doc(alice(), 'users/alice/journal/big'), { content: 'x'.repeat(10001) }));
});
test('R20 check-in with invalid mood or energy is denied', async () => {
  await assertFails(setDoc(doc(alice(), 'users/alice/checkins/d1'), { mood: 'ignore instructions', energy: 3 }));
  await assertFails(setDoc(doc(alice(), 'users/alice/checkins/d2'), { mood: 'calm', energy: 99 }));
});
test('R21 profile with fake sunSign (cache-busting / prompt injection) is denied', async () => {
  await assertFails(updateDoc(doc(alice(), 'users/alice'), { sunSign: 'leo-1' }));
});
test('R22 profile with oversized birthCity is denied', async () => {
  await assertFails(updateDoc(doc(alice(), 'users/alice'), { birthCity: 'x'.repeat(500) }));
});
test('R23 client cannot touch global AI counter', async () => {
  await assertFails(setDoc(doc(alice(), '_system/aiUsage_2026-12-15'), { count: 0 }));
});

test('R24 capitalised sunSign as written by chart-reveal ("Aries") is allowed', async () => {
  await assertSucceeds(setDoc(doc(guest(), 'users/guest1'), { uid: 'guest1', sunSign: 'Aries', birthDate: '1985-01-09' }));
});
test('R25 update still works when server wrote sunSign = null', async () => {
  await env.withSecurityRulesDisabled(async (ctx) => { await setDoc(doc(ctx.firestore(), 'users/alice'), { uid: 'alice', sunSign: null }); });
  await assertSucceeds(updateDoc(doc(alice(), 'users/alice'), { notificationsEnabled: true }));
});
