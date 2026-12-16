// Chart wheel geometry tests (no emulator). Transpiles lib/chart/wheel-layout.ts on the fly.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const here = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const ts = require('../node_modules/typescript');
const src = fs.readFileSync(path.join(here, '..', 'lib', 'chart', 'wheel-layout.ts'), 'utf8');
const js = ts.transpileModule(src, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
const mod = { exports: {} };
new Function('module', 'exports', 'require', js)(mod, mod.exports, require);
const { layoutWheel, spreadLongitudes } = mod.exports;
const G = require('../node_modules/typescript') && (() => {
  const g = fs.readFileSync(path.join(here, '..', 'lib', 'chart', 'glyphs.ts'), 'utf8');
  const out = ts.transpileModule(g, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  const m = { exports: {} }; new Function('module', 'exports', out)(m, m.exports); return m.exports;
})();

const palette = { linen: '#FAF8F5', cloud: '#F0EDE8', mist: '#D4CEC6', fog: '#9B9389', dusk: '#4A4540', night: '#2D2A26', twilight: '#8B7E9B', amber: '#C4956A', sage: '#7C8B7E' };
// Crowded test chart: Mercury/Neptune 1° apart, Moon/Pluto 2° apart, five planets within 35°
const positions = [['sun','capricorn',18],['moon','scorpio',3],['mercury','capricorn',2],['venus','sagittarius',25],['mars','aquarius',11],['jupiter','cancer',7],['saturn','scorpio',28],['uranus','sagittarius',15],['neptune','capricorn',3],['pluto','scorpio',5]].map(([planet,sign,degree]) => ({ planet, sign, degree }));
const base = { positions, houses: [], ascendant: { sign: 'libra', degree: 14 }, midheaven: { sign: 'cancer', degree: 17 }, size: 358, palette };
const S = 358, C = S / 2;

test('W01 Ascendant sits at 9 o\'clock (left, on the horizontal)', () => {
  const ac = layoutWheel({ ...base, isPremium: true }).find(p => p.k === 'text' && p.text === 'AC');
  assert.ok(ac.x < C - 40, 'AC not on the left');
  assert.ok(Math.abs(ac.y - C) < 2, 'AC not on the horizon');
});
test('W02 MC is above the centre', () => {
  const mc = layoutWheel({ ...base, isPremium: true }).find(p => p.k === 'text' && p.text === 'MC');
  assert.ok(mc.y < C - 30, 'MC not in the upper half');
});
test('W03 no two planet circles overlap, even in a crowded chart', () => {
  const circles = layoutWheel({ ...base, isPremium: true }).filter(p => p.k === 'circle' && p.r >= 10 && p.fill === palette.linen && p.cx !== C);
  assert.equal(circles.length, 10);
  for (let i = 0; i < circles.length; i++) for (let j = i + 1; j < circles.length; j++) {
    const d = Math.hypot(circles[i].cx - circles[j].cx, circles[i].cy - circles[j].cy);
    assert.ok(d >= circles[i].r + circles[j].r, `circles ${i} and ${j} overlap (${d.toFixed(1)}px)`);
  }
});
test('W04 free tier: only Sun and Moon glyphs, no aspects, unlock target present', () => {
  const p = layoutWheel({ ...base, isPremium: false });
  const planets = p.filter(x => x.k === 'glyph' && x.glyph.startsWith('planet:')).map(x => x.glyph);
  assert.deepEqual(planets.sort(), ['planet:moon', 'planet:sun']);
  assert.equal(p.filter(x => x.k === 'line' && x.opacity === 0.6).length, 0, 'aspect lines in free tier');
  assert.ok(p.some(x => x.k === 'hit' && x.id === 'unlock'));
});
test('W05 no text below 11 pt', () => {
  for (const isPremium of [true, false]) for (const x of layoutWheel({ ...base, isPremium })) if (x.k === 'text') assert.ok(x.size >= 11, x.text);
});
test('W06 every sign and planet has a glyph path (no Unicode fallbacks)', () => {
  for (const x of layoutWheel({ ...base, isPremium: true })) if (x.k === 'glyph' && x.glyph !== 'lock') {
    const [kind, name] = x.glyph.split(':');
    assert.ok((kind === 'sign' ? G.SIGN_GLYPHS : G.PLANET_GLYPHS)[name], x.glyph);
  }
});
test('W07 spread keeps order and handles the 0°/360° wrap', () => {
  const out = spreadLongitudes([359, 0.5, 1], 10);
  const gaps = [((out[1] - out[0]) + 360) % 360, ((out[2] - out[1]) + 360) % 360];
  for (const g of gaps) assert.ok(g >= 9.9 && g < 180, `gap ${g}`);
});

test('W-L1 account lock: no AC/MC, Moon as empty placeholder, Sun still visible', () => {
  const p = layoutWheel({ ...base, isPremium: false, hideAngles: true, hiddenPlanets: ['moon'] });
  assert.ok(!p.some(x => x.k === 'text' && (x.text === 'AC' || x.text === 'MC')));
  assert.ok(!p.some(x => x.k === 'glyph' && x.glyph === 'planet:moon'));
  assert.ok(p.some(x => x.k === 'glyph' && x.glyph === 'planet:sun'));
  assert.ok(!p.some(x => x.k === 'hit' && x.id === 'moon'));
});
