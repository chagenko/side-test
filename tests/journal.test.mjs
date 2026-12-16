// Journal display + guest nudge rules (no emulator).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const here = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const ts = require('../node_modules/typescript');
const load = (rel) => { const js = ts.transpileModule(fs.readFileSync(path.join(here, '..', rel), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText; const m = { exports: {} }; new Function('module', 'exports', js)(m, m.exports); return m.exports; };
const J = load('lib/journal-display.ts');
const N = load('lib/guest-nudge-logic.ts');
const DAY = 86_400_000;

test('J01 greeting by hour', () => {
  assert.equal(J.greeting(8), 'Good morning.'); assert.equal(J.greeting(14), 'Good afternoon.'); assert.equal(J.greeting(21), 'Good evening.'); assert.equal(J.greeting(2), 'Good night.');
});
test('J02 daily prompt is stable for a day and changes the next', () => {
  assert.equal(J.dailyPrompt('2026-12-16'), J.dailyPrompt('2026-12-16'));
  assert.notEqual(J.dailyPrompt('2026-12-16'), J.dailyPrompt('2026-12-17'));
});
test('J03 entry title = first sentence, shortened on a word boundary', () => {
  assert.equal(J.entryTitle('A moment of clarity. Felt more grounded today.'), 'A moment of clarity');
  const t = J.entryTitle('Today I noticed that the conversation with my sister went better than expected');
  assert.ok(t.endsWith('…') && t.length <= 41, t);
  assert.equal(J.entryTitle('   '), 'Untitled');
});
test('J04 preview never repeats the title; one-liners fall back to the prompt', () => {
  assert.equal(J.entryPreview('A moment of clarity. Felt more grounded today.'), 'Felt more grounded today.');
  assert.equal(J.entryPreview('Just one line', 'What is asking for your attention today?'), 'Reflecting on: What is asking for your attention today?');
});
test('J05 Mood × Moon insight only with enough data in both groups', () => {
  const mk = (n, phase, v) => Array.from({ length: n }, (_, i) => ({ date: `2026-12-${String(i + 1).padStart(2, '0')}`, phase, valence: v }));
  assert.equal(J.moonMoodInsight([...mk(2, 'full', 5), ...mk(5, 'new', 2)]), null);
  assert.match(J.moonMoodInsight([...mk(3, 'full', 4.5), ...mk(3, 'new', 2.5)]), /full moon your mood averaged 4\.5/);
  assert.match(J.moonMoodInsight([...mk(3, 'full', 3), ...mk(3, 'new', 3.1)]), /steady/);
});

const base = { ...N.EMPTY_NUDGE };
test('N01 never for signed-in users or before anything is saved', () => {
  assert.equal(N.shouldShowNudge({ ...base, activity: 5 }, 0, false, false, true), false);
  assert.equal(N.shouldShowNudge(base, 0, true, false, true), false);
});
test('N02 first activity shows it; only once per session without new activity', () => {
  const s = { ...base, activity: 1 };
  assert.equal(N.shouldShowNudge(s, 0, true, false, true), true);
  assert.equal(N.shouldShowNudge(s, 0, true, true, false), false);
});
test('N03 "not now" snoozes 1 → 3 → 7 days', () => {
  let s = N.dismissNudge({ ...base, activity: 1 }, 0);
  assert.equal(N.shouldShowNudge(s, DAY - 1, true, false, false), false);
  assert.equal(N.shouldShowNudge(s, DAY, true, false, false), true);
  s = N.dismissNudge(s, DAY);
  assert.equal(N.shouldShowNudge(s, DAY + 2 * DAY, true, false, false), false);
  assert.equal(N.shouldShowNudge(s, DAY + 3 * DAY, true, false, false), true);
  s = N.dismissNudge(N.dismissNudge(s, 4 * DAY), 4 * DAY);
  assert.equal(N.shouldShowNudge(s, 4 * DAY + 6 * DAY, true, false, false), false);
  assert.equal(N.shouldShowNudge(s, 4 * DAY + 7 * DAY, true, false, false), true);
});
test('N04 three more saves bring it back early', () => {
  const s = N.dismissNudge({ ...base, activity: 2 }, 0);
  assert.equal(N.shouldShowNudge({ ...s, activity: 4 }, 60_000, true, false, true), false);
  assert.equal(N.shouldShowNudge({ ...s, activity: 5 }, 60_000, true, false, true), true);
});
test('N05 copy names what is at risk', () => {
  assert.match(N.nudgeCopy(3).body, /3 journal entries/);
  assert.match(N.nudgeCopy(1).body, /1 journal entry /);
  assert.match(N.nudgeCopy(0).body, /chart and check-ins/);
});
