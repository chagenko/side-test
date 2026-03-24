"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.morningNotifications = void 0;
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
//# sourceMappingURL=notifications.js.map