import { pickVariant, renderCopy, type CopyVars, type PushKind } from './push-copy';

/**
 * Push rules (pure, unit-tested). Summary:
 *  - two slots in the user's local time: morning (pushHour, default 8, 6–11) and evening (19:00)
 *  - nothing between 21:30 and the morning slot (quiet hours are implicit: no other slots)
 *  - max 2 pushes a day; max 1 per slot; evening only for "rhythm at risk" / "Premium day ends"
 *  - "extras" (everything except the daily reading) max 4 per 7 days
 *  - 5 pushes in a row without opening the app → paused until the next app open
 *  - every kind belongs to a category the user can switch off in Settings
 */
export type PushCategory = 'daily' | 'rituals' | 'sky' | 'insights' | 'account';
export interface PushPrefs { daily?: boolean; rituals?: boolean; sky?: boolean; insights?: boolean; account?: boolean }

export const KIND_CATEGORY: Record<PushKind, PushCategory> = {
  morning: 'daily', streak_risk: 'rituals', challenge: 'rituals', return_3: 'rituals', return_7: 'rituals',
  new_moon: 'sky', full_moon: 'sky', major_transit: 'sky', transit_teaser: 'sky',
  weekly_ready: 'insights', soul_season: 'insights',
  pass_ending: 'account', guest_save: 'account', guest_pass: 'account',
};

/** Deep links (Expo Router paths) — the app only follows paths from this list. */
export const KIND_URL: Record<PushKind, string> = {
  morning: '/today', streak_risk: '/today', challenge: '/today', return_3: '/today', return_7: '/journal',
  new_moon: '/journal', full_moon: '/today', major_transit: '/today', transit_teaser: '/today',
  weekly_ready: '/weekly', soul_season: '/chart', pass_ending: '/today',
  guest_save: '/account/upgrade', guest_pass: '/account/upgrade',
};

export const PUSH_LIMITS = { perDay: 2, extrasPer7Days: 4, ignoredPause: 5, eveningHour: 19, defaultHour: 8 } as const;

export interface PushState {
  history?: string[];                       // "YYYY-MM-DD:kind", newest last, max 20
  lastSentAt?: number;
  ignored?: number;                         // pushes sent since the last app open
  lastVariant?: Partial<Record<PushKind, number>>;
  once?: string[];                          // keys of one-off pushes, max 40
  soulPhase?: number;                       // last known Soul Season phase (1–8)
}

export interface PlanInput {
  uid: string;
  now: number;
  localDay: string;
  localHour: number;
  weekday: number;                          // 0 = Sunday
  pushHour?: number;
  prefs?: PushPrefs;
  isPremium: boolean;
  isGuest: boolean;
  streak: { current: number; longest: number; lastDay: string | null };
  yesterday: string;
  lastOpenedAt?: number;
  openedToday: boolean;
  daysSinceActive: number;
  lunar: 'new' | 'full' | null;
  transit?: { key: string; label: string; daysFromNow: number } | null;
  weeklyReady: boolean;
  soulPhase?: number;
  passUntil?: number;
  /** 3-day Premium challenge still open (no paid Premium, Premium day not used yet). */
  challengeActive?: boolean;
  vars: CopyVars;
}

export interface PlannedPush {
  kind: PushKind;
  category: PushCategory;
  title: string;
  body: string;
  url: string;
  variant: number;
  onceKey?: string;
}

export function slotFor(localHour: number, pushHour?: number): 'morning' | 'evening' | null {
  const h = typeof pushHour === 'number' && pushHour >= 6 && pushHour <= 11 ? pushHour : PUSH_LIMITS.defaultHour;
  if (localHour === h) return 'morning';
  if (localHour === PUSH_LIMITS.eveningHour) return 'evening';
  return null;
}

/** Pushes since the last app open; resets when the user opened the app after the last push. */
export function ignoredCount(s: PushState, lastOpenedAt?: number): number {
  if (!s.lastSentAt) return 0;
  if (typeof lastOpenedAt === 'number' && lastOpenedAt > s.lastSentAt) return 0;
  return s.ignored ?? 0;
}

function dayMinus(day: string, n: number): string {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().slice(0, 10);
}

