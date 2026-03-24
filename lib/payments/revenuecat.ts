import Purchases, { CustomerInfo, PurchasesPackage } from 'react-native-purchases';
import { Platform } from 'react-native';
import { config } from '../../constants/config';

export async function initRevenueCat(userId: string): Promise<void> {
  const apiKey = Platform.OS === 'ios'
    ? process.env.EXPO_PUBLIC_REVENUECAT_APPLE_KEY!
    : process.env.EXPO_PUBLIC_REVENUECAT_GOOGLE_KEY!;

  Purchases.configure({ apiKey, appUserID: userId });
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
