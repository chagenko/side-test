import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { EMPTY_NUDGE, dismissNudge, shouldShowNudge, type NudgeState } from './guest-nudge-logic';
import { isGuestUser } from './firebase/auth';
import { useUserStore } from './store/user-store';
import { useToast } from './toast';
import { viewAfterActivity } from './premium-challenge';
import { localDay } from './date';
import { track } from './analytics';

const KEY = 'siderea_guest_nudge_v1';

interface Store {
  state: NudgeState;
  loaded: boolean;
  visible: boolean;
  shownThisSession: boolean;
  load: () => Promise<void>;
  evaluate: (triggeredByActivity?: boolean) => void;
  dismiss: () => void;
  hide: () => void;
}

function persist(s: NudgeState) {
  AsyncStorage.setItem(KEY, JSON.stringify(s)).catch(() => null);
}

export const useGuestNudge = create<Store>((set, get) => ({
  state: EMPTY_NUDGE,
  loaded: false,
  visible: false,
  shownThisSession: false,
  load: async () => {
    try {
      const raw = await AsyncStorage.getItem(KEY);
      set({ state: raw ? { ...EMPTY_NUDGE, ...JSON.parse(raw) } : EMPTY_NUDGE, loaded: true });
    } catch {
      set({ loaded: true });
    }
    get().evaluate(false);
  },
  evaluate: (triggeredByActivity = false) => {
    const { state, shownThisSession, loaded, visible } = get();
    if (!loaded || visible) return;
    if (shouldShowNudge(state, Date.now(), isGuestUser(), shownThisSession, triggeredByActivity)) {
      set({ visible: true, shownThisSession: true });
    }
  },
  dismiss: () => {
    const next = dismissNudge(get().state, Date.now());
    persist(next);
    set({ state: next, visible: false });
  },
  hide: () => set({ visible: false }),
}));

/** Call after a guest saves something (check-in, journal). Counts and may show the nudge. */
const announced = new Set<string>();

/** Challenge progress toast after the first check-in / entry of the day. */
function announceChallenge(): boolean {
  const u = useUserStore.getState().user;
  if (!u) return false;
  const today = localDay();
  if (announced.has(today) || u.streak?.lastDay === today) return false;
  announced.add(today);
  const v = viewAfterActivity(u, today);
  if (v.status === 'hidden' || v.status === 'unlocked') return false;
  track('nudge_shown', { kind: 'challenge_progress', day: v.day });
  setTimeout(() => useToast.getState().show(v.status === 'needs_account'
    ? { title: v.title, body: v.body, tone: 'premium', cta: { label: 'Create account', href: '/account/upgrade' } }
    : { title: v.title, body: v.body, tone: 'premium' }), 700);
  return true;
}

export function recordActivity(_kind: 'journal' | 'checkin'): void {
  const toasted = announceChallenge();
  if (!isGuestUser()) return;
  const store = useGuestNudge.getState();
  const next = { ...store.state, activity: store.state.activity + 1 };
  persist(next);
  useGuestNudge.setState({ state: next });
  if (toasted) return;   // one message at a time; the save nudge comes back on the next activity
  setTimeout(() => useGuestNudge.getState().evaluate(true), 900);   // let the "Saved" moment land first
}
