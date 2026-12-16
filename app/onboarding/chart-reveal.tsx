import { track } from '../../lib/analytics';
import { View, Text, Pressable, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
  Easing,
} from 'react-native-reanimated';
import { useUserStore } from '../../lib/store/user-store';
import { getCurrentUser } from '../../lib/firebase/auth';
import { setUserProfile } from '../../lib/firebase/firestore';
import { functions } from '../../lib/firebase/config';
import { httpsCallable } from 'firebase/functions';
import { gradients, colors } from '../../constants/colors';

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

// Lightweight Sun-sign lookup — accurate for birth date; used immediately while CF runs
function getSunSign(birthDate: string): string {
  const [, m, d] = birthDate.split('-').map(Number);
  if ((m === 3 && d >= 21) || (m === 4 && d <= 19)) return 'Aries';
  if ((m === 4 && d >= 20) || (m === 5 && d <= 20)) return 'Taurus';
  if ((m === 5 && d >= 21) || (m === 6 && d <= 20)) return 'Gemini';
  if ((m === 6 && d >= 21) || (m === 7 && d <= 22)) return 'Cancer';
  if ((m === 7 && d >= 23) || (m === 8 && d <= 22)) return 'Leo';
  if ((m === 8 && d >= 23) || (m === 9 && d <= 22)) return 'Virgo';
  if ((m === 9 && d >= 23) || (m === 10 && d <= 22)) return 'Libra';
  if ((m === 10 && d >= 23) || (m === 11 && d <= 21)) return 'Scorpio';
  if ((m === 11 && d >= 22) || (m === 12 && d <= 21)) return 'Sagittarius';
  if ((m === 12 && d >= 22) || (m === 1 && d <= 19)) return 'Capricorn';
  if ((m === 1 && d >= 20) || (m === 2 && d <= 18)) return 'Aquarius';
  return 'Pisces';
}

