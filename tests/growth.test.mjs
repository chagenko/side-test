// Push rules, Premium day, A/B switch, tracking helpers, share text (no emulator).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const here = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const ts = require('../node_modules/typescript');
const cache = {};
const load = (rel) => {
  if (cache[rel]) return cache[rel];
  const file = path.join(here, '..', rel);
  const js = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const m = { exports: {} };
  const req = (id) => {
    if (id === './analytics') return { setSuperProperties() {}, track() {} };
    if (id.startsWith('.')) { const p = path.relative(path.join(here, '..'), path.resolve(path.dirname(file), id)); return load(p.endsWith('.ts') ? p : `${p}.ts`); }
    if (id === '@react-native-async-storage/async-storage') return { default: { getItem: async () => null, setItem: async () => null } };
    return require(id);
  };
  new Function('module', 'exports', 'require', js)(m, m.exports, req);
  return (cache[rel] = m.exports);
};

// Backend modules from the compiled build (cd functions && npm run build)
const P = require('../functions/lib/push-plan.js');
const C = require('../functions/lib/push-copy.js');
const PR = require('../functions/lib/premium.js');
const X = load('lib/experiments.ts');
const A = load('lib/analytics-logic.ts');
const PP = load('lib/premium-pass.ts');
const N = load('lib/guest-nudge-logic.ts');
const CH = load('lib/premium-challenge.ts');

const vars = { weekday: 'Thursday', sign: 'Capricorn', headline: 'Slow is smooth today', moonPhase: 'Waxing Crescent', streak: 4 };
const base = (o = {}) => ({
  uid: 'u1', now: Date.parse('2026-12-17T07:00:00Z'), localDay: '2026-12-17', localHour: 8, weekday: 4,
  pushHour: 8, prefs: {}, isPremium: false, isGuest: false,
  streak: { current: 4, longest: 4, lastDay: '2026-12-16' }, yesterday: '2026-12-16',
  lastOpenedAt: undefined, openedToday: false, daysSinceActive: 1, lunar: null, transit: null,
  weeklyReady: false, soulPhase: undefined, passUntil: undefined, vars, ...o,
});

