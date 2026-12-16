import { ScrollView, Text, Pressable, View } from 'react-native';
import { useEffect, useState } from 'react';
import { Redirect } from 'expo-router';
import { colors } from '../../constants/colors';
import { useUserStore } from '../../lib/store/user-store';
import { useToast } from '../../lib/toast';
import { addDays } from '../../lib/streak';
import { localDay } from '../../lib/date';
import { PremiumChallengeCard } from '../../components/PremiumChallengeCard';
import { AppToast } from '../../components/AppToast';

/** DEV ONLY: challenge card states + progress toast. /dev/challenge?day=1 */
export default function ChallengePreview() {
  const [day, setDay] = useState(1);
  useEffect(() => {
    const today = localDay();
    useUserStore.getState().setUser({ uid: 'dev', isGuest: day === 3, streak: { current: day, longest: day, lastDay: day ? today : addDays(today, -5), freezeWeek: null, freezesUsed: 0 } });
  }, [day]);
  if (!__DEV__) return <Redirect href="/" />;
  return (
    <View style={{ flex: 1, backgroundColor: colors.linen }}>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 14, paddingTop: 60 }}>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {[0, 1, 2, 3].map(d => (
            <Pressable key={d} onPress={() => setDay(d)} style={{ padding: 10, borderRadius: 8, backgroundColor: d === day ? colors.night : colors.cloud }}>
              <Text style={{ color: d === day ? colors.linen : colors.night }}>day {d}</Text>
            </Pressable>
          ))}
        </View>
        <PremiumChallengeCard onOffer={() => null} />
        <Pressable onPress={() => useToast.getState().show({ title: '1 of 3 days done', body: 'Come back in the next 2 days for 24 hours of Premium.', tone: 'premium' })} style={{ padding: 12 }}>
          <Text style={{ color: colors.twilight }}>Show toast</Text>
        </Pressable>
      </ScrollView>
      <AppToast />
    </View>
  );
}
