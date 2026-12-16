/** Pure helpers for the birth date/time step (unit-tested in tests/birth-input.test.mjs). */

export function sunSign(m: number, d: number): string {
  const edges: [number, number, string][] = [[1, 20, 'Capricorn'], [2, 19, 'Aquarius'], [3, 21, 'Pisces'], [4, 20, 'Aries'], [5, 21, 'Taurus'], [6, 21, 'Gemini'], [7, 23, 'Cancer'], [8, 23, 'Leo'], [9, 23, 'Virgo'], [10, 23, 'Libra'], [11, 22, 'Scorpio'], [12, 22, 'Sagittarius']];
  const [, edge, before] = edges[m - 1];
  if (d < edge) return before;
  return edges[m % 12][2];
}

export function validateDate(day: string, month: string, year: string, today = new Date()): { iso: string | null; error: string | null } {
  if (!day || !month || year.length < 4) return { iso: null, error: null };
  const d = Number(day), m = Number(month), y = Number(year);
  if (y < 1900) return { iso: null, error: 'Please enter a year after 1900.' };
  const dt = new Date(y, m - 1, d, 12);
  if (m < 1 || m > 12 || dt.getMonth() !== m - 1 || dt.getDate() !== d) return { iso: null, error: 'This date does not exist.' };
  if (dt > today) return { iso: null, error: 'Your birth date cannot be in the future.' };
  return { iso: `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`, error: null };
}

export function validateTime(h: string, min: string, pm: boolean | null): string | null {
  if (!h || min.length < 2) return null;
  let hh = Number(h); const mm = Number(min);
  if (pm !== null) {
    if (hh < 1 || hh > 12) return null;
    hh = (hh % 12) + (pm ? 12 : 0);
  }
  if (hh < 0 || hh > 23 || mm < 0 || mm > 59) return null;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

