import Purchases, { CustomerInfo, PurchasesPackage } from 'react-native-purchases';
import { Platform } from 'react-native';
import { config } from '../../constants/config';

let configuredFor: string | null = null;

/**
 * Must run once per signed-in user before any purchase call. The Firebase uid is the
 * RevenueCat app_user_id, which is how the webhook knows whose isPremium to set.
 * Native only — web needs RevenueCat Web Billing / Stripe (not built yet).
 */
export async function initRevenueCat(userId: string): Promise<void> {
  if (Platform.OS === 'web' || configuredFor === userId) return;
  const apiKey = Platform.OS === 'ios'
    ? process.env.EXPO_PUBLIC_REVENUECAT_APPLE_KEY
    : process.env.EXPO_PUBLIC_REVENUECAT_GOOGLE_KEY;
  if (!apiKey) return;

  if (configuredFor === null) {
    Purchases.configure({ apiKey, appUserID: userId });
  } else {
    await Purchases.logIn(userId);
  }
  configuredFor = userId;
}

export async function resetRevenueCat(): Promise<void> {
  if (Platform.OS === 'web' || configuredFor === null) return;
  await Purchases.logOut().catch(() => null);
  configuredFor = null;
}

export async function getCustomerInfo(): Promise<CustomerInfo> {
  return Purchases.getCustomerInfo();
}

export async function isPremium(): Promise<boolean> {
  const info = await getCustomerInfo();
  return info.entitlements.active[config.subscription.entitlementId] !== undefined;
}

export async function getOfferings(): Promise<PurchasesPackage[]> {
  const offerings = await Purchases.getOfferings();
  return offerings.current?.availablePackages ?? [];
}

export async function purchasePackage(pkg: PurchasesPackage): Promise<boolean> {
  const { customerInfo } = await Purchases.purchasePackage(pkg);
  return customerInfo.entitlements.active[config.subscription.entitlementId] !== undefined;
}

export async function restorePurchases(): Promise<boolean> {
  const info = await Purchases.restorePurchases();
  return info.entitlements.active[config.subscription.entitlementId] !== undefined;
}

export async function setReferralCode(code: string): Promise<void> {
  await Purchases.setAttributes({ creator_ref: code });
}
