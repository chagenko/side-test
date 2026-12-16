import { track } from '../lib/analytics';
import { View, Text, Pressable, Modal, ScrollView, Linking } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useState, useEffect } from 'react';
import { colors, gradients } from '../constants/colors';
import { config } from '../constants/config';
import { CheckIcon } from './icons/CheckIcon';
import { getOfferings, purchasePackage, restorePurchases } from '../lib/payments/revenuecat';
import { useUserStore } from '../lib/store/user-store';
import { isSandbox } from '../lib/env';
import { httpsCallable } from 'firebase/functions';
import { functions } from '../lib/firebase/config';
import type { PurchasesPackage } from 'react-native-purchases';

interface Props {
  visible: boolean;
  onClose: () => void;
}

type PricingTier = 'annual' | 'monthly' | 'weekly' | 'lifetime';

const FEATURES = [
  'Personalized readings from your natal chart',
  'Full chart — all 10 planets, houses & aspects',
  'Unlimited journaling with daily prompts',
  'Weekly deep-dive readings',
  'Transit alerts for major planetary events',
  'Tap any transit for a detailed explanation',
];

export function PaywallModal({ visible, onClose }: Props) {
  const { updateUser } = useUserStore();
  const [offerings, setOfferings] = useState<PurchasesPackage[]>([]);
  const [selectedTier, setSelectedTier] = useState<PricingTier>('annual');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!visible) return;
    track('paywall_viewed');
    getOfferings()
      .then(pkgs => setOfferings(pkgs))
      .catch(() => setOfferings([]));
  }, [visible]);

  function packageFor(tier: PricingTier): PurchasesPackage | null {
    const id = (p: PurchasesPackage) => p.product.identifier.toLowerCase();
    const match: Record<PricingTier, (p: PurchasesPackage) => boolean> = {
      annual:   p => p.packageType === 'ANNUAL' || id(p).includes('annual') || id(p).includes('yearly'),
      monthly:  p => p.packageType === 'MONTHLY' || id(p).includes('monthly'),
      weekly:   p => p.packageType === 'WEEKLY' || id(p).includes('weekly'),
      lifetime: p => p.packageType === 'LIFETIME' || id(p).includes('lifetime'),
    };
    return offerings.find(match[tier]) ?? null;
  }
  function getSelectedPackage(): PurchasesPackage | null {
    return packageFor(selectedTier);
  }

  async function handlePurchase() {
    const pkg = getSelectedPackage();
    if (!pkg) return;
    setIsLoading(true);
    try {
      const success = await purchasePackage(pkg);
      if (success) {
        track('purchase_completed', { tier: selectedTier });
        updateUser({ isPremium: true });
        onClose();
      }
    } finally {
      setIsLoading(false);
    }
  }

  /** Sandbox only: the server grants premium for @test.siderea.app accounts in the staging project. */
  async function handleSimulatePurchase() {
    setIsLoading(true);
    try {
      await httpsCallable(functions, 'devSetPremium')({ isPremium: true });
      track('purchase_completed', { tier: selectedTier, simulated: true });
      updateUser({ isPremium: true });
      onClose();
    } catch { /* not a test account */ } finally {
      setIsLoading(false);
    }
  }

  async function handleRestore() {
    setIsLoading(true);
    try {
      const success = await restorePurchases();
      if (success) {
        updateUser({ isPremium: true });
        onClose();
      }
    } finally {
      setIsLoading(false);
    }
  }

  const sub = config.subscription;
  const cur = sub.currencySymbol;
  const saving = Math.round((1 - sub.annualPrice / (sub.monthlyPrice * 12)) * 100);
  const storePrice = (tier: PricingTier, fallback: string) => packageFor(tier)?.product.priceString ?? fallback;
  const TIERS: { tier: PricingTier; label: string; price: string; subLabel: string; recommended: boolean }[] = [
    { tier: 'annual',  label: 'Yearly',  price: `${storePrice('annual', `${cur}${sub.annualPrice}`)}/year`,  subLabel: `${cur}${(sub.annualPrice / 12).toFixed(2)}/month · save ${saving}%`, recommended: true },
    { tier: 'monthly', label: 'Monthly', price: `${storePrice('monthly', `${cur}${sub.monthlyPrice}`)}/month`, subLabel: 'Billed monthly', recommended: false },
    { tier: 'weekly',  label: 'Weekly',  price: `${storePrice('weekly', `${cur}${sub.weeklyPrice}`)}/week`,   subLabel: 'Billed weekly', recommended: false },
    ...(sub.showLifetime ? [{ tier: 'lifetime' as const, label: 'Lifetime', price: storePrice('lifetime', `${cur}${sub.lifetimePrice}`), subLabel: 'One payment, no renewal', recommended: false }] : []),
  ];

  const canPurchase = !!packageFor(selectedTier);

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <ScrollView style={{ flex: 1, backgroundColor: colors.linen }}>
        {/* Header gradient */}
        <LinearGradient colors={gradients.aurora} style={{ padding: 32, alignItems: 'center', gap: 8 }}>
          <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 10, color: 'rgba(255,255,255,0.7)', letterSpacing: 2, textTransform: 'uppercase' }}>
            Siderea Premium
          </Text>
          <Text style={{ fontFamily: 'CormorantGaramond-Regular', fontSize: 36, color: 'white', textAlign: 'center', lineHeight: 43 }}>
            Astrology that{'\n'}knows you.
          </Text>
          <Text style={{ fontFamily: 'Inter-Regular', fontSize: 15, color: 'rgba(255,255,255,0.85)', textAlign: 'center' }}>
            Yearly, monthly or weekly. Cancel anytime.
          </Text>
        </LinearGradient>

        {/* Features */}
        <View style={{ padding: 24, gap: 12 }}>
          {FEATURES.map((feature) => (
            <View key={feature} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
              <View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: colors.sage + '30', alignItems: 'center', justifyContent: 'center', marginTop: 2 }}>
                <CheckIcon size={12} color={colors.sage} />
              </View>
              <Text style={{ flex: 1, fontFamily: 'Inter-Regular', fontSize: 15, color: colors.dusk, lineHeight: 24 }}>
                {feature}
              </Text>
            </View>
          ))}
        </View>

        {/* Pricing */}
        <View style={{ paddingHorizontal: 24, gap: 10 }}>
          {TIERS.map(({ tier, label, price, subLabel, recommended }) => {
            const isSelected = selectedTier === tier;
            return (
              <Pressable
                key={tier}
                onPress={() => setSelectedTier(tier)}
                style={({ pressed }) => ({
                  borderRadius: 12,
                  borderWidth: 1.5,
                  borderColor: isSelected ? colors.night : colors.mist,
                  backgroundColor: isSelected ? colors.night : 'transparent',
                  padding: 16,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  opacity: pressed ? 0.85 : 1,
                })}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  {/* Selection indicator */}
                  <View style={{
                    width: 18,
                    height: 18,
                    borderRadius: 9,
                    borderWidth: 2,
                    borderColor: isSelected ? colors.linen : colors.mist,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                    {isSelected && (
                      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.linen }} />
                    )}
                  </View>
                  <View>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 15, color: isSelected ? colors.linen : colors.night }}>
                        {label}
                      </Text>
                      {recommended && (
                        <View style={{ backgroundColor: colors.sage, borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 }}>
                          <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 9, color: 'white', letterSpacing: 0.5 }}>
                            BEST VALUE
                          </Text>
                        </View>
                      )}
                    </View>
                    <Text style={{ fontFamily: 'Inter-Regular', fontSize: 12, color: isSelected ? colors.mist : colors.fog }}>
                      {subLabel}
                    </Text>
                  </View>
                </View>
                <Text style={{ fontFamily: 'CormorantGaramond-Medium', fontSize: 20, color: isSelected ? colors.linen : colors.night }}>
                  {price}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* CTA */}
        <View style={{ padding: 24, gap: 12 }}>
          <Pressable
            onPress={handlePurchase}
            disabled={isLoading || !canPurchase}
            style={({ pressed }) => ({
              backgroundColor: canPurchase ? colors.sage : colors.mist,
              borderRadius: 100,
              paddingVertical: 16,
              alignItems: 'center',
              opacity: pressed ? 0.85 : 1,
            })}
          >
            <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 16, color: canPurchase ? 'white' : colors.fog }}>
              {isLoading ? 'Processing…' : 'Continue'}
            </Text>
          </Pressable>

          {isSandbox && (
            <Pressable onPress={handleSimulatePurchase} accessibilityRole="button" style={{ paddingVertical: 12, alignItems: 'center', borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.twilight, borderRadius: 100, marginBottom: 8 }}>
              <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 14, color: colors.twilight }}>Simulate purchase (sandbox)</Text>
            </Pressable>
          )}
          <Pressable
            onPress={handleRestore}
            disabled={isLoading}
            style={{ alignItems: 'center', paddingVertical: 8 }}
          >
            <Text style={{ fontFamily: 'Inter-Regular', fontSize: 14, color: colors.fog }}>
              Restore Purchases
            </Text>
          </Pressable>

          <Pressable onPress={onClose} style={{ alignItems: 'center', paddingVertical: 8 }}>
            <Text style={{ fontFamily: 'Inter-Regular', fontSize: 14, color: colors.fog }}>
              Not now
            </Text>
          </Pressable>

          <Text style={{ fontFamily: 'Inter-Regular', fontSize: 11, color: colors.fog, textAlign: 'center', lineHeight: 18 }}>
            {selectedTier === 'lifetime'
              ? 'One-time purchase. No subscription, no renewal.'
              : `${TIERS.find(t => t.tier === selectedTier)?.price ?? ''}, renews automatically unless cancelled at least 24 hours before the end of the period. Cancel anytime in your App Store / Google Play account.`}
          </Text>
          <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 18 }}>
            <Pressable onPress={() => Linking.openURL(config.app.termsUrl)} accessibilityRole="link">
              <Text style={{ fontFamily: 'Inter-Regular', fontSize: 12, color: colors.fog, textDecorationLine: 'underline' }}>Terms of Use</Text>
            </Pressable>
            <Pressable onPress={() => Linking.openURL(config.app.privacyUrl)} accessibilityRole="link">
              <Text style={{ fontFamily: 'Inter-Regular', fontSize: 12, color: colors.fog, textDecorationLine: 'underline' }}>Privacy Policy</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </Modal>
  );
}
