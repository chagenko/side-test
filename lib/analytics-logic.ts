/** Pure helpers for analytics (unit-tested in tests/tracking.test.mjs). */

/** Expo Router pathname → stable screen name: "/onboarding/birth-date" → "onboarding.birth-date". */
export function screenName(pathname: string | null | undefined): string {
  if (!pathname || pathname === '/') return 'index';
  return pathname
    .split('?')[0]
    .replace(/\/\([^)]+\)/g, '')            // route groups like /(tabs)
    .replace(/^\/+|\/+$/g, '')
    .split('/')
    .map(seg => (/^[0-9a-f-]{16,}$|^\d+$/i.test(seg) ? ':id' : seg))   // never send ids
    .join('.') || 'index';
}

export const MAX_SCREEN_MS = 30 * 60 * 1000;

/** Time on screen in ms, rounded to 100 ms, capped at 30 min (idle/background), null if too short to count. */
export function screenDuration(startMs: number, endMs: number): number | null {
  const d = endMs - startMs;
  if (!(d >= 300)) return null;
  return Math.min(MAX_SCREEN_MS, Math.round(d / 100) * 100);
}

/** Only short, low-cardinality identifiers are allowed as tap labels (no user text). */
export function safeLabel(s: string): string {
  return String(s).toLowerCase().replace(/[^a-z0-9_.-]/g, '_').slice(0, 40);
}
