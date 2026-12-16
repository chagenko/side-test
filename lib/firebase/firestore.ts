import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  collection,
  query,
  orderBy,
  limit,
  getDocs,
  serverTimestamp,
  onSnapshot,
} from 'firebase/firestore';
import { db } from './config';
import type {
  UserProfile,
  DailyReading,
  GenericHoroscope,
  JournalEntry,
  NatalChart,
  Transit,
  ZodiacSign,
  WeeklyReading,
  UpcomingTransit,
  DailyCheckIn,
} from '../../types';

// Remove undefined values so Firestore doesn't throw on invalid field values
export function stripUndefined<T extends object>(obj: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(obj).filter(([, v]) => v !== undefined),
  ) as Partial<T>;
}

// ─── User Profile ─────────────────────────────────────────────────────────────

/** Live profile: premium (webhook) and streak (trigger) arrive without a reload. */
export function subscribeUserProfile(userId: string, cb: (p: UserProfile | null) => void): () => void {
  return onSnapshot(doc(db, 'users', userId), snap => cb(snap.exists() ? (snap.data() as UserProfile) : null), () => cb(null));
}

export async function getUserProfile(userId: string): Promise<UserProfile | null> {
  const snap = await getDoc(doc(db, 'users', userId));
  return snap.exists() ? (snap.data() as UserProfile) : null;
}

export async function setUserProfile(
  userId: string,
  profile: Partial<UserProfile>,
): Promise<void> {
  await setDoc(
    doc(db, 'users', userId),
    { ...stripUndefined(profile), updatedAt: serverTimestamp() },
    { merge: true },
  );
}

// ─── Natal Chart ──────────────────────────────────────────────────────────────

export async function getNatalChart(userId: string): Promise<NatalChart | null> {
  try {
    console.log('[getNatalChart] fetching for user:', userId);
    const snap = await getDoc(doc(db, 'users', userId, 'chart', 'natal'));
    console.log('[getNatalChart] document exists:', snap.exists());
    if (!snap.exists()) return null;
    const data = snap.data();
    console.log('[getNatalChart] data fields:', data ? Object.keys(data) : 'null');
    console.log('[getNatalChart] positions type:', typeof data?.positions, Array.isArray(data?.positions) ? `array(${data.positions.length})` : 'not an array');
    // Guard: positions must be an array (old Record format from previous CF version returns {})
    if (!data || !Array.isArray(data.positions)) {
      console.warn('[getNatalChart] positions field invalid — returning null');
      return null;
    }
    return data as NatalChart;
  } catch (err) {
    console.error('[getNatalChart] error:', err);
    return null;
  }
}

export async function setNatalChart(userId: string, chart: NatalChart): Promise<void> {
  await setDoc(doc(db, 'users', userId, 'chart', 'natal'), chart);
}

// ─── Readings ─────────────────────────────────────────────────────────────────

export async function getDailyReading(
  userId: string,
  date: string,
): Promise<DailyReading | null> {
  const snap = await getDoc(doc(db, 'users', userId, 'readings', date));
  return snap.exists() ? (snap.data() as DailyReading) : null;
}

export async function getGenericHoroscope(
  sign: ZodiacSign,
  date: string,
): Promise<GenericHoroscope | null> {
  const snap = await getDoc(doc(db, 'horoscopes', `${date}_${sign}`));
  return snap.exists() ? (snap.data() as GenericHoroscope) : null;
}

// ─── Readings — Weekly ────────────────────────────────────────────────────────

export async function getWeeklyReading(
  userId: string,
  weekKey: string,
): Promise<WeeklyReading | null> {
  const snap = await getDoc(doc(db, 'users', userId, 'readings', weekKey));
  return snap.exists() ? (snap.data() as WeeklyReading) : null;
}

// ─── Transits ─────────────────────────────────────────────────────────────────

export async function getTransits(userId: string, date: string): Promise<Transit[]> {
  const snap = await getDoc(doc(db, 'users', userId, 'transits', date));
  return snap.exists() ? (snap.data()?.transits ?? []) : [];
}

export async function getUpcomingTransits(userId: string): Promise<UpcomingTransit[]> {
  const snap = await getDoc(doc(db, 'users', userId, 'transits', 'upcoming'));
  return snap.exists() ? (snap.data()?.transits ?? []) : [];
}

// ─── Journal ──────────────────────────────────────────────────────────────────

export async function getJournalEntries(
  userId: string,
  limitCount = 20,
): Promise<JournalEntry[]> {
  const q = query(
    collection(db, 'users', userId, 'journal'),
    orderBy('createdAt', 'desc'),
    limit(limitCount),
  );
  const snap = await getDocs(q);
  return snap.docs.map(d => d.data() as JournalEntry);
}

export async function saveJournalEntry(
  userId: string,
  entry: JournalEntry,
): Promise<void> {
  await setDoc(doc(db, 'users', userId, 'journal', entry.id), stripUndefined(entry));
}

export async function deleteJournalEntry(
  userId: string,
  entryId: string,
): Promise<void> {
  await deleteDoc(doc(db, 'users', userId, 'journal', entryId));
}

// ─── Check-ins ────────────────────────────────────────────────────────────────

/** Merge-write so server enrichment (valence, transitIds, moonPhase) survives edits. */
export async function saveCheckIn(userId: string, checkIn: DailyCheckIn): Promise<void> {
  const { userId: uid, date, mood, energy, tags, note, createdAt, updatedAt } = checkIn;
  await setDoc(
    doc(db, 'users', userId, 'checkins', date),
    stripUndefined({ userId: uid, date, mood, energy, tags, note, createdAt, updatedAt }),
    { merge: true },
  );
}

export const HEALTH_CONSENT_VERSION = 1;

export async function giveHealthDataConsent(userId: string): Promise<void> {
  await setUserProfile(userId, { healthDataConsent: { version: HEALTH_CONSENT_VERSION, at: new Date().toISOString() } });
}

/** Withdrawing consent deletes all mood data (GDPR Art. 7(3) + 17). */
export async function withdrawHealthDataConsent(userId: string): Promise<void> {
  const snap = await getDocs(collection(db, 'users', userId, 'checkins'));
  await Promise.all(snap.docs.map(d => deleteDoc(d.ref)));
  await setUserProfile(userId, { healthDataConsent: null });
}

/** Latest check-ins (newest first) for the Journal timeline moods and the Mood × Moon view. */
export async function getRecentCheckIns(userId: string, count = 30): Promise<DailyCheckIn[]> {
  const q = query(collection(db, 'users', userId, 'checkins'), orderBy('date', 'desc'), limit(count));
  const snap = await getDocs(q);
  return snap.docs.map(d => d.data() as DailyCheckIn);
}

export async function getCheckIn(userId: string, date: string): Promise<DailyCheckIn | null> {
  const snap = await getDoc(doc(db, 'users', userId, 'checkins', date));
  return snap.exists() ? (snap.data() as DailyCheckIn) : null;
}

// ─── GDPR ─────────────────────────────────────────────────────────────────────

export async function deleteUserData(userId: string): Promise<void> {
  // Triggers the Cloud Function for cascading deletion of sub-collections
  await setDoc(
    doc(db, 'users', userId, '_meta', 'deleteRequest'),
    { requestedAt: serverTimestamp() },
  );
}
