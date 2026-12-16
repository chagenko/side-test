// Soul Season tests (no emulator). App derivation is transpiled on the fly; server anchor uses a fake ephemeris.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const here = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const ts = require('../node_modules/typescript');
function load(rel) {
  const js = ts.transpileModule(fs.readFileSync(path.join(here, '..', rel), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const m = { exports: {} }; new Function('module', 'exports', 'require', js)(m, m.exports, require); return m.exports;
}
const S = load('lib/soul-season.ts');
const { soulAnchor } = require('../functions/lib/soul-season.js');

// Reference: born 1987-01-09 noon (Hattingen), computed with Swiss Ephemeris → 232.8°, 12.24°/yr on 2026-12-16
const chris = { angle: 232.8, ratePerYear: 12.24, computedAt: '2026-12-16T12:00:00Z', approximate: true, version: 1 };

test('SS01 reference user is in late autumn (disseminating), phase 6', () => {
  const v = S.deriveSoulSeason(chris, new Date('2026-12-16T12:00:00Z'), 'Europe/Berlin');
  assert.equal(v.headline, 'Autumn');
  assert.equal(v.phase.key, 'disseminating');
  assert.equal(v.phaseNumber, 6);
  assert.equal(v.phase.purpose, "A time to share what you've harvested.");
});
test('SS02 dates: since 2026, winter around 2029/30, cycle 2007 → 2037', () => {
  const v = S.deriveSoulSeason(chris, new Date('2026-12-16T12:00:00Z'), 'Europe/Berlin');
  assert.equal(v.phaseStartYear, 2026);
  assert.equal(v.nextSeason, 'winter');
  assert.ok([2029, 2030].includes(v.nextSeasonYear));
  assert.match(v.subline, /^Late autumn · since 2026 · winter begins around 20(29|30)/);
  assert.equal(v.cycleStartYear, 2007);
  assert.equal(v.nextCycleYear, 2037);
});
test('SS03 contrast line uses the real outside season (north and south)', () => {
  assert.equal(S.deriveSoulSeason(chris, new Date('2026-12-16'), 'Europe/Berlin').contrast, "Outside it's winter. Inside you, it's autumn.");
  assert.equal(S.deriveSoulSeason(chris, new Date('2026-12-16'), 'Australia/Sydney').contrast, "Outside it's summer. Inside you, it's autumn.");
  assert.equal(S.deriveSoulSeason(chris, new Date('2026-10-10'), 'Europe/Berlin').contrast, "Outside and inside you, it's autumn.");
});
test('SS04 extrapolation moves on over time (no cron needed)', () => {
  const later = S.deriveSoulSeason(chris, new Date('2030-06-01T00:00:00Z'), 'Europe/Berlin');
  assert.equal(later.headline, 'Winter');
});
test('SS05 every phase has a purpose and a 3–4 sentence meaning', () => {
  assert.equal(S.SOUL_PHASES.length, 8);
  for (const p of S.SOUL_PHASES) {
    const n = p.meaning.split(/(?<=[.!?])\s+/).filter(Boolean).length;
    assert.ok(n >= 3 && n <= 4, `${p.key}: ${n} sentences`);
    assert.ok(p.purpose.length <= 45, p.key);
  }
});
test('SS06 approximate flag changes the precision note', () => {
  const a = S.deriveSoulSeason(chris).howCalculated.at(-1);
  const b = S.deriveSoulSeason({ ...chris, approximate: false }).howCalculated.at(-1);
  assert.match(a, /±6°/); assert.match(b, /few weeks/);
});
test('SS07 server anchor: angle and yearly rate from progressed Sun/Moon', () => {
  // Fake ephemeris: Moon gains 12.5°/day on the Sun
  const lonAt = (jd) => ({ sun: 0, moon: ((jd - 2446000) * 12.5) % 360 });
  const a = soulAnchor(lonAt, 2446000, Date.UTC(2026, 11, 16), false);
  assert.equal(a.ratePerYear, 12.5);
  assert.ok(a.angle >= 0 && a.angle < 360);
  assert.equal(a.approximate, true);   // hasBirthTime=false → approximate
});
