import { ScrollView, View, Text, ActivityIndicator, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useEffect, useState, useCallback } from 'react';
import { httpsCallable } from 'firebase/functions';
import { useUserStore } from '../../lib/store/user-store';
import { getNatalChart } from '../../lib/firebase/firestore';
import { functions } from '../../lib/firebase/config';
import { ChartWheel } from '../../components/ChartWheel';
import { PlanetCard } from '../../components/PlanetCard';
import { PaywallModal } from '../../components/PaywallModal';
import { colors } from '../../constants/colors';
import type { NatalChart } from '../../types';

export default function ChartScreen() {
  const { user, isLoaded } = useUserStore();
  const [chart, setChart] = useState<NatalChart | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRecalculating, setIsRecalculating] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const [showPaywall, setShowPaywall] = useState(false);

  const loadChart = useCallback(async () => {
    if (!user?.uid) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setTimedOut(false);

    // 10-second timeout
    const timeout = setTimeout(() => {
      setTimedOut(true);
      setIsLoading(false);
    }, 10_000);

    try {
      const data = await getNatalChart(user.uid);
      clearTimeout(timeout);
      setChart(data);
    } catch {
      clearTimeout(timeout);
      setChart(null);
    } finally {
      clearTimeout(timeout);
      setIsLoading(false);
    }
  }, [user?.uid]);

  // Wait for auth to be fully loaded before fetching
  useEffect(() => {
    if (!isLoaded) return;
    loadChart();
  }, [isLoaded, loadChart]);

  async function handleRecalculate() {
    if (!user?.uid || isRecalculating) return;
    if (!user.birthDate || !user.birthLat || !user.birthLon) return;

    setIsRecalculating(true);
    try {
      const calcChart = httpsCallable<
        { birthDate: string; birthTime?: string; birthLat: number; birthLon: number; birthTimezone?: string },
        { sunSign: string; moonSign: string; risingSign: string }
      >(functions, 'calculateChart');

      await calcChart({
        birthDate:     user.birthDate,
        birthTime:     user.birthTime,
        birthLat:      user.birthLat,
        birthLon:      user.birthLon,
        birthTimezone: user.birthTimezone,
      });

      // Re-fetch chart from Firestore after CF writes it
      await loadChart();
    } catch {
      // Chart CF failed — loadChart will show empty state
      setIsRecalculating(false);
    } finally {
      setIsRecalculating(false);
    }
  }

  // Still waiting for auth to resolve
  if (!isLoaded) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.linen, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={colors.twilight} size="large" />
      </SafeAreaView>
    );
  }

  if (isLoading) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.linen, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={colors.twilight} size="large" />
      </SafeAreaView>
    );
  }

  if (!chart) {
    const canRecalculate = !!(user?.birthDate && user?.birthLat && user?.birthLon);
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.linen }}>
        <View style={{ flex: 1, paddingHorizontal: 32, paddingTop: 24 }}>
          <Text style={{ fontFamily: 'CormorantGaramond-Regular', fontSize: 28, color: colors.night, marginBottom: 24 }}>
            Your Chart
          </Text>
          <View style={{ backgroundColor: colors.cloud, borderRadius: 16, padding: 28, alignItems: 'center', gap: 16 }}>
            {/* Concentric rings placeholder */}
            <View style={{ width: 100, height: 100, borderRadius: 50, borderWidth: 1.5, borderColor: colors.mist, alignItems: 'center', justifyContent: 'center' }}>
              <View style={{ width: 70, height: 70, borderRadius: 35, borderWidth: 1, borderColor: colors.mist, alignItems: 'center', justifyContent: 'center' }}>
                <View style={{ width: 40, height: 40, borderRadius: 20, borderWidth: 0.75, borderColor: colors.mist }} />
              </View>
            </View>
            <Text style={{ fontFamily: 'CormorantGaramond-Medium', fontSize: 22, color: colors.night, textAlign: 'center' }}>
              {timedOut ? 'Chart calculation failed.' : 'Your chart is being calculated'}
            </Text>
            <Text style={{ fontFamily: 'Inter-Regular', fontSize: 14, color: colors.dusk, textAlign: 'center', lineHeight: 22 }}>
              {timedOut
                ? 'The calculation took too long. Tap below to try again.'
                : 'This may take a moment after completing onboarding. Make sure your birth date, time, and location are entered.'}
            </Text>
            {canRecalculate ? (
              <Pressable
                onPress={handleRecalculate}
                disabled={isRecalculating}
                style={({ pressed }) => ({
                  backgroundColor: isRecalculating ? colors.mist : colors.night,
                  borderRadius: 100,
                  paddingVertical: 14,
                  paddingHorizontal: 32,
                  opacity: pressed ? 0.85 : 1,
                  marginTop: 4,
                })}
              >
                {isRecalculating ? (
                  <ActivityIndicator color={colors.linen} size="small" />
                ) : (
                  <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 15, color: colors.linen }}>
                    {timedOut ? 'Retry Calculation' : 'Try Again'}
                  </Text>
                )}
              </Pressable>
            ) : (
              <Pressable
                onPress={loadChart}
                style={({ pressed }) => ({
                  backgroundColor: colors.night,
                  borderRadius: 100,
                  paddingVertical: 14,
                  paddingHorizontal: 32,
                  opacity: pressed ? 0.85 : 1,
                  marginTop: 4,
                })}
              >
                <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 15, color: colors.linen }}>
                  Try Again
                </Text>
              </Pressable>
            )}
          </View>
        </View>
      </SafeAreaView>
    );
  }

  const allPositions = chart.positions ?? [];
  const visiblePlanets = user?.isPremium
    ? allPositions
    : allPositions.filter(p => ['sun', 'moon'].includes(p.planet));

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.linen }}>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 16 }} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={{ marginTop: 8 }}>
          <Text style={{ fontFamily: 'CormorantGaramond-Regular', fontSize: 28, color: colors.night }}>
            Your Chart
          </Text>
          <Text style={{ fontFamily: 'Inter-Medium', fontSize: 12, color: colors.fog, letterSpacing: 1, textTransform: 'uppercase', marginTop: 4 }}>
            {chart.ascendant.charAt(0).toUpperCase() + chart.ascendant.slice(1)} Rising
          </Text>
        </View>

        {/* Chart Wheel */}
        <ChartWheel chart={chart} isPremium={user?.isPremium ?? false} />

        {/* Sun / Moon / Rising Summary */}
        <View style={{ backgroundColor: colors.cloud, borderRadius: 12, padding: 16, gap: 8 }}>
          {['sun', 'moon'].map(planet => {
            const pos = allPositions.find(p => p.planet === planet);
            return pos ? (
              <View key={planet} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 11, color: colors.fog, letterSpacing: 2, textTransform: 'uppercase' }}>
                  {planet}
                </Text>
                <Text style={{ fontFamily: 'CormorantGaramond-Medium', fontSize: 16, color: colors.night }}>
                  {pos.sign.charAt(0).toUpperCase() + pos.sign.slice(1)}
                </Text>
              </View>
            ) : null;
          })}
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 11, color: colors.fog, letterSpacing: 2, textTransform: 'uppercase' }}>
              Rising
            </Text>
            <Text style={{ fontFamily: 'CormorantGaramond-Medium', fontSize: 16, color: colors.night }}>
              {chart.ascendant.charAt(0).toUpperCase() + chart.ascendant.slice(1)}
            </Text>
          </View>
        </View>

        {/* Planet Cards */}
        <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 11, color: colors.fog, letterSpacing: 2, textTransform: 'uppercase' }}>
          Planets
        </Text>
        {visiblePlanets.map((pos) => (
          <PlanetCard key={pos.planet} position={pos} isPremium={user?.isPremium ?? false} />
        ))}

        {/* Paywall teaser for free users */}
        {!user?.isPremium && (
          <Pressable
            onPress={() => setShowPaywall(true)}
            style={{ backgroundColor: colors.cloud, borderRadius: 12, padding: 20, alignItems: 'center' }}
          >
            <Text style={{ fontFamily: 'CormorantGaramond-Medium', fontSize: 20, color: colors.night, textAlign: 'center', marginBottom: 8 }}>
              Unlock Your Full Chart
            </Text>
            <Text style={{ fontFamily: 'Inter-Regular', fontSize: 14, color: colors.dusk, textAlign: 'center', lineHeight: 22 }}>
              See all 10 planets, houses, and aspects — personalized to your exact birth data.
            </Text>
          </Pressable>
        )}
      </ScrollView>

      <PaywallModal visible={showPaywall} onClose={() => setShowPaywall(false)} />
    </SafeAreaView>
  );
}
