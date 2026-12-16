import * as functions from 'firebase-functions/v2';
import * as admin from 'firebase-admin';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { localDayIn } from './local-day';
import { moonPhaseFrom } from './rituals';
import { hasPremiumAccess } from './premium';
import {
  planPush, nextPushState, lunarEvent, moonPhaseName, soulPhaseNow, slotFor,
  type PlanInput, type PlannedPush, type PushState,
} from './push-plan';

if (!admin.apps.length) admin.initializeApp();

const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function localClock(tz: string | undefined, date: Date): { hour: number; weekday: number } {
  try {
    const parts = new Intl.DateTimeFormat('en-US', { timeZone: tz || 'UTC', hour: 'numeric', hourCycle: 'h23', weekday: 'short' }).formatToParts(date);
    const hour = Number(parts.find(p => p.type === 'hour')?.value ?? date.getUTCHours()) % 24;
    const wd = parts.find(p => p.type === 'weekday')?.value ?? 'Sun';
    return { hour, weekday: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(wd) };
  } catch {
    return { hour: date.getUTCHours(), weekday: date.getUTCDay() };
  }
}

function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 86400_000);
}

function cap(s: string): string { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }

interface ExpoMessage { to: string; title: string; body: string; sound: 'default'; channelId: string; data: Record<string, string> }

async function sendExpo(messages: ExpoMessage[]): Promise<{ status: string; details?: { error?: string } }[]> {
  const out: { status: string; details?: { error?: string } }[] = [];
  for (let i = 0; i < messages.length; i += 100) {
    const chunk = messages.slice(i, i + 100);
    try {
      const res = await fetch(EXPO_PUSH_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(chunk),
      });
      const json = (await res.json()) as { data?: { status: string; details?: { error?: string } }[] };
      out.push(...(json.data ?? chunk.map(() => ({ status: 'error' }))));
    } catch (e) {
      functions.logger.error('Expo push request failed', e);
      out.push(...chunk.map(() => ({ status: 'error' })));
    }
  }
  return out;
}

async function commitInChunks(db: admin.firestore.Firestore, writes: [admin.firestore.DocumentReference, Record<string, unknown>][]): Promise<void> {
  for (let i = 0; i < writes.length; i += 400) {
    const batch = db.batch();
    writes.slice(i, i + 400).forEach(([ref, data]) => batch.set(ref, data, { merge: true }));
    await batch.commit();
  }
}

/**
 * Hourly dispatcher. Each run handles users whose local time is at one of their two slots
 * (morning pushHour, evening 19:00). Rules live in push-plan.ts.
 * Replaces the old morningNotifications / transitAlertNotifications crons (07:00 / 18:00 UTC,
 * which sent Expo tokens to FCM and therefore never arrived).
 */