export function planPush(inp: PlanInput, s: PushState): PlannedPush | null {
  const slot = slotFor(inp.localHour, inp.pushHour);
  if (!slot) return null;
  if (ignoredCount(s, inp.lastOpenedAt) >= PUSH_LIMITS.ignoredPause) return null;

  const hist = s.history ?? [];
  const today = hist.filter(h => h.startsWith(`${inp.localDay}:`));
  if (today.length >= PUSH_LIMITS.perDay) return null;
  const weekStart = dayMinus(inp.localDay, 6);
  const extras = hist.filter(h => h.slice(0, 10) >= weekStart && !h.endsWith(':morning')).length;
  const once = new Set(s.once ?? []);
  const on = (k: PushKind) => inp.prefs?.[KIND_CATEGORY[k]] !== false;

  const cands: { kind: PushKind; onceKey?: string; extra: boolean; ok: boolean }[] = [];
  const add = (kind: PushKind, ok: boolean, onceKey?: string, extra = true) => cands.push({ kind, ok, onceKey, extra });

  if (slot === 'morning') {
    if (today.length > 0) return null; // one per slot
    const t = inp.transit && inp.transit.daysFromNow <= 1 ? inp.transit : null;
    add('guest_pass', inp.isGuest && inp.streak.longest >= 3, 'guest_pass');
    add(inp.isPremium ? 'major_transit' : 'transit_teaser', !!t, t ? `transit:${t.key}` : undefined);
    add(inp.lunar === 'full' ? 'full_moon' : 'new_moon', inp.lunar !== null, `moon:${inp.localDay}`);
    add('soul_season', typeof inp.soulPhase === 'number' && typeof s.soulPhase === 'number' && inp.soulPhase !== s.soulPhase, `soul:${inp.soulPhase}:${inp.localDay.slice(0, 4)}`);
    add('weekly_ready', inp.isPremium && inp.weekday === 1 && inp.weeklyReady, `weekly:${inp.localDay}`);
    add('return_7', inp.daysSinceActive === 7, `ret7:${inp.localDay}`);
    add('return_3', inp.daysSinceActive === 3, `ret3:${inp.localDay}`);
    add('guest_save', inp.isGuest && inp.streak.longest >= 2, 'guest_save');
    add('morning', !inp.openedToday, undefined, false);
  } else {
    const passLeft = (inp.passUntil ?? 0) - inp.now;
    add('pass_ending', passLeft > 0 && passLeft <= 6 * 3600_000, `pass_end:${inp.passUntil}`);
    const alive = inp.streak.lastDay === inp.yesterday;
    add('challenge', !!inp.challengeActive && alive && inp.streak.current >= 1 && inp.streak.current <= 2, undefined, false);
    add('streak_risk', inp.streak.current >= 2 && alive, undefined, false);
    // evening never carries a second push of the same day unless it protects the rhythm or the Premium day
  }

  for (const c of cands) {
    if (!c.ok || !on(c.kind)) continue;
    if (c.onceKey && once.has(c.onceKey)) continue;
    if (c.extra && extras >= PUSH_LIMITS.extrasPer7Days) continue;
    const variant = pickVariant(inp.uid, inp.localDay, c.kind, s.lastVariant?.[c.kind]);
    const { title, body } = renderCopy(c.kind, variant, inp.vars);
    return { kind: c.kind, category: KIND_CATEGORY[c.kind], title, body, url: KIND_URL[c.kind], variant, onceKey: c.onceKey };
  }
  return null;
}

/** State after a run (also when nothing was sent: keeps the Soul Season baseline current). */
export function nextPushState(s: PushState, inp: PlanInput, sent: PlannedPush | null): PushState {
  const out: PushState = { ...s };
  if (typeof inp.soulPhase === 'number') out.soulPhase = inp.soulPhase;
  if (!sent) return out;
  out.history = [...(s.history ?? []), `${inp.localDay}:${sent.kind}`].slice(-20);
  out.ignored = ignoredCount(s, inp.lastOpenedAt) + 1;
  out.lastSentAt = inp.now;
  out.lastVariant = { ...(s.lastVariant ?? {}), [sent.kind]: sent.variant };
  if (sent.onceKey) out.once = [...(s.once ?? []), sent.onceKey].slice(-40);
  return out;
}

/** New / full moon: the crossing of 0° / 180° happened between yesterday's and today's ephemeris. */
export function lunarEvent(angleYesterday: number | null, angleToday: number | null): 'new' | 'full' | null {
  if (angleYesterday === null || angleToday === null) return null;
  const a = ((angleYesterday % 360) + 360) % 360, b = ((angleToday % 360) + 360) % 360;
  if (a > 270 && b < 90) return 'new';
  if (a < 180 && b >= 180) return 'full';
  return null;
}

export function moonPhaseName(angle: number): string {
  const names = ['New Moon', 'Waxing Crescent', 'First Quarter', 'Waxing Gibbous', 'Full Moon', 'Waning Gibbous', 'Last Quarter', 'Waning Crescent'];
  return names[Math.floor((((angle + 22.5) % 360) + 360) % 360 / 45)];
}

/** Soul Season phase (1–8) and label now, from the stored anchor (same mapping as the app). */
export function soulPhaseNow(anchor: { angle?: number; ratePerYear?: number; computedAt?: number | string } | undefined, nowMs: number): { phase: number; label: string } | undefined {
  if (!anchor || typeof anchor.angle !== 'number' || typeof anchor.ratePerYear !== 'number') return undefined;
  const at = typeof anchor.computedAt === 'number' ? anchor.computedAt : Date.parse(String(anchor.computedAt ?? ''));
  const years = Number.isFinite(at) ? (nowMs - at) / (365.25 * 86400_000) : 0;
  const angle = (((anchor.angle + anchor.ratePerYear * years) % 360) + 360) % 360;
  const idx = Math.floor(angle / 45);
  const labels = ['Early spring', 'Late spring', 'Early summer', 'Late summer', 'Early autumn', 'Late autumn', 'Early winter', 'Late winter'];
  return { phase: idx + 1, label: labels[idx] };
}
