import { track } from '../../lib/analytics';
import { View, Text, Pressable, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { useRouter, type Href } from 'expo-router';
import { getRevealVariant, isAccountLocked, type RevealVariant } from '../../lib/experiments';
import { ShareSheet } from '../../components/share/ShareSheet';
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
import { gradients, brand } from '../../constants/colors';
import { BirthChartReveal } from '../../components/BirthChartReveal';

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
  const [variant, setVariant] = useState<RevealVariant | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  useEffect(() => { getRevealVariant().then(setVariant).catch(() => setVariant('full')); }, []);
  // Reactive: upgrade.tsx sets isGuest:false → Moon & Rising unlock on this screen
  const isGuest = user?.isGuest === false ? false : (getCurrentUser()?.isAnonymous ?? false);
  const locked = isAccountLocked(variant, isGuest, user?.paidPremium === true);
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
        track('onboarding_step', { step: 'reveal' });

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
            // Without a birth time the Rising sign is not meaningful (noon placeholder)
            if (risingSign) setRising(user.birthTime ? capitalize(risingSign) : 'Unknown');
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

  function cta(action: 'save' | 'guest' | 'continue' | 'share') {
    track('reveal_cta', { action, variant: variant ?? 'unknown', guest: isGuest });
    if (action === 'save') router.push('/account/upgrade?from=reveal' as Href);
    else if (action === 'share') setShareOpen(true);
    else router.push('/onboarding/notifications');
  }

  const chartKnown = moon !== '…' && moon !== '—';

  if (status === 'creating' || variant === null) {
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
        <Animated.View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 20 }}>

          <BirthChartReveal
            sun={sun}
            moon={moon === '…' ? null : moon === '—' ? '' : moon}
            rising={rising === '…' ? null : rising === '—' || rising === 'Unknown' ? '' : rising}
            locked={locked}
          />

          <View style={{ alignItems: 'center' }}>
            {locked ? (
              <Text style={{ fontFamily: 'Inter-Regular', fontSize: 14, color: 'rgba(255,255,255,0.85)', textAlign: 'center', lineHeight: 21 }}>
                Your Moon and Rising are ready.{'\n'}Save your chart for free to see them.
              </Text>
            ) : moon === '…' ? (
              <Text style={{ fontSize: 12, color: 'rgba(255,255,255,0.6)', textAlign: 'center' }}>
                Calculating Moon & Rising…
              </Text>
            ) : null}
          </View>

          {errorMsg ? (
            <Text style={{ fontSize: 13, color: 'rgba(255,200,200,0.9)', textAlign: 'center' }}>
              {errorMsg}
            </Text>
          ) : null}
        </Animated.View>

        <View style={{ gap: 4 }}>
          <Pressable
            onPress={() => cta(isGuest ? 'save' : 'continue')}
            accessibilityRole="button"
            style={({ pressed }) => ({
              backgroundColor: 'white',
              borderRadius: 100,
              paddingVertical: 16,
              alignItems: 'center',
              opacity: pressed ? 0.85 : 1,
            })}
          >
            <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 16, color: brand.night }}>
              {!isGuest ? 'Continue' : locked ? 'Save & reveal my chart' : 'Save my chart'}
            </Text>
          </Pressable>
          {isGuest && variant !== 'gated' && (
            <Pressable onPress={() => cta('guest')} accessibilityRole="button" style={({ pressed }) => ({ paddingVertical: 12, alignItems: 'center', opacity: pressed ? 0.7 : 1 })}>
              <Text style={{ fontFamily: 'Inter-Regular', fontSize: 15, color: 'rgba(255,255,255,0.85)' }}>Continue as guest</Text>
            </Pressable>
          )}
          {!locked && chartKnown && (
            <Pressable onPress={() => cta('share')} accessibilityRole="button" style={({ pressed }) => ({ paddingVertical: 12, alignItems: 'center', opacity: pressed ? 0.7 : 1 })}>
              <Text style={{ fontFamily: 'Inter-Medium', fontSize: 15, color: 'white' }}>Share my Big Three ↗</Text>
            </Pressable>
          )}
        </View>
        <ShareSheet
          visible={shareOpen}
          onClose={() => setShareOpen(false)}
          card={{ kind: 'bigthree', sun, moon: chartKnown ? moon : '', rising: rising === 'Unknown' || rising === '—' || rising === '…' ? '' : rising }}
          source="reveal"
        />
      </SafeAreaView>
    </LinearGradient>
  );
}
