"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteUser = void 0;
const functions = require("firebase-functions/v2");
const admin = require("firebase-admin");
const firestore_1 = require("firebase-functions/v2/firestore");
if (!admin.apps.length)
    admin.initializeApp();
const db = admin.firestore();
const auth = admin.auth();
/**
 * GDPR: Triggered when a user writes to users/{userId}/_meta/deleteRequest.
 * Cascades deletion of all user data across Firestore sub-collections.
 */
exports.deleteUser = (0, firestore_1.onDocumentCreated)({
    document: 'users/{userId}/_meta/deleteRequest',
    region: 'europe-west1',
}, async (event) => {
    const userId = event.params.userId;
    functions.logger.info(`Deleting all data for user ${userId}`);
    const userRef = db.collection('users').doc(userId);
    // Delete sub-collections
    const subCollections = ['chart', 'readings', 'journal', 'transits', 'checkins', 'transitExplanations', '_meta'];
    await Promise.allSettled(subCollections.map(async (sub) => {
        const snap = await userRef.collection(sub).get();
        const batch = db.batch();
        snap.docs.forEach(doc => batch.delete(doc.ref));
        if (!snap.empty)
            await batch.commit();
    }));
    // Delete user document
    await userRef.delete();
    // Delete Firebase Auth account
    try {
        await auth.deleteUser(userId);
    }
    catch (err) {
        functions.logger.warn(`Could not delete Auth account for ${userId}`, err);
    }
    functions.logger.info(`Successfully deleted all data for user ${userId}`);
});
//# sourceMappingURL=delete-user.js.map