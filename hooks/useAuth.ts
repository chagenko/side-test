import { useEffect } from 'react';
import { onAuthChange } from '../lib/firebase/auth';
import { getUserProfile, getJournalEntries } from '../lib/firebase/firestore';
import { useUserStore } from '../lib/store/user-store';
import { useJournalStore } from '../lib/store/journal-store';
import { initRevenueCat, resetRevenueCat } from '../lib/payments/revenuecat';

export function useAuth() {
  const { user, isLoaded, setUser, setLoaded } = useUserStore();
  const { setEntries } = useJournalStore();

  useEffect(() => {
    const unsubscribe = onAuthChange(async (firebaseUser) => {
      if (firebaseUser) {
        const profile = await getUserProfile(firebaseUser.uid);
        // Fall back to minimal object so uid is always available (e.g. anonymous users)
        setUser(profile ?? { uid: firebaseUser.uid });
        initRevenueCat(firebaseUser.uid).catch(() => null);

        // Load journal entries in background — don't block auth ready
        getJournalEntries(firebaseUser.uid, 30)
          .then(entries => setEntries(entries))
          .catch(() => setEntries([]));
      } else {
        setUser(null);
        setEntries([]);
        resetRevenueCat().catch(() => null);
      }
      setLoaded(true);
    });

    return unsubscribe;
  }, [setLoaded, setUser, setEntries]);

  return { user, isLoaded };
}
