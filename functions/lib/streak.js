"use strict";
/**
 * Streak logic — pure, no I/O. THIS FILE EXISTS TWICE (functions/src/streak.ts and lib/streak.ts)
 * and must stay byte-identical; tests/functions.test.mjs fails if they drift.
 *
 * A "day" is a local calendar day string YYYY-MM-DD in the user's timezone.
 * A day counts if the user saved a check-in OR a journal entry.
 * Freezes bridge missed days: 1 per ISO week (free), 2 (premium).
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.EMPTY_STREAK = exports.MILESTONES = void 0;
exports.freezesPerWeek = freezesPerWeek;
exports.isValidDay = isValidDay;
exports.dayDiff = dayDiff;
exports.addDays = addDays;
exports.isoWeek = isoWeek;
exports.applyActivity = applyActivity;
exports.displayStreak = displayStreak;
/** 29.5-day lunar rhythm: 1, 2, 3, 6 and 12 lunar cycles. */
exports.MILESTONES = [
    { days: 3, label: 'Three days' },
    { days: 7, label: 'One week' },
    { days: 14, label: 'Two weeks' },
    { days: 29, label: 'One lunar cycle' },
    { days: 59, label: 'Two lunar cycles' },
    { days: 88, label: 'Three lunar cycles' },
    { days: 177, label: 'Half a lunar year' },
    { days: 354, label: 'A lunar year' },
];
exports.EMPTY_STREAK = {
    current: 0, longest: 0, lastDay: null, freezeWeek: null, freezesUsed: 0, lastMilestone: null, lastMilestoneDay: null,
};
function freezesPerWeek(isPremium) {
    return isPremium ? 2 : 1;
}
function toUtc(day) {
    const [y, m, d] = day.split('-').map(Number);
    return Date.UTC(y, m - 1, d);
}
function isValidDay(day) {
    if (typeof day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day))
        return false;
    const t = toUtc(day);
    return !Number.isNaN(t) && new Date(t).toISOString().slice(0, 10) === day;
}
/** Whole days from a to b (b - a). */
function dayDiff(a, b) {
    return Math.round((toUtc(b) - toUtc(a)) / 86_400_000);
}
function addDays(day, n) {
    return new Date(toUtc(day) + n * 86_400_000).toISOString().slice(0, 10);
}
/** ISO-8601 week id, e.g. 2026-W51. */
function isoWeek(day) {
    const date = new Date(toUtc(day));
    const dow = (date.getUTCDay() + 6) % 7; // Mon=0
    date.setUTCDate(date.getUTCDate() - dow + 3); // Thursday of this week
    const year = date.getUTCFullYear();
    const jan4 = new Date(Date.UTC(year, 0, 4));
    const week = 1 + Math.round(((date.getTime() - jan4.getTime()) / 86_400_000 - 3 + ((jan4.getUTCDay() + 6) % 7)) / 7);
    return `${year}-W${String(week).padStart(2, '0')}`;
}
function freezesLeft(s, day, isPremium) {
    const used = s.freezeWeek === isoWeek(day) ? s.freezesUsed : 0;
    return Math.max(0, freezesPerWeek(isPremium) - used);
}
/** Register activity on `day`. Same day or earlier days never change the streak. */
function applyActivity(prev, day, isPremium) {
    const s = { ...exports.EMPTY_STREAK, ...(prev ?? {}) };
    if (s.lastDay && dayDiff(s.lastDay, day) <= 0) {
        return { state: s, changed: false, milestone: null, freezesUsedNow: 0 };
    }
    const gap = s.lastDay ? dayDiff(s.lastDay, day) : null;
    const missed = gap === null ? 0 : gap - 1;
    const week = isoWeek(day);
    let freezesUsedNow = 0;
    let current;
    if (gap === 1) {
        current = s.current + 1;
    }
    else if (gap !== null && s.current > 0 && missed <= freezesLeft(s, day, isPremium)) {
        current = s.current + 1;
        freezesUsedNow = missed;
    }
    else {
        current = 1;
    }
    const usedBefore = s.freezeWeek === week ? s.freezesUsed : 0;
    const hit = exports.MILESTONES.find(m => m.days === current) ?? null;
    const state = {
        current,
        longest: Math.max(s.longest, current),
        lastDay: day,
        freezeWeek: freezesUsedNow > 0 || s.freezeWeek === week ? week : s.freezeWeek,
        freezesUsed: freezesUsedNow > 0 ? usedBefore + freezesUsedNow : (s.freezeWeek === week ? s.freezesUsed : 0),
        lastMilestone: hit ? hit.days : (s.lastMilestone ?? null),
        lastMilestoneDay: hit ? day : (s.lastMilestoneDay ?? null),
    };
    return { state, changed: true, milestone: hit, freezesUsedNow };
}
/** What the UI should show today, without writing anything. */
function displayStreak(s, today, isPremium) {
    const st = { ...exports.EMPTY_STREAK, ...(s ?? {}) };
    if (!st.lastDay || st.current === 0) {
        return { current: 0, longest: st.longest, doneToday: false, atRisk: false, coveredByFreeze: false };
    }
    const gap = dayDiff(st.lastDay, today);
    if (gap <= 0)
        return { current: st.current, longest: st.longest, doneToday: true, atRisk: false, coveredByFreeze: false };
    if (gap === 1)
        return { current: st.current, longest: st.longest, doneToday: false, atRisk: true, coveredByFreeze: false };
    if (gap - 1 <= freezesLeft(st, today, isPremium)) {
        return { current: st.current, longest: st.longest, doneToday: false, atRisk: true, coveredByFreeze: true };
    }
    return { current: 0, longest: st.longest, doneToday: false, atRisk: false, coveredByFreeze: false };
}
//# sourceMappingURL=streak.js.map