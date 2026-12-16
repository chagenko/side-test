import { track } from '../lib/analytics';
import { View, Text, Pressable, Modal, ScrollView } from 'react-native';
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

type PricingTier = 'annual' | 'monthly';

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

  function getSelectedPackage(): PurchasesPackage | null {
    if (offerings.length === 0) return null;
    // Match by product identifier convention: annual vs monthly
    const isAnnual = (pkg: PurchasesPackage) =>
      pkg.packageType === 'ANNUAL' ||
      pkg.product.identifier.toLowerCase().includes('annual') ||
      pkg.product.identifier.toLowerCase().includes('yearly');
    return selectedTier === 'annual'
      ? offerings.find(isAnnual) ?? offerings[0]
      : offerings.find(p => !isAnnual(p)) ?? offerings[0];
  }

  async function handlePurchase() {
    const pkg = getSelectedPackage();
    if (!pkg) return;
    setIsLoading(true);
    try {
      const success = await purchasePackage(pkg);
      if (success) {
        track('trial_started', { tier: selectedTier });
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
      track('trial_started', { tier: selectedTier, simulated: true });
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

  const TIERS: { tier: PricingTier; label: string; price: string; subLabel: string; recommended: boolean }[] = [
    {
      tier: 'annual',
      label: 'Annual',
      price: `${config.subscription.currencySymbol}${config.subscription.annualPrice}/year`,
      subLabel: `Save ${config.subscription.annualSavingPercent}%`,
      recommended: true,
    },
    {
      tier: 'monthly',
      label: 'Monthly',
      price: `${config.subscription.currencySymbol}${config.subscription.monthlyPrice}/month`,
      subLabel: 'Billed monthly',
      recommended: false,
    },
  ];

  const canPurchase = offerings.length > 0;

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
            {config.subscription.trialDays} days free, then {config.subscription.currencySymbol}{config.subscription.monthlyPrice}/month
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
                    <Text style={{ fontFamily: 'Inter-Regular', fontSize: 12, color: isSelected ? 'rgba(255,255,255,0.65)' : colors.fog }}>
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
              {isLoading ? 'Processing…' : `Start ${config.subscription.trialDays}-Day Free Trial`}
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
            Cancel anytime. Subscriptions auto-renew unless cancelled 24h before the end of the current period.
            Managed by your App Store / Google Play account.
          </Text>
        </View>
      </ScrollView>
    </Modal>
  );
}
