import * as admin from 'firebase-admin';
import * as crypto from 'crypto';
import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { defineString } from 'firebase-functions/params';

if (!admin.apps.length) admin.initializeApp();

/**
 * Birth-place search proxy. Runs BEFORE sign-up, so it works without auth and is protected by:
 * input validation, a 30-day Firestore cache, a per-IP daily limit and a global daily cap.
 *
 * Provider: Geoapify (autocomplete allowed, free tier) when GEOAPIFY_KEY is set in
 * functions/.env.<project>; otherwise OpenStreetMap Nominatim, which must never be called
 * from clients and allows max 1 request/second for the whole app → global throttle below.
 */
const geoapifyKey = defineString('GEOAPIFY_KEY', { default: '' });

export const PLACE_LIMITS = { perIpPerDay: 80, globalPerDay: 5000, minChars: 3, maxChars: 80 };

export interface Place {
  id: string;
  displayName: string;
  city: string;
  country: string;
  lat: number;
  lon: number;
  timezone: string | null;
}

export function normaliseQuery(q: unknown): string | null {
  if (typeof q !== 'string') return null;
  const s = q.normalize('NFC').replace(/[\u0000-\u001f<>{}\[\]\\]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
  if (s.length < PLACE_LIMITS.minChars || s.length > PLACE_LIMITS.maxChars) return null;
  return s;
}

function hash(s: string): string {
  return crypto.createHash('sha256').update(s).digest('hex').slice(0, 32);
}

async function geoapify(q: string, key: string): Promise<Place[]> {
  const url = `https://api.geoapify.com/v1/geocode/autocomplete?text=${encodeURIComponent(q)}&type=city&limit=6&lang=en&format=json&apiKey=${key}`;
  const r = await fetch(url);
  if (!r.ok) throw new Error(`geoapify ${r.status}`);
  const j = await r.json() as { results?: { place_id: string; city?: string; name?: string; county?: string; state?: string; country?: string; lat: number; lon: number; timezone?: { name?: string } }[] };
  return (j.results ?? []).map(p => {
    const city = p.city ?? p.name ?? p.county ?? p.state ?? q;
    return { id: p.place_id, city, country: p.country ?? '', displayName: `${city}${p.country ? `, ${p.country}` : ''}`, lat: p.lat, lon: p.lon, timezone: p.timezone?.name ?? null };
  });
}

async function nominatim(q: string): Promise<Place[]> {
  // Global throttle: ≥ 1.1 s between calls across all instances (usage policy)
  const db = admin.firestore();
  const ref = db.doc('_system/nominatimThrottle');
  const waitMs = await db.runTransaction(async tx => {
    const last = (await tx.get(ref)).get('at') as number | undefined;
    const next = Math.max(Date.now(), (last ?? 0) + 1100);
    tx.set(ref, { at: next });
    return next - Date.now();
  });
  if (waitMs > 3000) throw new HttpsError('resource-exhausted', 'Search is busy, try again in a moment');
  if (waitMs > 0) await new Promise(res => setTimeout(res, waitMs));
  const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(q)}&format=jsonv2&limit=6&addressdetails=1&featureType=settlement`;
  const r = await fetch(url, { headers: { 'User-Agent': 'Siderea/1.0 (hello@siderea.app)' } });
  if (!r.ok) throw new Error(`nominatim ${r.status}`);
  const j = await r.json() as { place_id: number; lat: string; lon: string; address?: Record<string, string> }[];
  return j.map(p => {
    const a = p.address ?? {};
    const city = a.city ?? a.town ?? a.village ?? a.municipality ?? a.county ?? q;
    return { id: String(p.place_id), city, country: a.country ?? '', displayName: `${city}${a.country ? `, ${a.country}` : ''}`, lat: Number(p.lat), lon: Number(p.lon), timezone: null };
  });
}

export async function consumePlaceQuota(ip: string): Promise<void> {
  const db = admin.firestore();
  const day = new Date().toISOString().slice(0, 10);
  const ipRef = db.doc(`_system/placeQuota_${day}_${hash(ip)}`);
  const gRef = db.doc(`_system/placeQuota_${day}`);
  await db.runTransaction(async tx => {
    const [a, b] = await Promise.all([tx.get(ipRef), tx.get(gRef)]);
    const ipCount = (a.get('count') as number | undefined) ?? 0;
    const gCount = (b.get('count') as number | undefined) ?? 0;
    if (ipCount >= PLACE_LIMITS.perIpPerDay || gCount >= PLACE_LIMITS.globalPerDay) {
      throw new HttpsError('resource-exhausted', 'Search limit reached for today');
    }
    tx.set(ipRef, { count: ipCount + 1 }, { merge: true });
    tx.set(gRef, { count: gCount + 1 }, { merge: true });
  });
}

export const searchPlaces = onCall({ region: 'europe-west1', maxInstances: 5 }, async (request) => {
  const q = normaliseQuery((request.data as { q?: unknown })?.q);
  if (!q) throw new HttpsError('invalid-argument', 'Query must be 3–80 characters');
  const db = admin.firestore();
  const cacheRef = db.doc(`geocache/${hash(q)}`);
  const cached = await cacheRef.get();
  const maxAge = 30 * 86_400_000;
  if (cached.exists && Date.now() - (cached.get('at') as number) < maxAge) {
    return { places: cached.get('places') as Place[], source: 'cache' };
  }
  await consumePlaceQuota(request.rawRequest.ip ?? 'unknown');
  const key = geoapifyKey.value();
  let places: Place[];
  try {
    places = key ? await geoapify(q, key) : await nominatim(q);
  } catch (e) {
    if (e instanceof HttpsError) throw e;
    console.error('searchPlaces provider error', e);
    throw new HttpsError('unavailable', 'Place search is unavailable right now');
  }
  await cacheRef.set({ q, places, at: Date.now(), provider: key ? 'geoapify' : 'nominatim' });
  return { places, source: key ? 'geoapify' : 'nominatim' };
});