test('P01 two slots in local time: morning (pushHour 6–11, default 8) and 19:00', () => {
  assert.equal(P.slotFor(8, undefined), 'morning');
  assert.equal(P.slotFor(7, 7), 'morning');
  assert.equal(P.slotFor(8, 3), 'morning');          // invalid hour falls back to 8
  assert.equal(P.slotFor(19, 8), 'evening');
  for (const h of [0, 3, 12, 15, 21, 22, 23]) assert.equal(P.slotFor(h, 8), null, `hour ${h}`);
});
test('P02 morning push carries today\'s content and changes text day to day', () => {
  const a = P.planPush(base(), {});
  assert.equal(a.kind, 'morning'); assert.equal(a.url, '/today'); assert.ok(!/undefined/.test(a.title + a.body));
  // same variant is never used two days in a row
  let s = P.nextPushState({}, base(), a), last = a.variant;
  for (let d = 18; d <= 28; d++) {
    const inp = base({ localDay: `2026-12-${d}`, yesterday: `2026-12-${d - 1}`, lastOpenedAt: Date.parse('2026-12-17T07:00:00Z') + 1 }); // user opens the app daily (no auto-pause)
    const p = P.planPush(inp, s);
    assert.notEqual(p.variant, last, `day ${d}`);
    last = p.variant; s = P.nextPushState(s, inp, p);
  }
});
test('P03 no morning push when the app was already opened today', () => {
  assert.equal(P.planPush(base({ openedToday: true }), {}), null);
});
test('P04 max one per slot and two per day', () => {
  const s = { history: ['2026-12-17:morning'] };
  assert.equal(P.planPush(base(), s), null);
  const ev = base({ localHour: 19, streak: { current: 4, longest: 4, lastDay: '2026-12-16' } });
  assert.equal(P.planPush(ev, s).kind, 'streak_risk');
  assert.equal(P.planPush(ev, { history: ['2026-12-17:morning', '2026-12-17:streak_risk'] }), null);
});
test('P05 auto-pause after 5 ignored pushes, resumes after an app open', () => {
  const s = { lastSentAt: 1000, ignored: 5 };
  assert.equal(P.planPush(base({ lastOpenedAt: 500 }), s), null);
  assert.ok(P.planPush(base({ lastOpenedAt: 2000 }), s));
  assert.equal(P.ignoredCount({ lastSentAt: 1000, ignored: 3 }, 2000), 0);
});
test('P06 evening reminder only if the rhythm is alive and today is still open', () => {
  const ev = (st) => base({ localHour: 19, streak: st });
  assert.equal(P.planPush(ev({ current: 4, longest: 4, lastDay: '2026-12-16' }), {}).kind, 'streak_risk');
  assert.equal(P.planPush(ev({ current: 4, longest: 4, lastDay: '2026-12-17' }), {}), null);   // done today
  assert.equal(P.planPush(ev({ current: 1, longest: 4, lastDay: '2026-12-16' }), {}), null);   // nothing to lose yet
  assert.equal(P.planPush(ev({ current: 4, longest: 4, lastDay: '2026-12-14' }), {}), null);   // already broken
});
test('P07 a switched-off category is never sent', () => {
  assert.equal(P.planPush(base({ prefs: { daily: false } }), {}), null);
  assert.equal(P.planPush(base({ localHour: 19, prefs: { rituals: false } }), {}), null);
  assert.equal(P.planPush(base({ lunar: 'full', prefs: { sky: false } }), {}).kind, 'morning');
});
test('P08 extras max 4 per 7 days, then the daily reading takes the slot', () => {
  const hist = ['2026-12-12:full_moon', '2026-12-13:return_3', '2026-12-14:soul_season', '2026-12-16:streak_risk'];
  assert.equal(P.planPush(base({ lunar: 'new' }), { history: hist }).kind, 'morning');
  assert.equal(P.planPush(base({ lunar: 'new' }), { history: hist.slice(1) }).kind, 'new_moon');
});
test('P09 priority: transit before moon; free users get a teaser without the transit name', () => {
  const t = { key: 'saturn_square_sun_2026-12-18', label: 'Saturn square your Sun', daysFromNow: 1 };
  const free = P.planPush(base({ transit: t, lunar: 'full', vars: { ...vars, transit: t.label, when: 'Tomorrow' } }), {});
  assert.equal(free.kind, 'transit_teaser'); assert.ok(!free.title.includes('Saturn') && !free.body.includes('Saturn'));
  const prem = P.planPush(base({ isPremium: true, transit: t, lunar: 'full', vars: { ...vars, transit: t.label, when: 'Tomorrow' } }), {});
  assert.equal(prem.kind, 'major_transit'); assert.match(prem.title + prem.body, /Saturn square your Sun/);
  // the same transit is announced once
  assert.equal(P.planPush(base({ isPremium: true, transit: t, vars }), { once: [`transit:${t.key}`] }).kind, 'morning');
});
test('P10 new / full moon from the crossing between two daily ephemerides', () => {
  assert.equal(P.lunarEvent(350, 8), 'new');
  assert.equal(P.lunarEvent(172, 185), 'full');
  assert.equal(P.lunarEvent(100, 113), null);
  assert.equal(P.lunarEvent(null, 5), null);
  assert.equal(P.moonPhaseName(181), 'Full Moon');
});
test('P11 guest pushes: Premium-day hook once, then save hint once', () => {
  const g = base({ isGuest: true, streak: { current: 3, longest: 3, lastDay: '2026-12-16' } });
  const a = P.planPush(g, {});
  assert.equal(a.kind, 'guest_pass'); assert.equal(a.url, '/account/upgrade');
  const s = P.nextPushState({}, g, a);
  assert.equal(P.planPush({ ...g, localDay: '2026-12-18' }, s).kind, 'guest_save');
});
test('P12 Soul Season push only on a real phase change (baseline set silently)', () => {
  const chris = { angle: 232.8, ratePerYear: 12.24, computedAt: '2026-12-16T00:00:00Z' };
  const now = Date.parse('2026-12-17T07:00:00Z');
  const sp = P.soulPhaseNow(chris, now);
  assert.deepEqual(sp, { phase: 6, label: 'Late autumn' });
  assert.equal(P.planPush(base({ soulPhase: 6 }), {}).kind, 'morning');               // no baseline yet → nothing special
  assert.equal(P.nextPushState({}, base({ soulPhase: 6 }), null).soulPhase, 6);
  assert.equal(P.planPush(base({ soulPhase: 7, vars: { ...vars, season: 'early winter' } }), { soulPhase: 6 }).kind, 'soul_season');
  // ~3 years later Chris enters early winter
  assert.equal(P.soulPhaseNow(chris, Date.parse('2030-03-01T00:00:00Z')).phase, 7);
});
test('P13 every push text renders without gaps for every variant', () => {
  const v = { ...vars, transit: 'Mars trine your Venus', when: 'Today', season: 'late autumn' };
  for (const kind of Object.keys(C.COPY)) {
    C.COPY[kind].forEach((_, i) => {
      const r = C.renderCopy(kind, i, { ...v, headline: undefined });
      assert.ok(r.title && r.body && !/undefined|null/.test(r.title + r.body), `${kind}#${i}`);
      assert.ok(r.title.length <= 80 && r.body.length <= 180);
    });
  }
});
test('P14 every deep link is on the app\'s allow-list', () => {
  const src = fs.readFileSync(path.join(here, '..', 'lib/push.ts'), 'utf8');
  for (const url of new Set(Object.values(P.KIND_URL))) assert.ok(src.includes(`'${url}':`), url);
});

