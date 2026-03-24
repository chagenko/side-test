"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.transitAlertNotifications = exports.morningNotifications = void 0;
const functions = require("firebase-functions/v2");
const admin = require("firebase-admin");
const scheduler_1 = require("firebase-functions/v2/scheduler");
if (!admin.apps.length)
    admin.initializeApp();
const db = admin.firestore();
const messaging = admin.messaging();
/**
 * Cron 07:00 UTC: Send morning reading notifications.
 * In a future version, this would respect each user's local timezone.
 */
exports.morningNotifications = (0, scheduler_1.onSchedule)({ schedule: '0 7 * * *', timeZone: 'UTC', region: 'europe-west1' }, async () => {
    const date = new Date().toISOString().split('T')[0];
    const usersSnap = await db.collection('users')
        .where('morningNotification', '==', true)
        .where('onboardingComplete', '==', true)
        .get();
    if (usersSnap.empty)
        return;
    const tokens = [];
    const headlines = new Map();
    // Collect push tokens and reading headlines
    await Promise.all(usersSnap.docs.map(async (userDoc) => {
        const userData = userDoc.data();
        if (!userData.pushToken)
            return;
        const userId = userDoc.id;
        tokens.push(userData.pushToken);
        if (userData.isPremium) {
            const readingSnap = await db.doc(`users/${userId}/readings/${date}`).get();
            if (readingSnap.exists) {
                headlines.set(userData.pushToken, readingSnap.data()?.headline ?? '');
            }
        }
        else {
            const sunSign = userData.sunSign ?? 'aries';
            const horoscopeSnap = await db.doc(`horoscopes/${date}_${sunSign}`).get();
            if (horoscopeSnap.exists) {
                headlines.set(userData.pushToken, horoscopeSnap.data()?.headline ?? '');
            }
        }
    }));
    // Send notifications in chunks of 500 (FCM limit)
    const CHUNK_SIZE = 500;
    for (let i = 0; i < tokens.length; i += CHUNK_SIZE) {
        const chunk = tokens.slice(i, i + CHUNK_SIZE);
        const messages = chunk.map(token => ({
            token,
            notification: {
                title: 'Your reading is ready ✦',
                body: headlines.get(token) ?? 'Today\'s celestial guidance awaits.',
            },
            apns: { payload: { aps: { sound: 'default' } } },
        }));
        await messaging.sendEach(messages);
    }
    functions.logger.info(`Sent morning notifications to ${tokens.length} users`);
});
/**
 * Cron 18:00 UTC: Send transit alert notifications to premium users.
 * Checks each user's upcoming transits for high-significance events in the next 3 days.
 * Sends one notification per user highlighting the most notable incoming transit.
 */
exports.transitAlertNotifications = (0, scheduler_1.onSchedule)({ schedule: '0 18 * * *', timeZone: 'UTC', region: 'europe-west1' }, async () => {
    const usersSnap = await db.collection('users')
        .where('transitAlerts', '==', true)
        .where('isPremium', '==', true)
        .where('onboardingComplete', '==', true)
        .get();
    if (usersSnap.empty)
        return;
    const messages = [];
    await Promise.all(usersSnap.docs.map(async (userDoc) => {
        const userData = userDoc.data();
        if (!userData.pushToken)
            return;
        const userId = userDoc.id;
        try {
            const upcomingSnap = await db.doc(`users/${userId}/transits/upcoming`).get();
            if (!upcomingSnap.exists)
                return;
            const allTransits = (upcomingSnap.data()?.transits ?? []);
            // Find the highest-significance transit in the next 3 days
            const imminent = allTransits.filter(t => t.significance === 'high' && t.daysFromNow <= 3);
            if (imminent.length === 0)
                return;
            // Pick the one with smallest daysFromNow (soonest)
            const top = imminent.reduce((a, b) => a.daysFromNow <= b.daysFromNow ? a : b);
            const capitalize = (s) => s.charAt(0).toUpperCase() + s.slice(1);
            const whenLabel = top.daysFromNow === 0 ? 'Today' : top.daysFromNow === 1 ? 'Tomorrow' : `In ${top.daysFromNow} days`;
            const title = `${whenLabel}: ${capitalize(top.transitPlanet)} ${top.aspect} your natal ${capitalize(top.natalPlanet)}`;
            const body = top.summary;
            messages.push({
                token: userData.pushToken,
                notification: { title, body },
                apns: { payload: { aps: { sound: 'default' } } },
            });
        }
        catch (err) {
            functions.logger.error(`Failed transit alert for ${userId}`, err);
        }
    }));
    if (messages.length === 0)
        return;
    // Send in chunks of 500
    const CHUNK_SIZE = 500;
    for (let i = 0; i < messages.length; i += CHUNK_SIZE) {
        await messaging.sendEach(messages.slice(i, i + CHUNK_SIZE));
    }
    functions.logger.info(`Sent transit alerts to ${messages.length} users`);
});
//# sourceMappingURL=notifications.js.map