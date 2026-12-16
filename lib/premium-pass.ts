import type { UserProfile } from '../types';

/** Mirrors functions/src/premium.ts → hasPremiumAccess. Display only; the server decides access. */
export const PASS_STREAK = 3;

export function withPremiumPass(p: UserProfile, nowMs = Date.now()): UserProfile {
  const paid = p.isPremium === true;
  const passActive = !paid && typeof p.premiumPassUntil === 'number' && p.premiumPassUntil > nowMs;
  return { ...p, paidPremium: paid, isPremium: paid || passActive, premiumPassActive: passActive };
}

/** ms until the premium day ends (0 if none active). */
export function passMsLeft(p: UserProfile | null | undefined, nowMs = Date.now()): number {
  if (!p?.premiumPassActive || typeof p.premiumPassUntil !== 'number') return 0;
  return Math.max(0, p.premiumPassUntil - nowMs);
}

export function passHoursLabel(ms: number): string {
  const h = Math.ceil(ms / 3_600_000);
  return h <= 1 ? 'less than an hour' : `${h} hours`;
}
