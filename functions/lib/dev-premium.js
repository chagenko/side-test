"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.devSetPremium = void 0;
const admin = require("firebase-admin");
const https_1 = require("firebase-functions/v2/https");
if (!admin.apps.length)
    admin.initializeApp();
/**
 * Dev tool: toggle premium for internal testers only.
 * Requires a VERIFIED @siderea.app email — anyone can register an unverified address.
 */
exports.devSetPremium = (0, https_1.onCall)({ region: 'europe-west1' }, async (request) => {
    const token = request.auth?.token;
    if (!token?.email || token.email_verified !== true || !token.email.endsWith('@siderea.app')) {
        throw new https_1.HttpsError('permission-denied', 'Internal testers only');
    }
    const isPremium = request.data?.isPremium === true;
    await admin.firestore().doc(`users/${request.auth.uid}`).set({ isPremium, premiumSource: 'dev', premiumUpdatedAt: admin.firestore.FieldValue.serverTimestamp() }, { merge: true });
    return { isPremium };
});
//# sourceMappingURL=dev-premium.js.map