// Creates sandbox test personas with realistic history in the STAGING project only.
// Needs: .env.staging (web API key) and admin credentials:  gcloud auth application-default login
// Each persona: email account (@test.siderea.app), profile + privacy choices, real chart via
// calculateChart, 30 days of check-ins/journal, a streak state. Prints logins at the end.
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const admin = require('../functions/node_modules/firebase-admin');

const env = Object.fromEntries(fs.readFileSync(new URL('../.env.staging', import.meta.url), 'utf8').split('\n')
  .filter(l => l.includes('=') && !l.trim().startsWith('#')).map(l => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim()]));
const PROJECT = env.EXPO_PUBLIC_FIREBASE_PROJECT_ID, KEY = env.EXPO_PUBLIC_FIREBASE_API_KEY;
if (!PROJECT?.includes('staging')) { console.error('Refusing to seed a non-staging project:', PROJECT); process.exit(1); }

admin.initializeApp({ projectId: PROJECT });
const db = admin.firestore(), auth = admin.auth();
const PASSWORD = 'Sandbox-2026!';
const MOODS = ['happy', 'calm', 'neutral', 'sad', 'frustrated'];
const day = (offset) => new Date(Date.now() - offset * 86_400_000).toISOString().slice(0, 10);

const PERSONAS = [
  { id: 'mara',  name: 'Mara',  note: 'New user, curious, no birth time, free',              birthDate: '1997-04-21', birthTime: null,    lat: 52.52, lon: 13.40, tz: 'Europe/Berlin',  premium: false, days: 0,  streak: 0,  mood: false, analytics: true  },
  { id: 'jonas', name: 'Jonas', note: 'Skeptic, premium, journals daily, 34-day rhythm',      birthDate: '1985-09-02', birthTime: '06:40', lat: 48.14, lon: 11.58, tz: 'Europe/Berlin',  premium: true,  days: 34, streak: 34, mood: true,  analytics: false },
  { id: 'leyla', name: 'Leyla', note: 'Missed 2 days, freeze case, free',                      birthDate: '1990-12-24', birthTime: '23:15', lat: 50.94, lon: 6.96,  tz: 'Europe/Berlin',  premium: false, days: 12, streak: 9,  mood: true,  analytics: true, gap: 2 },
  { id: 'ava',   name: 'Ava',   note: 'Southern hemisphere, premium, 29-day lunar milestone', birthDate: '1993-06-11', birthTime: '14:05', lat: -33.87, lon: 151.21, tz: 'Australia/Sydney', premium: true, days: 29, streak: 28, mood: true, analytics: true },
  { id: 'tom',   name: 'Tom',   note: 'Declined all optional data (only required)',           birthDate: '1979-02-28', birthTime: '12:00', lat: 53.55, lon: 9.99,  tz: 'Europe/Berlin',  premium: false, days: 0,  streak: 0,  mood: false, analytics: false },
];

async function signIn(email) {
  const r = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${KEY}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, password: PASSWORD, returnSecureToken: true }) });
  return (await r.json()).idToken;
}

for (const p of PERSONAS) {
  const email = `${p.id}@test.siderea.app`;
  let user;
  try { user = await auth.getUserByEmail(email); } catch { user = await auth.createUser({ email, password: PASSWORD, displayName: p.name }); }
  const uid = user.uid;
  const at = new Date().toISOString();
  await db.doc(`users/${uid}`).set({
    uid, email, displayName: p.name, birthDate: p.birthDate, birthTime: p.birthTime ?? undefined,
    birthLat: p.lat, birthLon: p.lon, birthTimezone: p.tz, timezone: p.tz, intents: ['self-discovery'],
    onboardingComplete: true, isPremium: p.premium, premiumSource: p.premium ? 'dev' : null,
    privacyConsent: { version: 1, at, analytics: p.analytics, moodData: p.mood },
    analyticsOptOut: !p.analytics, healthDataConsent: p.mood ? { version: 1, at } : null,
    isTestPersona: true, createdAt: at,
  }, { merge: true, ignoreUndefinedProperties: true });

  // Real chart + Soul Season through the deployed function
  const token = await signIn(email);
  const res = await fetch(`https://europe-west1-${PROJECT}.cloudfunctions.net/calculateChart`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` }, body: JSON.stringify({ data: { birthDate: p.birthDate, birthTime: p.birthTime ?? undefined, birthLat: p.lat, birthLon: p.lon, birthTimezone: p.tz } }) });
  if (!res.ok) console.warn(`  ${p.name}: calculateChart ${res.status}`);

  // History (older than yesterday → the trigger never counts it; streak is set explicitly below)
  const batch = db.batch();
  for (let i = 2; i < p.days + 2; i++) {
    if (p.gap && i <= p.gap + 1) continue;
    const d = day(i);
    if (p.mood) batch.set(db.doc(`users/${uid}/checkins/${d}`), { userId: uid, date: d, mood: MOODS[i % 5], energy: 1 + (i * 7) % 5, valence: 5 - (i % 5), enrichedAt: at, createdAt: at, updatedAt: at });
    if (i % 2 === 0) batch.set(db.doc(`users/${uid}/journal/seed_${d}`), { id: `seed_${d}`, userId: uid, date: d, content: `Seed entry for ${d}: a quiet day with a clear thought.`, createdAt: at, updatedAt: at });
  }
  await batch.commit();
  if (p.streak) await db.doc(`users/${uid}`).set({ streak: { current: p.streak, longest: Math.max(p.streak, 12), lastDay: day(p.gap ? p.gap + 1 : 1), freezeWeek: null, freezesUsed: 0, lastMilestone: null, lastMilestoneDay: null } }, { merge: true });
  console.log(`${p.name.padEnd(6)} ${email.padEnd(28)} ${p.note}`);
}
console.log(`\nPassword for all personas: ${PASSWORD}\nSandbox: https://${PROJECT}.web.app`);
process.exit(0);