export default function ChartRevealScreen() {
  const router = useRouter();
  const { user, updateUser } = useUserStore();
  const [status, setStatus] = useState<'creating' | 'ready' | 'error'>('creating');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const opacity = useSharedValue(0);
  const scale   = useSharedValue(0.85);
  const ringOp  = useSharedValue(0);

  const animStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
  }));
  const ringStyle = useAnimatedStyle(() => ({ opacity: ringOp.value }));

  const [sun, setSun]       = useState(user?.birthDate ? getSunSign(user.birthDate) : '—');
  const [moon, setMoon]     = useState('…');
  const [rising, setRising] = useState('…');

  useEffect(() => {
    async function createAccount() {
      try {
        // Account (email or guest) was created on the auth screen
        const firebaseUser = getCurrentUser();
        if (!firebaseUser || !user) throw new Error('Your session expired. Please go back and sign in again.');

        // Persist base profile to Firestore
        await setUserProfile(firebaseUser.uid, {
          uid:           firebaseUser.uid,
          email:         user?.email ?? firebaseUser.email ?? undefined,
          isGuest:       firebaseUser.isAnonymous,
          birthDate:     user.birthDate,
          birthTime:     user.birthTime,
          birthCity:     user.birthCity,
          birthCountry:  user.birthCountry,
          birthLat:      user.birthLat,
          birthLon:      user.birthLon,
          birthTimezone: user.birthTimezone,
          intents:       user.intents,
          referralCode:  user.referralCode,
          sunSign:       getSunSign(user.birthDate ?? '') as any,
          createdAt:     new Date().toISOString(),
          // Privacy choices from app/onboarding/privacy.tsx — the only place we ask
          privacyConsent:    user.privacyConsent,
          analyticsOptOut:   !(user.privacyConsent?.analytics ?? false),
          healthDataConsent: user.privacyConsent?.moodData ? { version: 1, at: user.privacyConsent.at } : null,
        });

        updateUser({ uid: firebaseUser.uid });
        animateReveal();
        setStatus('ready');
        track('chart_revealed', { guest: firebaseUser.isAnonymous, hasBirthTime: !!user.birthTime });

        // Calculate full natal chart via Cloud Function (async — updates state when done)
        if (user.birthDate && user.birthLat != null && user.birthLon != null) {
          const calcChart = httpsCallable<
            { birthDate: string; birthTime?: string; birthLat: number; birthLon: number; birthTimezone?: string },
            { sunSign: string; moonSign: string; risingSign: string }
          >(functions, 'calculateChart');

          calcChart({
            birthDate:     user.birthDate,
            birthTime:     user.birthTime,
            birthLat:      user.birthLat,
            birthLon:      user.birthLon,
            birthTimezone: user.birthTimezone,
          }).then(result => {
            const { sunSign, moonSign, risingSign } = result.data;
            if (sunSign)   setSun(capitalize(sunSign));
            if (moonSign)  setMoon(capitalize(moonSign));
            if (risingSign) setRising(capitalize(risingSign));
            updateUser({ sunSign: sunSign as any, moonSign: moonSign as any, risingSign: risingSign as any });
          }).catch(() => {
            // Chart calc failed — show placeholder, will retry on next app open
            setMoon('—');
            setRising(user.birthTime ? '—' : 'Unknown');
          });
        }
      } catch (e) {
        setErrorMsg(e instanceof Error ? e.message : 'Something went wrong');
        setMoon('—');
        setRising('—');
        setStatus('error');
        animateReveal(); // still show the chart
      }
    }

    createAccount();
  }, []);

  function animateReveal() {
    ringOp.value  = withTiming(1, { duration: 600 });
    opacity.value = withDelay(300, withTiming(1, { duration: 800, easing: Easing.out(Easing.cubic) }));
    scale.value   = withDelay(300, withTiming(1, { duration: 800, easing: Easing.out(Easing.back(1.2)) }));
  }

  if (status === 'creating') {
    return (
      <LinearGradient colors={gradients.dawn} style={{ flex: 1 }}>
        <SafeAreaView style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 24 }}>
          <ActivityIndicator color="white" size="large" />
          <Text style={{ fontSize: 22, fontStyle: 'italic', fontWeight: '300', color: 'rgba(255,255,255,0.9)' }}>
            Reading the sky…
          </Text>
        </SafeAreaView>
      </LinearGradient>
    );
  }

  return (
    <LinearGradient colors={gradients.dawn} style={{ flex: 1 }}>
      <SafeAreaView style={{ flex: 1, padding: 32 }}>
        <Animated.View style={[{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 36 }, animStyle]}>

          {/* Chart wheel */}
          <Animated.View style={[ringStyle, { alignItems: 'center', justifyContent: 'center' }]}>
            <View style={{ width: 220, height: 220, borderRadius: 110, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.35)', alignItems: 'center', justifyContent: 'center' }}>
              <View style={{ width: 170, height: 170, borderRadius: 85, borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' }}>
                <View style={{ width: 100, height: 100, borderRadius: 50, borderWidth: 0.75, borderColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ fontSize: 28, color: 'rgba(255,255,255,0.8)' }}>✦</Text>
                </View>
              </View>
            </View>
          </Animated.View>

          {/* Big 3 */}
          <View style={{ gap: 16, alignItems: 'center', width: '100%' }}>
            <Text style={{ fontSize: 28, color: 'white', fontWeight: '300', letterSpacing: 1 }}>
              Your Birth Chart
            </Text>

            <View style={{ width: '100%', backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: 16, overflow: 'hidden' }}>
              {[
                { label: 'Sun', value: sun, glyph: '☉' },
                { label: 'Moon', value: moon, glyph: '☽' },
                { label: 'Rising', value: rising, glyph: '↑' },
              ].map(({ label, value, glyph }, i) => (
                <View
                  key={label}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    paddingVertical: 14,
                    paddingHorizontal: 20,
                    borderTopWidth: i > 0 ? 1 : 0,
                    borderTopColor: 'rgba(255,255,255,0.1)',
                  }}
                >
                  <Text style={{ fontSize: 16, color: 'rgba(255,255,255,0.5)', width: 28 }}>{glyph}</Text>
                  <Text style={{ fontSize: 11, color: 'rgba(255,255,255,0.55)', letterSpacing: 2, textTransform: 'uppercase', fontWeight: '600', flex: 1 }}>{label}</Text>
                  <Text style={{ fontSize: 18, color: 'white', fontWeight: '300' }}>{value}</Text>
                </View>
              ))}
            </View>

            {moon === '…' && (
              <Text style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)', textAlign: 'center' }}>
                Calculating Moon & Rising…
              </Text>
            )}
          </View>

          {errorMsg ? (
            <Text style={{ fontSize: 13, color: 'rgba(255,200,200,0.9)', textAlign: 'center' }}>
              {errorMsg}
            </Text>
          ) : null}
        </Animated.View>

        <Pressable
          onPress={() => router.push('/onboarding/notifications')}
          style={({ pressed }) => ({
            backgroundColor: 'white',
            borderRadius: 100,
            paddingVertical: 16,
            alignItems: 'center',
            opacity: pressed ? 0.85 : 1,
          })}
        >
          <Text style={{ fontSize: 16, color: colors.night, fontWeight: '600' }}>
            Continue
          </Text>
        </Pressable>
      </SafeAreaView>
    </LinearGradient>
  );
}
