/**
 * Product analytics (PostHog). Rules:
 *  - identify by Firebase uid only — never email, birth data, journal text or mood values
 *  - OPT-IN: off until privacyConsent.analytics === true (onboarding / Settings)
 *  - never throws: a missing key or SDK problem turns tracking into a no-op
 */
import { useEffect, useRef } from 'react';
import { AppState, Platform } from 'react-native';
import { usePathname } from 'expo-router';
import { safeLabel, screenDuration, screenName } from './analytics-logic';

type Props = Record<string, string | number | boolean | null>;

/** Tracking plan: see doc "Siderea — Testkonzept & Feature-Plan" → Tracking-Konzept. */
export type AnalyticsEvent =
  // Core funnel (original 9)
  | 'onboarding_started'
  | 'signup_completed'
  | 'chart_revealed'
  | 'checkin_saved'
  | 'journal_saved'
  | 'streak_milestone'
  | 'transit_opened'
  | 'paywall_viewed'
  | 'trial_started'
  | 'purchase_completed'   // { tier }
  // Usage: screens, time, taps
  | 'session_started'
  | 'screen_viewed'
  | 'screen_left'          // { screen, duration_ms }
  | 'ui_tap'               // { screen, area, element }
  | 'onboarding_step'      // { step }
  // Growth loops
  | 'reveal_cta'           // { action, variant, guest }
  | 'share_opened' | 'share_started' | 'share_completed'
  | 'nudge_shown' | 'nudge_dismissed' | 'nudge_clicked'
  | 'teaser_tapped'        // { teaser }
  | 'premium_pass_seen'
  // Push
  | 'push_permission'      // { granted }
  | 'push_opened'          // { kind, category }
  | 'push_settings_changed';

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
// Until the consent decision is known, events wait in memory (max 30) and are sent only after opt-in
let decided = false;
let pending: { e: string; p: Props }[] = [];

export function setAnalyticsOptOut(value: boolean): void {
  optedOut = value;
  if (!decided) {
    decided = true;
    const queued = pending;
    pending = [];
    if (!value) queued.forEach(q => { try { getClient()?.capture(q.e, q.p); } catch { /* no-op */ } });
  }
  try {
    if (value) client?.optOut?.();          // never create a client just to opt out
    else getClient()?.optIn?.();
  } catch { /* no-op */ }
}

let superProps: Props = {};

/** Sent with every event (e.g. reveal_variant, theme). Low-cardinality values only. */
export function setSuperProperties(p: Props): void {
  superProps = { ...superProps, ...p };
}

export function track(event: AnalyticsEvent, props?: Props): void {
  if (!decided) { if (pending.length < 30) pending.push({ e: event, p: { ...superProps, ...props } }); return; }
  if (optedOut) return;
  try { getClient()?.capture(event, { ...superProps, ...props }); } catch { /* no-op */ }
}

/** Tap on a UI element. area = section of the screen (e.g. "checkin"), element = control (e.g. "save"). */
export function trackTap(screen: string, area: string, element: string): void {
  track('ui_tap', { screen: safeLabel(screen), area: safeLabel(area), element: safeLabel(element) });
}

/**
 * Screen views + time on screen for every route (root layout). Background time is not counted:
 * leaving the app closes the current screen, coming back opens it again.
 */
export function useScreenTracking(): void {
  const pathname = usePathname();
  const current = useRef<{ name: string; start: number } | null>(null);

  useEffect(() => {
    const name = screenName(pathname);
    const now = Date.now();
    const prev = current.current;
    if (prev && prev.name === name) return;
    if (prev) {
      const d = screenDuration(prev.start, now);
      if (d !== null) track('screen_left', { screen: prev.name, duration_ms: d, next: name });
    }
    current.current = { name, start: now };
    track('screen_viewed', { screen: name, from: prev?.name ?? null });
  }, [pathname]);

  useEffect(() => {
    track('session_started', { platform: Platform.OS });
    const sub = AppState.addEventListener('change', (st) => {
      const cur = current.current;
      if (!cur) return;
      if (st === 'background' || st === 'inactive') {
        const d = screenDuration(cur.start, Date.now());
        if (d !== null) track('screen_left', { screen: cur.name, duration_ms: d, next: 'background' });
        cur.start = Number.POSITIVE_INFINITY;      // paused
      } else if (st === 'active' && cur.start === Number.POSITIVE_INFINITY) {
        cur.start = Date.now();
        track('session_started', { platform: Platform.OS, resumed: true });
        track('screen_viewed', { screen: cur.name, from: 'background' });
      }
    });
    return () => sub.remove();
  }, []);
}

export function identifyUser(uid: string, props?: { isPremium?: boolean; isGuest?: boolean }): void {
  if (optedOut) return;
  try { getClient()?.identify(uid, props as Props); } catch { /* no-op */ }
}

export function resetAnalytics(): void {
  try { getClient()?.reset(); } catch { /* no-op */ }
}