test('PD01 Premium day: registered users at a 3-day rhythm, once; guests are told to sign up', () => {
  assert.equal(PR.passDecision({}, 3, false), 'grant');
  assert.equal(PR.passDecision({}, 2, false), 'not-yet');
  assert.equal(PR.passDecision({}, 5, true), 'needs-account');
  assert.equal(PR.passDecision({ premiumPassUsed: true }, 9, false), 'used');
  assert.equal(PR.passDecision({ isPremium: true }, 9, false), 'premium');
});
test('PD02 premium access = subscription or an active Premium day (server and app agree)', () => {
  const now = 1_000_000;
  assert.equal(PR.hasPremiumAccess({ isPremium: true }, now), true);
  assert.equal(PR.hasPremiumAccess({ premiumPassUntil: now + 1 }, now), true);
  assert.equal(PR.hasPremiumAccess({ premiumPassUntil: now - 1 }, now), false);
  assert.equal(PR.hasPremiumAccess({ premiumPassUntil: String(now + 999) }, now), false);   // wrong type never counts
  const u = PP.withPremiumPass({ uid: 'a', premiumPassUntil: now + 3_600_000 }, now);
  assert.equal(u.isPremium, true); assert.equal(u.premiumPassActive, true); assert.equal(u.paidPremium, false);
  assert.equal(PP.withPremiumPass({ uid: 'a', premiumPassUntil: now - 1 }, now).isPremium, false);
  assert.equal(PP.passHoursLabel(5.2 * 3_600_000), '6 hours');
});
test('PD03 guest nudge leads with the earned Premium day', () => {
  assert.equal(N.nudgeCopy(0, 3).reason, 'premium_day');
  assert.match(N.nudgeCopy(0, 3).title, /Premium day/);
  assert.equal(N.nudgeCopy(2, 1).reason, 'save');
});

test('X01 reveal A/B: weighted split, overrides, gated off by default', () => {
  const w = { full: 0.5, teased: 0.5, gated: 0 };
  assert.equal(X.pickWeighted(0.1, w), 'full');
  assert.equal(X.pickWeighted(0.7, w), 'teased');
  assert.equal(X.pickWeighted(0.999, w), 'teased');
  assert.equal(X.REVEAL_WEIGHTS.gated, 0);
  assert.equal(X.parseOverride('teased'), 'teased');
  assert.equal(X.parseOverride('ab'), null);
  const n = 10000; let t = 0; for (let i = 0; i < n; i++) if (X.pickWeighted(Math.random(), w) === 'teased') t++;
  assert.ok(Math.abs(t / n - 0.5) < 0.03, String(t / n));
});

test('T01 screen names are stable and never carry ids', () => {
  assert.equal(A.screenName('/'), 'index');
  assert.equal(A.screenName('/today'), 'today');
  assert.equal(A.screenName('/(tabs)/journal'), 'journal');
  assert.equal(A.screenName('/onboarding/birth-date'), 'onboarding.birth-date');
  assert.equal(A.screenName('/entries/3f9a1c2b7d8e4f6a9b0c'), 'entries.:id');
});
test('T02 time on screen: rounded, capped at 30 min, tiny visits ignored', () => {
  assert.equal(A.screenDuration(0, 120), null);
  assert.equal(A.screenDuration(0, 12_345), 12_300);
  assert.equal(A.screenDuration(0, 5 * 3_600_000), A.MAX_SCREEN_MS);
  assert.equal(A.safeLabel('Save Entry!'), 'save_entry_');
});

