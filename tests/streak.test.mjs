// Streak + check-in enrichment tests. Pure logic runs anywhere; the rest uses the Firestore emulator.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

process.env.GCLOUD_PROJECT = process.env.GCLOUD_PROJECT || 'demo-siderea';
const here = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const S = require('../functions/lib/streak.js');
const { localDayIn } = require('../functions/lib/local-day.js');
const R = require('../functions/lib/rituals.js');
const admin = require('../functions/node_modules/firebase-admin');
const db = admin.firestore();

test('S00 app and server streak logic are byte-identical', () => {
  const a = fs.readFileSync(path.join(here, '..', 'lib', 'streak.ts'), 'utf8');
  const b = fs.readFileSync(path.join(here, '..', 'functions', 'src', 'streak.ts'), 'utf8');
  assert.equal(a, b, 'lib/streak.ts and functions/src/streak.ts drifted apart');
});
test('S01 ISO weeks incl. year boundaries', () => {
  assert.equal(S.isoWeek('2026-12-16'), '2026-W51');
  assert.equal(S.isoWeek('2027-01-01'), '2026-W53');
  assert.equal(S.isoWeek('2024-12-30'), '2025-W01');
  assert.equal(S.isoWeek('2027-01-04'), '2027-W01');
});
test('S02 day validation and arithmetic', () => {
  assert.equal(S.isValidDay('2026-02-30'), false);
  assert.equal(S.isValidDay('2026-12-16'), true);
  assert.equal(S.dayDiff('2026-12-31', '2027-01-01'), 1);
  assert.equal(S.addDays('2026-02-28', 1), '2026-03-01');
});
test('S03 consecutive days count up, same day is idempotent', () => {
  let r = S.applyActivity(null, '2026-12-14', false); assert.equal(r.state.current, 1);
  r = S.applyActivity(r.state, '2026-12-15', false);  assert.equal(r.state.current, 2);
  const same = S.applyActivity(r.state, '2026-12-15', false); assert.equal(same.changed, false);
  const back = S.applyActivity(r.state, '2026-12-10', false); assert.equal(back.changed, false);
});
test('S04 one missed day is bridged by the free weekly freeze, a second is not', () => {
  let st = { current: 5, longest: 5, lastDay: '2026-12-14', freezeWeek: null, freezesUsed: 0 };
  let r = S.applyActivity(st, '2026-12-16', false);            // missed 15th
  assert.equal(r.state.current, 6); assert.equal(r.freezesUsedNow, 1);
  r = S.applyActivity(r.state, '2026-12-18', false);           // missed 17th, same week, no freeze left
  assert.equal(r.state.current, 1); assert.equal(r.state.longest, 6);
});
test('S05 premium gets two freezes per week', () => {
  const st = { current: 5, longest: 5, lastDay: '2026-12-14', freezeWeek: null, freezesUsed: 0 };
  assert.equal(S.applyActivity(st, '2026-12-17', true).state.current, 6);   // 2 missed
  assert.equal(S.applyActivity(st, '2026-12-17', false).state.current, 1);
});
test('S06 freezes reset in a new ISO week', () => {
  const st = { current: 9, longest: 9, lastDay: '2026-12-19', freezeWeek: '2026-W51', freezesUsed: 1 };
  assert.equal(S.applyActivity(st, '2026-12-21', false).state.current, 10); // Mon, new week
});
test('S07 lunar milestones fire exactly once', () => {
  let st = { current: 28, longest: 28, lastDay: '2026-12-15', freezeWeek: null, freezesUsed: 0 };
  const r = S.applyActivity(st, '2026-12-16', false);
  assert.equal(r.milestone.label, 'One lunar cycle');
  assert.equal(S.applyActivity(r.state, '2026-12-17', false).milestone, null);
});
test('S08 display: done today / at risk / covered by freeze / broken', () => {
  const st = { current: 4, longest: 7, lastDay: '2026-12-14', freezeWeek: null, freezesUsed: 0 };
  assert.equal(S.displayStreak(st, '2026-12-14', false).doneToday, true);
  assert.equal(S.displayStreak(st, '2026-12-15', false).atRisk, true);
  const f = S.displayStreak(st, '2026-12-16', false); assert.equal(f.coveredByFreeze, true); assert.equal(f.current, 4);
  const b = S.displayStreak(st, '2026-12-17', false); assert.equal(b.current, 0); assert.equal(b.longest, 7);
});
test('S09 local day honours timezones (00:30 in Berlin is not yesterday)', () => {
  const t = new Date('2026-12-15T23:30:00Z');
  assert.equal(localDayIn('Europe/Berlin', t), '2026-12-16');
  assert.equal(localDayIn('America/New_York', t), '2026-12-15');
  assert.equal(localDayIn('Not/AZone', t), '2026-12-15');
});
test('S10 moon phase from longitudes', () => {
  assert.equal(R.moonPhaseFrom(100, 100).phase, 'new');
  assert.equal(R.moonPhaseFrom(100, 280).phase, 'full');
  assert.equal(R.moonPhaseFrom(350, 80).phase, 'first-quarter');
});

// ── Emulator-backed ──────────────────────────────────────────────────────
const today = localDayIn('Europe/Berlin');
test('S11 registerActivity counts today and is idempotent', async () => {
  await db.doc('users/st1').set({ uid: 'st1', timezone: 'Europe/Berlin' });
  assert.equal((await R.registerActivity('st1', today)).current, 1);
  assert.equal((await R.registerActivity('st1', today)).current, 1);
});
test('S12 back-dated and future days never count (anti-farming)', async () => {
  await db.doc('users/st2').set({ uid: 'st2', timezone: 'Europe/Berlin' });
  assert.equal(await R.registerActivity('st2', S.addDays(today, -5)), null);
  assert.equal(await R.registerActivity('st2', S.addDays(today, 2)), null);
  assert.equal(await R.registerActivity('st2', 'garbage'), null);
  assert.equal((await db.doc('users/st2').get()).get('streak'), undefined);
});
test('S13 enrichment sets valence + transits + moon phase, then becomes a no-op', async () => {
  await db.doc(`users/st3/transits/${today}`).set({ transits: [{ transitingPlanet: 'saturn', aspectType: 'square', natalPlanet: 'sun' }] });
  await db.doc(`ephemeris/${today}`).set({ positions: { sun: { longitude: 264 }, moon: { longitude: 270 } } });
  const u = await R.checkinEnrichment('st3', today, { mood: 'happy', energy: 4 });
  assert.equal(u.valence, 5); assert.deepEqual(u.transitIds, ['saturn_square_sun']); assert.equal(u.moonPhase, 'new');
  const again = await R.checkinEnrichment('st3', today, { mood: 'happy', valence: 5, enrichedAt: 'x' });
  assert.deepEqual(again, {});
  const edited = await R.checkinEnrichment('st3', today, { mood: 'sad', valence: 5, enrichedAt: 'x' });
  assert.deepEqual(edited, { valence: 2 });
});
