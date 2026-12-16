import AsyncStorage from '@react-native-async-storage/async-storage';
import { setSuperProperties } from './analytics';

/**
 * A/B switches. Assignment is per install, stored locally, sent with every analytics event
 * (super property) so funnels can be split by variant.
 *
 * EXPO_PUBLIC_REVEAL_VARIANT = full | teased | gated  → everyone gets that variant (tests, sandbox)
 *                            = ab (default)          → random split by REVEAL_WEIGHTS
 */
export type RevealVariant = 'full' | 'teased' | 'gated';
export const REVEAL_VARIANTS: RevealVariant[] = ['full', 'teased', 'gated'];

/** gated stays at 0 until the App Store question is settled (Guideline 5.1.1, see doc). */
export const REVEAL_WEIGHTS: Record<RevealVariant, number> = { full: 0.5, teased: 0.5, gated: 0 };

const KEY = 'siderea_exp_reveal_v1';

export function pickWeighted(r: number, weights: Record<RevealVariant, number>): RevealVariant {
  const total = REVEAL_VARIANTS.reduce((a, v) => a + Math.max(0, weights[v]), 0) || 1;
  let acc = 0;
  for (const v of REVEAL_VARIANTS) {
    acc += Math.max(0, weights[v]) / total;
    if (r < acc) return v;
  }
  return 'full';
}

export function parseOverride(raw: string | undefined): RevealVariant | null {
  return raw === 'full' || raw === 'teased' || raw === 'gated' ? raw : null;
}

let cached: RevealVariant | null = null;

export async function getRevealVariant(): Promise<RevealVariant> {
  if (cached) return cached;
  const forced = parseOverride(process.env.EXPO_PUBLIC_REVEAL_VARIANT);
  if (forced) { cached = forced; setSuperProperties({ reveal_variant: forced }); return forced; }
  try {
    const stored = parseOverride((await AsyncStorage.getItem(KEY)) ?? undefined);
    if (stored) cached = stored;
  } catch { /* fall through */ }
  if (!cached) {
    cached = pickWeighted(Math.random(), REVEAL_WEIGHTS);
    AsyncStorage.setItem(KEY, cached).catch(() => null);
  }
  setSuperProperties({ reveal_variant: cached });
  return cached;
}

/**
 * One rule for every view (reveal, chart tab, wheel, share): in the teased/gated variants a guest
 * sees the Sun only; Moon and Rising unlock with a free account. Paying users are never locked.
 */
export function isAccountLocked(variant: RevealVariant | null, isGuest: boolean, paidPremium: boolean): boolean {
  if (!isGuest || paidPremium) return false;
  return variant === 'teased' || variant === 'gated';
}
