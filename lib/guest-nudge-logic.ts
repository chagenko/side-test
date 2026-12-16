/** Pure rules for the guest "save your data" nudge (unit-tested in tests/guest-nudge.test.mjs). */
export interface NudgeState {
  activity: number;              // check-ins + journal entries saved as a guest
  dismissCount: number;
  lastDismissedAt: number | null;
  activityAtDismiss: number;
}

export const EMPTY_NUDGE: NudgeState = { activity: 0, dismissCount: 0, lastDismissedAt: null, activityAtDismiss: 0 };

const DAY = 86_400_000;
/** Snooze grows with every "not now": 1 day, 3 days, then weekly. */
export const SNOOZE_MS = [1 * DAY, 3 * DAY, 7 * DAY];
/** …but more saved data at risk brings it back sooner. */
export const ACTIVITY_COMEBACK = 3;

export function shouldShowNudge(s: NudgeState, now: number, isGuest: boolean, shownThisSession: boolean, triggeredByActivity: boolean): boolean {
  if (!isGuest || s.activity < 1) return false;                  // nothing worth saving yet
  if (s.lastDismissedAt === null) return triggeredByActivity || !shownThisSession;
  if (s.activity - s.activityAtDismiss >= ACTIVITY_COMEBACK) return triggeredByActivity || !shownThisSession;
  const snooze = SNOOZE_MS[Math.min(s.dismissCount - 1, SNOOZE_MS.length - 1)] ?? SNOOZE_MS[0];
  return now - s.lastDismissedAt >= snooze && !shownThisSession;
}

export function dismissNudge(s: NudgeState, now: number): NudgeState {
  return { ...s, dismissCount: s.dismissCount + 1, lastDismissedAt: now, activityAtDismiss: s.activity };
}

export function nudgeCopy(journalEntries: number, streakDays = 0): { title: string; body: string; reason: string } {
  // A guest who kept a 3-day rhythm has earned a Premium day — the strongest reason to sign up
  if (streakDays >= 3) {
    return {
      title: 'You earned a free Premium day',
      body: 'You kept a 3-day rhythm. Create a free account to unlock it and keep your chart safe.',
      reason: 'premium_day',
    };
  }
  const what = journalEntries > 0
    ? `your chart and ${journalEntries} journal ${journalEntries === 1 ? 'entry' : 'entries'}`
    : 'your chart and check-ins';
  return {
    title: 'Saved only on this device',
    body: `Create a free account so ${what} stay safe if you switch or lose your phone.`,
    reason: 'save',
  };
}
