import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { EMPTY_NUDGE, dismissNudge, shouldShowNudge, type NudgeState } from './guest-nudge-logic';
import { isGuestUser } from './firebase/auth';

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
export function recordActivity(_kind: 'journal' | 'checkin'): void {
  if (!isGuestUser()) return;
  const store = useGuestNudge.getState();
  const next = { ...store.state, activity: store.state.activity + 1 };
  persist(next);
  useGuestNudge.setState({ state: next });
  setTimeout(() => useGuestNudge.getState().evaluate(true), 900);   // let the "Saved" moment land first
}
