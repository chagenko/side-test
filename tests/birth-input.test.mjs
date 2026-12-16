// Birth date/time input validation (no emulator).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const here = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const ts = require('../node_modules/typescript');
const js = ts.transpileModule(fs.readFileSync(path.join(here, '..', 'lib', 'birth-input.ts'), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
const m = { exports: {} }; new Function('module', 'exports', js)(m, m.exports);
const { validateDate, validateTime, sunSign } = m.exports;
const today = new Date(2026, 11, 16);

test('B01 valid date → ISO without timezone shift (the old UTC bug)', () => {
  assert.equal(validateDate('09', '01', '1987', today).iso, '1987-01-09');
  assert.equal(validateDate('1', '1', '2000', today).iso, '2000-01-01');
});
test('B02 impossible, future and too-old dates are rejected with a message', () => {
  assert.match(validateDate('31', '02', '1990', today).error, /does not exist/);
  assert.match(validateDate('17', '12', '2026', today).error, /future/);
  assert.match(validateDate('01', '01', '1899', today).error, /1900/);
  assert.equal(validateDate('29', '02', '2024', today).iso, '2024-02-29');
});
test('B03 incomplete input shows no error yet', () => {
  assert.deepEqual(validateDate('09', '01', '19', today), { iso: null, error: null });
});
test('B04 time: 24 h and 12 h', () => {
  assert.equal(validateTime('6', '40', null), '06:40');
  assert.equal(validateTime('23', '59', null), '23:59');
  assert.equal(validateTime('24', '00', null), null);
  assert.equal(validateTime('12', '05', false), '00:05');   // 12:05 AM
  assert.equal(validateTime('12', '05', true), '12:05');    // 12:05 PM
  assert.equal(validateTime('7', '30', true), '19:30');
  assert.equal(validateTime('13', '00', true), null);
});
test('B05 sun sign preview on cusp days', () => {
  assert.equal(sunSign(1, 9), 'Capricorn');
  assert.equal(sunSign(1, 20), 'Aquarius');
  assert.equal(sunSign(3, 20), 'Pisces');
  assert.equal(sunSign(3, 21), 'Aries');
  assert.equal(sunSign(12, 22), 'Capricorn');
});
