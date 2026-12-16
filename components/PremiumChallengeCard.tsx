import { View, Text, Pressable } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { colors } from '../constants/colors';
import { config } from '../constants/config';
import { useUserStore } from '../lib/store/user-store';
import { challengeView, CHALLENGE_DAYS } from '../lib/premium-challenge';
import { localDay } from '../lib/date';
import { track } from '../lib/analytics';

/** Today: visible 3-day challenge towards 24 h Premium, with the "secure it now" alternative. */
export function PremiumChallengeCard({ onOffer }: { onOffer: () => void }) {
  const router = useRouter();
  const user = useUserStore(s => s.user);
  const v = challengeView(user, localDay());
  if (v.status === 'hidden' || v.status === 'unlocked') return null;
  const offer = config.subscription.challengeOffer.discountLabel;

  return (
    <View style={{ backgroundColor: colors.cloud, borderRadius: 16, padding: 18, gap: 10 }} accessibilityLabel={`${v.title}. ${v.body}`}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 11, color: colors.fog, letterSpacing: 2, textTransform: 'uppercase' }}>Premium challenge</Text>
        <View style={{ flexDirection: 'row', gap: 6 }} accessibilityElementsHidden>
          {Array.from({ length: CHALLENGE_DAYS }, (_, i) => (
            <View key={i} style={{ width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: i < v.day ? colors.amber : 'transparent', borderWidth: 1.5, borderColor: i < v.day ? colors.amber : colors.mist }}>
              <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 11, color: i < v.day ? 'white' : colors.fog }}>{i < v.day ? '✓' : i + 1}</Text>
            </View>
          ))}
        </View>
      </View>
      <Text style={{ fontFamily: 'CormorantGaramond-Medium', fontSize: 23, lineHeight: 28, color: colors.night }}>{v.title}</Text>
      <Text style={{ fontFamily: 'Inter-Regular', fontSize: 14, lineHeight: 21, color: colors.dusk }}>{v.body}</Text>
      {v.status === 'needs_account' ? (
        <Pressable onPress={() => { track('ui_tap', { screen: 'today', area: 'challenge', element: 'create_account' }); router.push('/account/upgrade' as Href); }} accessibilityRole="button"
          style={({ pressed }) => ({ alignSelf: 'flex-start', marginTop: 4, backgroundColor: colors.night, borderRadius: 100, paddingVertical: 10, paddingHorizontal: 18, opacity: pressed ? 0.85 : 1 })}>
          <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 14, color: colors.linen }}>Create free account</Text>
        </Pressable>
      ) : (
        <Pressable onPress={() => { track('paywall_viewed', { from: 'challenge_offer' }); onOffer(); }} accessibilityRole="button" style={({ pressed }) => ({ alignSelf: 'flex-start', paddingVertical: 4, opacity: pressed ? 0.7 : 1 })}>
          <Text style={{ fontFamily: 'Inter-Medium', fontSize: 14, color: colors.twilight }}>
            {offer ? `Or secure Premium now — ${offer} →` : 'Or secure Premium now →'}
          </Text>
        </Pressable>
      )}
    </View>
  );
}
