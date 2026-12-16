import { View, Text, Pressable } from 'react-native';
import { useEffect } from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import { gradients } from '../constants/colors';
import { useUserStore } from '../lib/store/user-store';
import { passMsLeft, passHoursLabel } from '../lib/premium-pass';
import { track } from '../lib/analytics';

/** Visible only during the free Premium day (earned with a 3-day rhythm). */
export function PremiumDayBanner({ onKeep }: { onKeep: () => void }) {
  const user = useUserStore(s => s.user);
  const left = passMsLeft(user);
  useEffect(() => { if (left > 0) track('premium_pass_seen', { hours_left: Math.ceil(left / 3_600_000) }); }, [left > 0]); // eslint-disable-line react-hooks/exhaustive-deps
  if (left <= 0) return null;
  return (
    <LinearGradient colors={gradients.premium} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: 16, padding: 18, gap: 6 }}>
      <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 11, color: 'rgba(255,255,255,0.85)', letterSpacing: 2.5, textTransform: 'uppercase' }}>✦ Your Premium day</Text>
      <Text style={{ fontFamily: 'CormorantGaramond-Medium', fontSize: 23, lineHeight: 29, color: 'white' }}>
        Three days in a row. Everything is open for you for {passHoursLabel(left)}.
      </Text>
      <Text style={{ fontFamily: 'Inter-Regular', fontSize: 14, lineHeight: 21, color: 'rgba(255,255,255,0.9)' }}>
        Your personal reading, every transit and your patterns. Have a look around.
      </Text>
      <Pressable onPress={() => { track('paywall_viewed', { from: 'premium_day' }); onKeep(); }} accessibilityRole="button"
        style={({ pressed }) => ({ alignSelf: 'flex-start', marginTop: 8, backgroundColor: 'white', borderRadius: 100, paddingVertical: 10, paddingHorizontal: 18, opacity: pressed ? 0.85 : 1 })}>
        <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 14, color: '#2D2A26' }}>Keep Premium →</Text>
      </Pressable>
    </LinearGradient>
  );
}
