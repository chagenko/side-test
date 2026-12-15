import * as admin from 'firebase-admin';
import { onCall, HttpsError } from 'firebase-functions/v2/https';

if (!admin.apps.length) admin.initializeApp();

/**
 * Dev tool: toggle premium for internal testers only.
 * Requires a VERIFIED @siderea.app email — anyone can register an unverified address.
 */
export const devSetPremium = onCall({ region: 'europe-west1' }, async (request) => {
  const token = request.auth?.token;
  if (!token?.email || token.email_verified !== true || !token.email.endsWith('@siderea.app')) {
    throw new HttpsError('permission-denied', 'Internal testers only');
  }
  const isPremium = (request.data as { isPremium?: unknown })?.isPremium === true;
  await admin.firestore().doc(`users/${request.auth!.uid}`).set(
    { isPremium, premiumSource: 'dev', premiumUpdatedAt: admin.firestore.FieldValue.serverTimestamp() },
    { merge: true },
  );
  return { isPremium };
});
