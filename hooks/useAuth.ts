import { useEffect } from 'react';
import { onAuthChange } from '../lib/firebase/auth';
import { getJournalEntries, setUserProfile, subscribeUserProfile } from '../lib/firebase/firestore';
import { useUserStore } from '../lib/store/user-store';
import { useJournalStore } from '../lib/store/journal-store';
import { initRevenueCat, resetRevenueCat } from '../lib/payments/revenuecat';
import { identifyUser, resetAnalytics, setAnalyticsOptOut } from '../lib/analytics';
import { deviceTimeZone } from '../lib/date';
import { cacheClear } from '../lib/offline-cache';
import { withPremiumPass } from '../lib/premium-pass';
import { AppState } from 'react-native';

export function useAuth() {
  const { user, isLoaded, setUser, setLoaded } = useUserStore();
  const { setEntries } = useJournalStore();

  useEffect(() => {
    let unsubProfile: (() => void) | null = null;

    const unsubscribe = onAuthChange((firebaseUser) => {
      unsubProfile?.();
      unsubProfile = null;

      if (!firebaseUser) {
        setUser(null);
        setEntries([]);
        resetRevenueCat().catch(() => null);
        resetAnalytics();
        cacheClear();
        setLoaded(true);
        return;
      }

      const uid = firebaseUser.uid;
      let first = true;
      let passTimer: ReturnType<typeof setTimeout> | null = null;
      unsubProfile = subscribeUserProfile(uid, (profile) => {
        // Fall back to minimal object so uid is always available (e.g. anonymous users)
        // No profile doc yet (onboarding in progress): keep what onboarding collected locally,
        // but never carry data over from a different account
        const cur = useUserStore.getState().user;
        const sameUser = !cur?.uid || cur.uid === uid;
        const base = profile
          ? (profile.onboardingComplete || !sameUser ? profile : { ...cur, ...profile })
          : { ...(sameUser ? cur : {}), uid, isGuest: firebaseUser.isAnonymous };
        setUser(withPremiumPass(base));
        // Premium day ends while the app is open → drop the derived flag on time
        if (passTimer) clearTimeout(passTimer);
        const until = base.premiumPassUntil;
        if (typeof until === 'number' && until > Date.now() && until - Date.now() < 2 ** 31 - 1) {
          passTimer = setTimeout(() => setUser(withPremiumPass(base)), until - Date.now() + 500);
        }
        if (!first) return;
        first = false;
        setLoaded(true);

        // No profile yet (fresh guest in onboarding): keep the choice just made on the privacy screen
        if (profile) setAnalyticsOptOut(profile.privacyConsent?.analytics !== true);
        identifyUser(uid, { isPremium: profile?.isPremium === true, isGuest: firebaseUser.isAnonymous });
        initRevenueCat(uid).catch(() => null);

        // Keep the stored timezone current (travel) — streak days are counted in it
        // Push auto-pause: the server counts pushes sent since the last app open
        setUserProfile(uid, { lastOpenedAt: Date.now() }).catch(() => null);

        const tz = deviceTimeZone();
        if (profile && profile.timezone !== tz) setUserProfile(uid, { timezone: tz }).catch(() => null);

        // Load journal entries in background — don't block auth ready
        getJournalEntries(uid, 30)
          .then(entries => setEntries(entries))
          .catch(() => setEntries([]));
      });
    });

    const appState = AppState.addEventListener('change', (st) => {
      const uid = useUserStore.getState().user?.uid;
      if (st === 'active' && uid) setUserProfile(uid, { lastOpenedAt: Date.now() }).catch(() => null);
    });

    return () => {
      unsubProfile?.();
      unsubscribe();
      appState.remove();
    };
  }, [setLoaded, setUser, setEntries]);

  return { user, isLoaded };
}
