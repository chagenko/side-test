import * as admin from 'firebase-admin';
import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { defineBoolean } from 'firebase-functions/params';

if (!admin.apps.length) admin.initializeApp();

/**
 * true ONLY in the sandbox project (functions/.env.siderea-staging). Production has no such
 * file, so the default false applies and sandbox test accounts get nothing there.
 */
const allowTestPremium = defineBoolean('ALLOW_TEST_PREMIUM', { default: false });

/** Production project id: the sandbox persona path is never open here, whatever the env file says. */
export const PRODUCTION_PROJECT = 'side-test-2d4c4';

export function mayTogglePremium(token: { email?: string; email_verified?: boolean } | undefined, sandbox: boolean, projectId = process.env.GCLOUD_PROJECT ?? ''): boolean {
  if (!token?.email) return false;
  if (projectId === PRODUCTION_PROJECT) sandbox = false;
  if (token.email_verified === true && token.email.endsWith('@siderea.app')) return true;   // internal testers, any env
  return sandbox && token.email.endsWith('@test.siderea.app');                            // sandbox personas / AI testers
}

/** Dev / sandbox tool: toggle premium without a store purchase. */
export const devSetPremium = onCall({ region: 'europe-west1' }, async (request) => {
  if (!mayTogglePremium(request.auth?.token, allowTestPremium.value())) {
    throw new HttpsError('permission-denied', 'Internal testers only');
  }
  const isPremium = (request.data as { isPremium?: unknown })?.isPremium === true;
  await admin.firestore().doc(`users/${request.auth!.uid}`).set(
    { isPremium, premiumSource: 'dev', premiumUpdatedAt: admin.firestore.FieldValue.serverTimestamp() },
    { merge: true },
  );
  return { isPremium };
});
