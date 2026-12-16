import { setUserProfile, giveHealthDataConsent, withdrawHealthDataConsent } from './firebase/firestore';
import { setAnalyticsOptOut } from './analytics';
import type { PrivacyConsent, UserProfile } from '../types';

/** Bump when the privacy screen text changes: every user sees the screen exactly once more. */
export const PRIVACY_VERSION = 1;

export function needsPrivacyConsent(user: UserProfile | null | undefined): boolean {
  return !user?.privacyConsent || user.privacyConsent.version < PRIVACY_VERSION;
}

export function makeConsent(choice: { analytics: boolean; moodData: boolean }): PrivacyConsent {
  return { version: PRIVACY_VERSION, at: new Date().toISOString(), ...choice };
}

/** Persist all privacy choices in one place (onboarding, update screen, Settings). */
export async function applyPrivacyConsent(uid: string, consent: PrivacyConsent, previous?: UserProfile | null): Promise<void> {
  setAnalyticsOptOut(!consent.analytics);
  await setUserProfile(uid, { privacyConsent: consent, analyticsOptOut: !consent.analytics });
  if (consent.moodData && !previous?.healthDataConsent) await giveHealthDataConsent(uid);
  if (!consent.moodData && previous?.healthDataConsent) await withdrawHealthDataConsent(uid);
}
