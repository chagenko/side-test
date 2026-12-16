"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.refreshSoulSeason = exports.calculateChart = void 0;
exports.sweLonAt = sweLonAt;
exports.localToUtcHour = localToUtcHour;
const admin = require("firebase-admin");
const https_1 = require("firebase-functions/v2/https");
const ai_guard_1 = require("./ai-guard");
const soul_season_1 = require("./soul-season");
if (!admin.apps.length)
    admin.initializeApp();
const db = admin.firestore();
// eslint-disable-next-line @typescript-eslint/no-require-imports
const swe = require('swisseph');
/** Sun + Moon ecliptic longitude at a Julian day (UT). */
function sweLonAt(jdUt) {
    return {
        sun: swe.swe_calc_ut(jdUt, 0, swe.SEFLG_SPEED).longitude ?? 0,
        moon: swe.swe_calc_ut(jdUt, 1, swe.SEFLG_SPEED).longitude ?? 0,
    };
}
const PLANETS = [
    { name: 'sun', id: 0 },
    { name: 'moon', id: 1 },
    { name: 'mercury', id: 2 },
    { name: 'venus', id: 3 },
    { name: 'mars', id: 4 },
    { name: 'jupiter', id: 5 },
    { name: 'saturn', id: 6 },
    { name: 'uranus', id: 7 },
    { name: 'neptune', id: 8 },
    { name: 'pluto', id: 9 },
];
const SIGNS = [
    'aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo',
    'libra', 'scorpio', 'sagittarius', 'capricorn', 'aquarius', 'pisces',
];
/**
 * Convert local birth time to UTC decimal hours.
 * Uses Intl.DateTimeFormat to determine the timezone offset at the given birth date.
 */
function localToUtcHour(birthDate, birthTime, timezone) {
    const [h, m] = birthTime.split(':').map(Number);
    if (!timezone)
        return h + m / 60;
    try {
        // Pick noon UTC on birth date as reference to determine timezone offset
        const [year, month, day] = birthDate.split('-').map(Number);
        const refUtc = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
        // Get UTC and local representations of the same instant
        const utcDate = new Date(refUtc.toLocaleString('en-US', { timeZone: 'UTC' }));
        const tzDate = new Date(refUtc.toLocaleString('en-US', { timeZone: timezone }));
        // tzOffset in hours: positive = east of UTC (e.g. UTC+2 → 2)
        const tzOffsetHours = (tzDate.getTime() - utcDate.getTime()) / 3_600_000;
        return h + m / 60 - tzOffsetHours;
    }
    catch {
        return h + m / 60; // fallback: treat as UTC
    }
}
const ASPECT_ANGLES = {
    conjunction: 0, sextile: 60, square: 90, trine: 120, opposition: 180,
};
const ASPECT_ORBS = {
    conjunction: 8, sextile: 4, square: 6, trine: 6, opposition: 8,
};
function toSign(lon) {
    const idx = Math.floor(lon / 30) % 12;
    return { sign: SIGNS[idx], degree: Math.round((lon % 30) * 100) / 100 };
}
function getPlanetHouse(planetLon, houseCusps) {
    // houseCusps[1..12] are the cusp longitudes
    for (let h = 1; h <= 12; h++) {
        const next = h === 12 ? houseCusps[1] + 360 : houseCusps[h + 1];
        const start = houseCusps[h];
        const lon = start > next ? planetLon + 360 : planetLon;
        if (lon >= start && lon < next)
            return h;
    }
    return 1;
}
/**
 * HTTPS callable: calculate natal chart from birth data and store in Firestore.
 * Called once after the user completes onboarding.
 * Positions stored as array format: [{planet, sign, degree, retrograde, house?}]
 */