test('P15 evening challenge push on day 1 and 2, then the normal rhythm reminder', () => {
  const ev = (current, extra = {}) => base({ localHour: 19, challengeActive: true, streak: { current, longest: current, lastDay: '2026-12-16' }, vars: { ...vars, streak: current }, ...extra });
  const d1 = P.planPush(ev(1), {});
  assert.equal(d1.kind, 'challenge'); assert.match(d1.title, /(Day 2 of 3|1 of 3)/);
  assert.equal(P.planPush(ev(2), {}).kind, 'challenge');
  assert.equal(P.planPush(ev(4), {}).kind, 'streak_risk');
  assert.equal(P.planPush(ev(2, { challengeActive: false }), {}).kind, 'streak_risk');
  assert.equal(P.planPush(ev(1, { challengeActive: false }), {}), null);
});

const u = (o = {}) => ({ uid: 'u', isGuest: false, ...o });
test('C01 challenge is visible from day 0, counts the live rhythm, resets when broken', () => {
  assert.equal(CH.challengeView(u(), '2026-12-17').status, 'active');
  assert.equal(CH.challengeView(u(), '2026-12-17').day, 0);
  const d1 = CH.challengeView(u({ streak: { current: 1, longest: 1, lastDay: '2026-12-17' } }), '2026-12-17');
  assert.equal(d1.title, '1 of 3 days done'); assert.match(d1.body, /next 2 days/);
  const wait = CH.challengeView(u({ streak: { current: 2, longest: 2, lastDay: '2026-12-16' } }), '2026-12-17');
  assert.equal(wait.title, 'Day 3 of 3 is waiting');
  assert.equal(CH.challengeView(u({ streak: { current: 2, longest: 2, lastDay: '2026-12-14' } }), '2026-12-17').day, 0);
});
test('C02 hidden for paying users and after the Premium day; unlocked while it runs', () => {
  assert.equal(CH.challengeView(u({ paidPremium: true }), '2026-12-17').status, 'hidden');
  assert.equal(CH.challengeView(u({ premiumPassUsed: true }), '2026-12-17').status, 'hidden');
  assert.equal(CH.challengeView(u({ premiumPassUsed: true, premiumPassUntil: Date.now() + 1000 }), '2026-12-17').status, 'unlocked');
});
test('C03 guests at 3 of 3 are asked to create an account; progress right after an activity', () => {
  const g = u({ isGuest: true, streak: { current: 3, longest: 3, lastDay: '2026-12-17' } });
  assert.equal(CH.challengeView(g, '2026-12-17').status, 'needs_account');
  const after = CH.viewAfterActivity(u({ streak: { current: 1, longest: 1, lastDay: '2026-12-16' } }), '2026-12-17');
  assert.equal(after.day, 2); assert.equal(after.doneToday, true);
  assert.equal(CH.viewAfterActivity(u(), '2026-12-17').title, '1 of 3 days done');
});
test('X02 account lock: same rule for every view', () => {
  assert.equal(X.isAccountLocked('teased', true, false), true);
  assert.equal(X.isAccountLocked('gated', true, false), true);
  assert.equal(X.isAccountLocked('full', true, false), false);
  assert.equal(X.isAccountLocked('teased', false, false), false);
  assert.equal(X.isAccountLocked('teased', true, true), false);
  assert.equal(X.isAccountLocked(null, true, false), false);
});

const CT = require('../functions/lib/contact.js');
test('K01 contact form: valid messages pass, spam and junk are rejected', () => {
  const ok = CT.validateContact({ email: ' Mara@Example.com ', topic: 'privacy', message: 'Please delete my account data.' });
  assert.equal(ok.ok, true); assert.equal(ok.value.email, 'mara@example.com'); assert.equal(ok.value.topic, 'privacy');
  assert.equal(CT.validateContact({ email: 'a@b.de', topic: 'x', message: 'Hello there, quick question' }).value.topic, 'other');
  assert.equal(CT.validateContact({ email: 'nope', message: 'Hello there, quick question' }).error, 'email');
  assert.equal(CT.validateContact({ email: 'a@b.de', message: 'hi' }).error, 'short');
  assert.equal(CT.validateContact({ email: 'a@b.de', message: 'x'.repeat(3001) }).error, 'long');
  assert.equal(CT.validateContact({ email: 'a@b.de', message: 'Hello there friend', website: 'http://spam' }).error, 'spam');
});
