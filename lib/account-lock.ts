import { useEffect, useState } from 'react';
import { getRevealVariant, isAccountLocked, type RevealVariant } from './experiments';

export { isAccountLocked };
import { isGuestUser } from './firebase/auth';
import { useUserStore } from './store/user-store';

/** Same lock everywhere (reveal, chart tab, wheel, share). See isAccountLocked in experiments.ts. */
export function useAccountLock(): { locked: boolean; variant: RevealVariant | null } {
  const [variant, setVariant] = useState<RevealVariant | null>(null);
  useEffect(() => { getRevealVariant().then(setVariant).catch(() => setVariant('full')); }, []);
  const user = useUserStore(s => s.user);
  const guest = user?.isGuest === false ? false : (user?.isGuest === true || isGuestUser());
  return { locked: isAccountLocked(variant, guest, user?.paidPremium === true), variant };
}