exports.calculateChart = (0, https_1.onCall)({ region: 'europe-west1', enforceAppCheck: false }, async (request) => {
    if (!request.auth) {
        throw new https_1.HttpsError('unauthenticated', 'Authentication required');
    }
    const { birthDate, birthTime, birthLat, birthLon, birthTimezone } = request.data;
    if (!birthDate || birthLat == null || birthLon == null) {
        throw new https_1.HttpsError('invalid-argument', 'birthDate, birthLat, birthLon are required');
    }
    // Strict input validation (values are written into the user's chart and later into AI prompts)
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(birthDate))
        || (birthTime != null && !/^\d{2}:\d{2}$/.test(String(birthTime)))
        || typeof birthLat !== 'number' || typeof birthLon !== 'number'
        || !Number.isFinite(birthLat) || !Number.isFinite(birthLon)
        || Math.abs(birthLat) > 90 || Math.abs(birthLon) > 180
        || (birthTimezone != null && !/^[A-Za-z_]+(\/[A-Za-z0-9_+\-]+){0,2}$/.test(String(birthTimezone)))) {
        throw new https_1.HttpsError('invalid-argument', 'Invalid birth data');
    }
    const year0 = Number(String(birthDate).slice(0, 4));
    if (year0 < 1900 || year0 > new Date().getUTCFullYear()) {
        throw new https_1.HttpsError('invalid-argument', 'Birth year out of range');
    }
    await (0, ai_guard_1.consumeQuota)(request, 'chart', false);
    const [year, month, day] = birthDate.split('-').map(Number);
    const utcHour = localToUtcHour(birthDate, birthTime ?? '12:00', birthTimezone);
    const jd = swe.swe_julday(year, month, day, utcHour, 1);
    // Calculate raw planet longitudes
    const rawLongitudes = {};
    const rawSpeeds = {};
    for (const { name, id } of PLANETS) {
        const result = swe.swe_calc_ut(jd, id, swe.SEFLG_SPEED);
        if (result.longitude != null) {
            rawLongitudes[name] = result.longitude;
            rawSpeeds[name] = result.longitudeSpeed ?? 0;
        }
    }
    // House cusps (Placidus)
    let ascendant = 'unknown';
    let ascendantDegree = 0;
    let midheaven = 'unknown';
    let midheavenDegree = 0;
    const houses = [];
    const rawHouseCusps = [];
    try {
        const housesResult = swe.swe_houses(jd, birthLat, birthLon, 'P');
        if (housesResult.house) {
            for (let i = 1; i <= 12; i++) {
                rawHouseCusps[i] = housesResult.house[i] ?? 0;
                const { sign, degree } = toSign(housesResult.house[i] ?? 0);
                houses.push({ house: i, sign, degree });
            }
            if (housesResult.house[1] != null) {
                const asc = toSign(housesResult.house[1]);
                ascendant = asc.sign;
                ascendantDegree = asc.degree;
            }
            if (housesResult.house[10] != null) {
                const mc = toSign(housesResult.house[10]);
                midheaven = mc.sign;
                midheavenDegree = mc.degree;
            }
        }
    }
    catch {
        ascendant = rawLongitudes['sun'] != null ? toSign(rawLongitudes['sun']).sign : 'unknown';
    }
    // Build positions array with house numbers
    const positions = PLANETS
        .filter(({ name }) => rawLongitudes[name] != null)
        .map(({ name }) => {
        const { sign, degree } = toSign(rawLongitudes[name]);
        const house = rawHouseCusps.length > 0
            ? getPlanetHouse(rawLongitudes[name], rawHouseCusps)
            : undefined;
        return {
            planet: name,
            sign,
            degree,
            retrograde: rawSpeeds[name] < 0,
            ...(house != null ? { house } : {}),
        };
    });
    // Calculate aspects between natal planets
    const aspects = [];
    for (let i = 0; i < positions.length; i++) {
        for (let j = i + 1; j < positions.length; j++) {
            const lon1 = rawLongitudes[positions[i].planet];
            const lon2 = rawLongitudes[positions[j].planet];
            let diff = Math.abs(lon1 - lon2);
            if (diff > 180)
                diff = 360 - diff;
            for (const [aspectName, angle] of Object.entries(ASPECT_ANGLES)) {
                const orb = Math.abs(diff - angle);
                if (orb <= ASPECT_ORBS[aspectName]) {
                    aspects.push({
                        planet1: positions[i].planet,
                        planet2: positions[j].planet,
                        type: aspectName,
                        orb: Math.round(orb * 100) / 100,
                        applying: false,
                    });
                }
            }
        }
    }
    const chart = {
        userId: request.auth.uid,
        positions,
        aspects,
        ascendant,
        ascendantDegree,
        midheaven,
        midheavenDegree,
        houses,
        generatedAt: admin.firestore.FieldValue.serverTimestamp(),
    };
    await db.doc(`users/${request.auth.uid}/chart/natal`).set(chart);
    await db.doc(`users/${request.auth.uid}`).update({
        sunSign: rawLongitudes['sun'] != null ? toSign(rawLongitudes['sun']).sign : null,
        moonSign: rawLongitudes['moon'] != null ? toSign(rawLongitudes['moon']).sign : null,
        risingSign: ascendant,
        chartReady: true,
        soulSeason: (0, soul_season_1.soulAnchor)(sweLonAt, jd, Date.now(), !!birthTime),
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });
    return {
        sunSign: rawLongitudes['sun'] != null ? toSign(rawLongitudes['sun']).sign : null,
        moonSign: rawLongitudes['moon'] != null ? toSign(rawLongitudes['moon']).sign : null,
        risingSign: ascendant,
    };
});
/**
 * Callable for existing users without a Soul Season (computed from stored birth data).
 * Same quota bucket as calculateChart.
 */
exports.refreshSoulSeason = (0, https_1.onCall)({ region: 'europe-west1' }, async (request) => {
    if (!request.auth)
        throw new https_1.HttpsError('unauthenticated', 'Authentication required');
    const snap = await db.doc(`users/${request.auth.uid}`).get();
    const birthDate = snap.get('birthDate');
    const birthTime = snap.get('birthTime');
    const tz = snap.get('birthTimezone');
    if (!birthDate || !/^\d{4}-\d{2}-\d{2}$/.test(birthDate))
        throw new https_1.HttpsError('failed-precondition', 'No birth date');
    if (birthTime != null && !/^\d{2}:\d{2}$/.test(birthTime))
        throw new https_1.HttpsError('failed-precondition', 'Invalid birth time');
    await (0, ai_guard_1.consumeQuota)(request, 'chart', false);
    const [y, m, d] = birthDate.split('-').map(Number);
    const jd = swe.swe_julday(y, m, d, localToUtcHour(birthDate, birthTime ?? '12:00', tz), 1);
    const anchor = (0, soul_season_1.soulAnchor)(sweLonAt, jd, Date.now(), !!birthTime);
    await db.doc(`users/${request.auth.uid}`).set({ soulSeason: anchor }, { merge: true });
    return anchor;
});
//# sourceMappingURL=calculate-chart.js.map