import { View, Text, Pressable, TextInput, KeyboardAvoidingView, Platform, ScrollView, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useState } from 'react';
import { useRouter, useLocalSearchParams, type Href } from 'expo-router';
import { httpsCallable } from 'firebase/functions';
import { functions } from '../../lib/firebase/config';
import { PASS_STREAK } from '../../lib/premium-pass';
import { challengeView, CHALLENGE_DAYS } from '../../lib/premium-challenge';
import { useToast } from '../../lib/toast';
import { localDay } from '../../lib/date';
import { upgradeGuest } from '../../lib/firebase/auth';
import { setUserProfile } from '../../lib/firebase/firestore';
import { useUserStore } from '../../lib/store/user-store';
import { track } from '../../lib/analytics';
import { colors } from '../../constants/colors';
import { BackButton } from '../../components/BackButton';

/** Guest → email account on the SAME uid, so chart, journal, check-ins and streak are kept. */
export default function UpgradeGuestScreen() {
  const router = useRouter();
  const { user, updateUser } = useUserStore();
  const { from } = useLocalSearchParams<{ from?: string }>();
  const fromReveal = from === 'reveal';
  const earnedPass = (user?.streak?.longest ?? 0) >= PASS_STREAK && !user?.premiumPassUsed && !user?.paidPremium;
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const valid = email.includes('@') && password.length >= 8;

  async function submit() {
    if (!valid || loading) return;
    setLoading(true);
    setError(null);
    try {
      const u = await upgradeGuest(email.trim(), password);
      await setUserProfile(u.uid, { email: email.trim(), isGuest: false });
      updateUser({ email: email.trim(), isGuest: false });
      track('signup_completed', { method: 'guest_upgrade', from: from ?? 'app' });
      // A guest who already kept a 3-day rhythm gets the Premium day now (server decides)
      httpsCallable(functions, 'claimPremiumPass')({}).catch(() => null);
      const v = challengeView({ ...(user ?? {}), isGuest: false }, localDay());
      if (v.status === 'active') {
        useToast.getState().show(v.day === 0
          ? { title: 'Your chart is saved ✦', body: 'Now: check in 3 days in a row for 24 hours of Premium.', tone: 'premium' }
          : v.day >= CHALLENGE_DAYS
            ? { title: 'Account created ✦', body: 'Your 24 hours of Premium are being unlocked.', tone: 'premium' }
            : { title: `Account created · ${v.day} of ${CHALLENGE_DAYS} days done`, body: `Come back in the next ${CHALLENGE_DAYS - v.day} days for 24 hours of Premium.`, tone: 'premium' });
      }
      router.back();
    } catch (e: unknown) {
      const code = (e as { code?: string }).code ?? '';
      setError(
        code === 'auth/email-already-in-use' || code === 'auth/credential-already-in-use'
          ? 'This email already has a Siderea account. Sign out and sign in with it instead — note that your guest data cannot be merged into it.'
          : code === 'auth/weak-password' ? 'Please choose a stronger password (min. 8 characters).'
          : code === 'auth/invalid-email' ? 'That email address does not look right.'
          : code === 'auth/network-request-failed' ? 'No connection. Check your internet and try again.'
          : 'Something went wrong. Please try again.',
      );
    } finally {
      setLoading(false);
    }
  }

  const input = {
    backgroundColor: colors.cloud, borderRadius: 12, padding: 16, fontFamily: 'Inter-Regular', fontSize: 16,
    color: colors.night, borderWidth: 1.5, borderColor: colors.mist,
  } as const;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.linen }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 32, gap: 14 }} keyboardShouldPersistTaps="handled">
          <View style={{ paddingTop: 16, marginBottom: 24 }}><BackButton /></View>
          <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 11, color: colors.fog, letterSpacing: 2, textTransform: 'uppercase' }}>Create Account</Text>
          <Text style={{ fontFamily: 'CormorantGaramond-Regular', fontSize: 38, color: colors.night, lineHeight: 46 }}>
            {fromReveal ? <>Save your{'\n'}chart.</> : <>Keep everything{'\n'}you started.</>}
          </Text>
          <Text style={{ fontFamily: 'Inter-Regular', fontSize: 15, color: colors.dusk, lineHeight: 24, marginBottom: earnedPass ? 0 : 12 }}>
            {fromReveal
              ? 'Free, no payment. Your Moon and Rising appear right after, and your chart is safe on every device.'
              : 'Your chart, journal, check-ins and rhythm move to your new account automatically.'}
          </Text>
          {earnedPass && (
            <View style={{ backgroundColor: colors.cloud, borderRadius: 12, padding: 14, marginBottom: 12 }}>
              <Text style={{ fontFamily: 'Inter-Medium', fontSize: 14, color: colors.night, lineHeight: 21 }}>
                ✦ You kept a {PASS_STREAK}-day rhythm. Your account comes with one free Premium day.
              </Text>
            </View>
          )}
          <TextInput value={email} onChangeText={setEmail} placeholder="your@email.com" placeholderTextColor={colors.fog}
            keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" style={input} />
          <TextInput value={password} onChangeText={setPassword} placeholder="Password (min. 8 characters)" placeholderTextColor={colors.fog}
            secureTextEntry autoComplete="new-password" textContentType="newPassword" style={input} />
          {error && <Text style={{ fontFamily: 'Inter-Regular', fontSize: 14, color: colors.mars, lineHeight: 21 }}>{error}</Text>}
        </ScrollView>
        <View style={{ paddingHorizontal: 32, paddingBottom: 32 }}>
          <Pressable onPress={submit} disabled={!valid || loading} accessibilityRole="button"
            style={({ pressed }) => ({ backgroundColor: valid ? colors.night : colors.mist, borderRadius: 100, paddingVertical: 16, alignItems: 'center', opacity: pressed ? 0.85 : 1 })}>
            {loading ? <ActivityIndicator color={colors.linen} /> : (
              <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 16, color: valid ? colors.linen : colors.fog }}>
                {fromReveal ? 'Save & reveal my chart' : 'Create account'}
              </Text>
            )}
          </Pressable>
          <Pressable onPress={() => router.push('/onboarding/auth?mode=signin' as Href)} accessibilityRole="link"
            style={({ pressed }) => ({ paddingVertical: 14, alignItems: 'center', opacity: pressed ? 0.7 : 1 })}>
            <Text style={{ fontFamily: 'Inter-Medium', fontSize: 14, color: colors.twilight }}>I already have an account</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
