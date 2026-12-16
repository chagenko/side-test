/**
 * Product analytics (PostHog). Rules:
 *  - identify by Firebase uid only — never email, birth data, journal text or mood values
 *  - OPT-IN: off until privacyConsent.analytics === true (onboarding / Settings)
 *  - never throws: a missing key or SDK problem turns tracking into a no-op
 */
type Props = Record<string, string | number | boolean | null>;

export type AnalyticsEvent =
  | 'onboarding_started'
  | 'signup_completed'
  | 'chart_revealed'
  | 'checkin_saved'
  | 'journal_saved'
  | 'streak_milestone'
  | 'transit_opened'
  | 'paywall_viewed'
  | 'trial_started';

interface Client {
  capture(e: string, p?: Props): void;
  identify(id: string, p?: Props): void;
  reset(): void;
  optOut?(): void;
  optIn?(): void;
}

let client: Client | null = null;
let disabled = false;

function getClient(): Client | null {
  if (client || disabled) return client;
  const key = process.env.EXPO_PUBLIC_POSTHOG_API_KEY;
  if (!key) { disabled = true; return null; }
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const mod = require('posthog-react-native');
    const PostHog = mod.PostHog ?? mod.default;
    client = new PostHog(key, { host: process.env.EXPO_PUBLIC_POSTHOG_HOST || 'https://eu.i.posthog.com' }) as Client;
  } catch {
    disabled = true;
  }
  return client;
}

// Opt-in: nothing is sent (and on web nothing is stored) until the user agreed in onboarding
let optedOut = true;

export function setAnalyticsOptOut(value: boolean): void {
  optedOut = value;
  try {
    if (value) client?.optOut?.();          // never create a client just to opt out
    else getClient()?.optIn?.();
  } catch { /* no-op */ }
}

export function track(event: AnalyticsEvent, props?: Props): void {
  if (optedOut) return;
  try { getClient()?.capture(event, props); } catch { /* no-op */ }
}

export function identifyUser(uid: string, props?: { isPremium?: boolean; isGuest?: boolean }): void {
  if (optedOut) return;
  try { getClient()?.identify(uid, props as Props); } catch { /* no-op */ }
}

export function resetAnalytics(): void {
  try { getClient()?.reset(); } catch { /* no-op */ }
}
