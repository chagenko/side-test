import * as admin from 'firebase-admin';
import { onRequest } from 'firebase-functions/v2/https';
import { defineSecret } from 'firebase-functions/params';

if (!admin.apps.length) admin.initializeApp();

/** Set in RevenueCat → Integrations → Webhooks → Authorization header (same value). */
const webhookAuth = defineSecret('REVENUECAT_WEBHOOK_AUTH');

const GRANTS = ['INITIAL_PURCHASE', 'RENEWAL', 'UNCANCELLATION', 'PRODUCT_CHANGE', 'NON_RENEWING_PURCHASE', 'SUBSCRIPTION_EXTENDED'];
const REVOKES = ['EXPIRATION'];

interface RcEvent {
  type: string;
  app_user_id?: string;
  original_app_user_id?: string;
  expiration_at_ms?: number | null;
  product_id?: string;
  environment?: string;
}

/**
 * The ONLY writer of users/{uid}.isPremium. Firestore rules block clients from setting it.
 * CANCELLATION is not a revoke: the user keeps access until EXPIRATION arrives.
 */
export const revenuecatWebhook = onRequest(
  { region: 'europe-west1', secrets: [webhookAuth] },
  async (req, res) => {
    if (req.method !== 'POST') { res.status(405).send('Method not allowed'); return; }
    if (req.get('authorization') !== webhookAuth.value()) { res.status(401).send('Unauthorized'); return; }

    const event = (req.body?.event ?? {}) as RcEvent;
    const uid = event.app_user_id ?? event.original_app_user_id;
    if (!event.type || !uid || uid.startsWith('$RCAnonymousID')) { res.status(200).send('ignored'); return; }

    const ref = admin.firestore().doc(`users/${uid}`);
    const base = {
      premiumSource: 'revenuecat',
      premiumLastEvent: event.type,
      premiumProductId: event.product_id ?? null,
      premiumEnvironment: event.environment ?? null,
      premiumUpdatedAt: admin.firestore.FieldValue.serverTimestamp(),
    };

    if (GRANTS.includes(event.type)) {
      await ref.set({ ...base, isPremium: true, premiumExpiresAt: event.expiration_at_ms ?? null }, { merge: true });
    } else if (REVOKES.includes(event.type)) {
      await ref.set({ ...base, isPremium: false }, { merge: true });
    } else {
      await ref.set(base, { merge: true });
    }
    res.status(200).send('ok');
  },
);
