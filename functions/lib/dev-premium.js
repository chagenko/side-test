"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.devSetPremium = void 0;
exports.mayTogglePremium = mayTogglePremium;
const admin = require("firebase-admin");
const https_1 = require("firebase-functions/v2/https");
const params_1 = require("firebase-functions/params");
if (!admin.apps.length)
    admin.initializeApp();
/**
 * true ONLY in the sandbox project (functions/.env.siderea-staging). Production has no such
 * file, so the default false applies and sandbox test accounts get nothing there.
 */
const allowTestPremium = (0, params_1.defineBoolean)('ALLOW_TEST_PREMIUM', { default: false });
function mayTogglePremium(token, sandbox) {
    if (!token?.email)
        return false;
    if (token.email_verified === true && token.email.endsWith('@siderea.app'))
        return true; // internal testers, any env
    return sandbox && token.email.endsWith('@test.siderea.app'); // sandbox personas / AI testers
}
/** Dev / sandbox tool: toggle premium without a store purchase. */
exports.devSetPremium = (0, https_1.onCall)({ region: 'europe-west1' }, async (request) => {
    if (!mayTogglePremium(request.auth?.token, allowTestPremium.value())) {
        throw new https_1.HttpsError('permission-denied', 'Internal testers only');
    }
    const isPremium = request.data?.isPremium === true;
    await admin.firestore().doc(`users/${request.auth.uid}`).set({ isPremium, premiumSource: 'dev', premiumUpdatedAt: admin.firestore.FieldValue.serverTimestamp() }, { merge: true });
    return { isPremium };
});
//# sourceMappingURL=dev-premium.js.map