export const pushDispatcher = onSchedule(
  { schedule: '0 * * * *', timeZone: 'UTC', region: 'europe-west1', timeoutSeconds: 300, memory: '512MiB' },
  async () => {
    const db = admin.firestore();
    const now = new Date();
    const nowMs = now.getTime();

    const usersSnap = await db.collection('users').where('notificationsEnabled', '==', true).get();
    if (usersSnap.empty) return;

    // Shared data, loaded once per run
    const utcToday = now.toISOString().slice(0, 10);
    const utcYesterday = new Date(nowMs - 86400_000).toISOString().slice(0, 10);
    const [ephToday, ephYesterday] = await Promise.all([db.doc(`ephemeris/${utcToday}`).get(), db.doc(`ephemeris/${utcYesterday}`).get()]);
    const angleOf = (s: admin.firestore.DocumentSnapshot) => {
      const p = s.get('positions') as Record<string, { longitude: number }> | undefined;
      return p?.sun && p?.moon ? moonPhaseFrom(p.sun.longitude, p.moon.longitude).angle : null;
    };
    const aToday = angleOf(ephToday);
    const lunar = lunarEvent(angleOf(ephYesterday), aToday);
    const phaseName = aToday === null ? 'Waxing Crescent' : moonPhaseName(aToday);
    const horoscopeCache = new Map<string, string | undefined>();

    const planned: { ref: admin.firestore.DocumentReference; token: string; push: PlannedPush; state: PushState }[] = [];
    const baselineOnly: { ref: admin.firestore.DocumentReference; state: PushState }[] = [];

    for (const doc of usersSnap.docs) {
      const u = doc.data();
      const token = typeof u.pushToken === 'string' ? u.pushToken : '';
      if (!token.startsWith('ExponentPushToken[') && !token.startsWith('ExpoPushToken[')) continue;
      if (u.onboardingComplete !== true) continue;

      const tz = (u.timezone as string | undefined) ?? (u.birthTimezone as string | undefined);
      const { hour, weekday } = localClock(tz, now);
      if (!slotFor(hour, u.pushHour)) continue;               // cheap filter: most users skip here

      try {
        const localDay = localDayIn(tz, now);
        const yesterday = localDayIn(tz, new Date(nowMs - 86400_000));
        const streak = (u.streak ?? {}) as { current?: number; longest?: number; lastDay?: string | null };
        const lastOpenedAt = typeof u.lastOpenedAt === 'number' ? u.lastOpenedAt : undefined;
        const openedDay = lastOpenedAt ? localDayIn(tz, new Date(lastOpenedAt)) : null;
        const lastActive = [streak.lastDay ?? null, openedDay].filter(Boolean).sort().pop() as string | undefined;
        const premium = hasPremiumAccess(u, nowMs);
        const sign = String(u.sunSign ?? '').toLowerCase();

        // Today's headline: personal reading (premium) or the sign's horoscope
        let headline: string | undefined;
        if (premium) {
          const r = await db.doc(`users/${doc.id}/readings/${utcToday}`).get();
          headline = r.get('headline') as string | undefined;
        }
        if (!headline && sign) {
          if (!horoscopeCache.has(sign)) {
            const h = await db.doc(`horoscopes/${utcToday}_${sign}`).get();
            horoscopeCache.set(sign, h.get('headline') as string | undefined);
          }
          headline = horoscopeCache.get(sign);
        }

        // Strongest transit in the next day
        let transit: PlanInput['transit'] = null;
        const up = await db.doc(`users/${doc.id}/transits/upcoming`).get();
        const list = (up.get('transits') ?? []) as { transitPlanet: string; aspect: string; natalPlanet: string; significance: string; daysFromNow: number; date?: string }[];
        const top = list.filter(t => t.significance === 'high' && t.daysFromNow >= 0 && t.daysFromNow <= 1).sort((a, b) => a.daysFromNow - b.daysFromNow)[0];
        if (top) transit = { key: `${top.transitPlanet}_${top.aspect}_${top.natalPlanet}_${top.date ?? ''}`, label: `${cap(top.transitPlanet)} ${top.aspect} your ${cap(top.natalPlanet)}`, daysFromNow: top.daysFromNow };

        let weeklyReady = false;
        if (premium && weekday === 1) {
          const monday = localDay;
          weeklyReady = (await db.doc(`users/${doc.id}/readings/week_${monday}`).get()).exists;
        }

        const soul = soulPhaseNow(u.soulSeason, nowMs);
        const input: PlanInput = {
          uid: doc.id, now: nowMs, localDay, localHour: hour, weekday, pushHour: u.pushHour,
          prefs: u.pushPrefs, isPremium: premium, isGuest: u.isGuest === true,
          streak: { current: streak.current ?? 0, longest: streak.longest ?? 0, lastDay: streak.lastDay ?? null },
          yesterday, lastOpenedAt, openedToday: openedDay === localDay,
          daysSinceActive: lastActive ? daysBetween(lastActive, localDay) : 0,
          lunar, transit, weeklyReady, soulPhase: soul?.phase,
          passUntil: typeof u.premiumPassUntil === 'number' ? u.premiumPassUntil : undefined,
          challengeActive: u.isPremium !== true && u.premiumPassUsed !== true,
          vars: {
            weekday: WEEKDAYS[weekday] ?? 'today', sign: cap(sign) || 'friend', headline, moonPhase: phaseName,
            streak: streak.current ?? 0, transit: transit?.label, when: transit ? (transit.daysFromNow === 0 ? 'Today' : 'Tomorrow') : undefined,
            season: soul?.label.toLowerCase(),
          },
        };
        const prev = (u.push ?? {}) as PushState;
        const push = planPush(input, prev);
        const state = nextPushState(prev, input, push);
        if (push) planned.push({ ref: doc.ref, token, push, state });
        else if (state.soulPhase !== prev.soulPhase) baselineOnly.push({ ref: doc.ref, state });
      } catch (e) {
        functions.logger.error(`push planning failed for ${doc.id}`, e);
      }
    }

    if (planned.length) {
      const tickets = await sendExpo(planned.map(p => ({
        to: p.token, title: p.push.title, body: p.push.body, sound: 'default', channelId: 'default',
        data: { url: p.push.url, kind: p.push.kind, category: p.push.category },
      })));
      const writes: [admin.firestore.DocumentReference, Record<string, unknown>][] = [];
      planned.forEach((p, i) => {
        const t = tickets[i];
        if (t?.status === 'ok') writes.push([p.ref, { push: p.state }]);
        else if (t?.details?.error === 'DeviceNotRegistered') writes.push([p.ref, { pushToken: admin.firestore.FieldValue.delete(), notificationsEnabled: false }]);
      });
      await commitInChunks(db, writes);
    }
    if (baselineOnly.length) await commitInChunks(db, baselineOnly.map(b => [b.ref, { push: b.state }]));
    functions.logger.info(`pushDispatcher: ${planned.length} sent of ${usersSnap.size} enabled`);
  },
);
