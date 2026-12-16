import { addDays } from './streak';
import type { UserProfile } from '../types';

/**
 * 3-day Premium challenge — the visible version of the Premium day.
 * Progress = current rhythm (same streak the server counts in functions/src/premium.ts).
 * Pure: unit-tested in tests/growth.test.mjs.
 */
export const CHALLENGE_DAYS = 3;

export type ChallengeStatus = 'hidden' | 'active' | 'needs_account' | 'unlocked';

export interface ChallengeView {
  status: ChallengeStatus;
  day: number;             // days done in the current run, 0–3
  doneToday: boolean;
  title: string;
  body: string;
}

export function challengeView(u: UserProfile | null | undefined, today: string, nowMs = Date.now()): ChallengeView {
  const hidden = (): ChallengeView => ({ status: 'hidden', day: 0, doneToday: false, title: '', body: '' });
  if (!u || u.paidPremium === true) return hidden();
  if (typeof u.premiumPassUntil === 'number' && u.premiumPassUntil > nowMs) {
    return { status: 'unlocked', day: CHALLENGE_DAYS, doneToday: true, title: 'Challenge done ✦', body: 'Your 24 hours of Premium are running.' };
  }
  if (u.premiumPassUsed === true) return hidden();

  const s = u.streak;
  const alive = !!s?.lastDay && (s.lastDay === today || s.lastDay === addDays(today, -1));
  const day = alive ? Math.min(CHALLENGE_DAYS, s?.current ?? 0) : 0;
  const doneToday = s?.lastDay === today;
  const guest = u.isGuest === true;

  if (day >= CHALLENGE_DAYS) {
    return guest
      ? { status: 'needs_account', day, doneToday, title: 'You did it: 3 of 3 ✦', body: 'Create your free account to unlock 24 hours of Premium.' }
      : { status: 'active', day, doneToday, title: '3 of 3 ✦', body: 'Your Premium day is being unlocked.' };
  }
  const left = CHALLENGE_DAYS - day;
  if (day === 0) {
    return { status: 'active', day, doneToday, title: '3-day challenge', body: 'Check in 3 days in a row and get 24 hours of Premium for free.' };
  }
  if (doneToday) {
    return {
      status: 'active', day, doneToday,
      title: `${day} of ${CHALLENGE_DAYS} days done`,
      body: left === 1 ? 'Come back tomorrow for 24 hours of Premium.' : `Come back in the next ${left} days for 24 hours of Premium.`,
    };
  }
  return { status: 'active', day, doneToday, title: `Day ${day + 1} of ${CHALLENGE_DAYS} is waiting`, body: 'Check in today to keep your challenge going.' };
}

/** Progress right after today's first check-in / entry (before the server has updated the streak). */
export function viewAfterActivity(u: UserProfile, today: string, nowMs = Date.now()): ChallengeView {
  const s = u.streak;
  if (s?.lastDay === today) return challengeView(u, today, nowMs);
  const current = s?.lastDay === addDays(today, -1) ? (s.current ?? 0) + 1 : 1;
  return challengeView({ ...u, streak: { ...(s ?? { longest: 0, freezeWeek: null, freezesUsed: 0 }), current, longest: Math.max(s?.longest ?? 0, current), lastDay: today } as UserProfile['streak'] }, today, nowMs);
}
