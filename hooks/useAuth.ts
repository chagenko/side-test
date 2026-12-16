import { useEffect } from 'react';
import { onAuthChange } from '../lib/firebase/auth';
import { getJournalEntries, setUserProfile, subscribeUserProfile } from '../lib/firebase/firestore';
import { useUserStore } from '../lib/store/user-store';
import { useJournalStore } from '../lib/store/journal-store';
import { initRevenueCat, resetRevenueCat } from '../lib/payments/revenuecat';
import { identifyUser, resetAnalytics, setAnalyticsOptOut } from '../lib/analytics';
import { deviceTimeZone } from '../lib/date';
import { cacheClear } from '../lib/offline-cache';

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
      unsubProfile = subscribeUserProfile(uid, (profile) => {
        // Fall back to minimal object so uid is always available (e.g. anonymous users)
        setUser(profile ?? { uid, isGuest: firebaseUser.isAnonymous });
        if (!first) return;
        first = false;
        setLoaded(true);

        setAnalyticsOptOut(profile?.privacyConsent?.analytics !== true);
        identifyUser(uid, { isPremium: profile?.isPremium === true, isGuest: firebaseUser.isAnonymous });
        initRevenueCat(uid).catch(() => null);

        // Keep the stored timezone current (travel) — streak days are counted in it
        const tz = deviceTimeZone();
        if (profile && profile.timezone !== tz) setUserProfile(uid, { timezone: tz }).catch(() => null);

        // Load journal entries in background — don't block auth ready
        getJournalEntries(uid, 30)
          .then(entries => setEntries(entries))
          .catch(() => setEntries([]));
      });
    });

    return () => {
      unsubProfile?.();
      unsubscribe();
    };
  }, [setLoaded, setUser, setEntries]);

  return { user, isLoaded };
}
