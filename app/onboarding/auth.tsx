import {
  View, Text, Pressable, TextInput,
  KeyboardAvoidingView, Platform, ScrollView, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useState } from 'react';
import { useRouter } from 'expo-router';
import { useUserStore } from '../../lib/store/user-store';
import { signIn, signUp, signInAnonymously, resetPassword } from '../../lib/firebase/auth';
import { getUserProfile } from '../../lib/firebase/firestore';
import { colors } from '../../constants/colors';
import { BackButton } from '../../components/BackButton';

type ErrorState =
  | { type: 'wrong-password' }
  | { type: 'reset-sent'; email: string }
  | { type: 'generic'; message: string }
  | null;

export default function AuthScreen() {
  const router = useRouter();
  const { updateUser, setUser } = useUserStore();

  const [email, setEmail]           = useState('');
  const [password, setPassword]     = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading]   = useState(false);
  const [isGuest, setIsGuest]       = useState(false);
  const [error, setError]           = useState<ErrorState>(null);

  const isValid = email.includes('@') && password.length >= 8;

  async function handleContinue() {
    if (!isValid || isLoading) return;
    setError(null);
    setIsLoading(true);

    try {
      // 1. Try sign-in first (returning user)
      try {
        const firebaseUser = await signIn(email, password);
        const profile = await getUserProfile(firebaseUser.uid);
        setUser(profile ?? { uid: firebaseUser.uid, email });
        // If profile exists and onboarding is complete → Today
        // Otherwise → complete onboarding (e.g. account created without birth data)
        if (profile?.onboardingComplete) {
          router.replace('/(tabs)/today');
        } else {
          updateUser({ email, password });
          router.push('/onboarding/birth-date');
        }
        return;
      } catch (signInErr: unknown) {
        const code = (signInErr as { code?: string }).code;
        if (code === 'auth/wrong-password' || code === 'auth/invalid-credential') {
          setError({ type: 'wrong-password' });
          return;
        }
        if (code !== 'auth/user-not-found' && code !== 'auth/invalid-email') {
          // Unexpected error — surface it
          throw signInErr;
        }
        // auth/user-not-found → new user, continue to sign-up flow below
      }

      // 2. New user → store credentials and proceed to chart-reveal (signUp happens there)
      updateUser({ email, password });
      router.push('/onboarding/chart-reveal');

    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Something went wrong. Please try again.';
      setError({ type: 'generic', message: msg });
    } finally {
      setIsLoading(false);
    }
  }

  async function handleResetPassword() {
    if (!email.includes('@')) {
      setError({ type: 'generic', message: 'Enter your email address above first.' });
      return;
    }
    try {
      await resetPassword(email);
      setError({ type: 'reset-sent', email });
    } catch {
      setError({ type: 'generic', message: 'Could not send reset email. Check the address.' });
    }
  }

  async function handleGuest() {
    setIsGuest(true);
    try {
      await signInAnonymously();
      router.replace('/(tabs)/today');
    } catch {
      setIsGuest(false);
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.linen }}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 32 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={{ paddingTop: 16, marginBottom: 32 }}>
            <BackButton />
          </View>

          <View style={{ gap: 10, marginBottom: 40 }}>
            <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 11, color: colors.fog, letterSpacing: 2, textTransform: 'uppercase' }}>
              Create Account
            </Text>
            <Text style={{ fontFamily: 'CormorantGaramond-Regular', fontSize: 38, color: colors.night, lineHeight: 46 }}>
              Save your{'\n'}chart.
            </Text>
            <Text style={{ fontFamily: 'Inter-Regular', fontSize: 15, color: colors.dusk, lineHeight: 25 }}>
              New here? We'll create your account. Already registered? We'll sign you in.
            </Text>
          </View>

          <View style={{ gap: 14 }}>
            {/* Email */}
            <View style={{ gap: 6 }}>
              <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 11, color: colors.fog, letterSpacing: 1.5, textTransform: 'uppercase' }}>
                Email
              </Text>
              <TextInput
                value={email}
                onChangeText={t => { setEmail(t); setError(null); }}
                placeholder="your@email.com"
                placeholderTextColor={colors.fog}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="email"
                style={{
                  backgroundColor: colors.cloud,
                  borderRadius: 12,
                  padding: 16,
                  fontFamily: 'Inter-Regular',
                  fontSize: 16,
                  color: colors.night,
                  borderWidth: 1.5,
                  borderColor: email.includes('@') ? colors.sage : colors.mist,
                }}
              />
            </View>

            {/* Password */}
            <View style={{ gap: 6 }}>
              <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 11, color: colors.fog, letterSpacing: 1.5, textTransform: 'uppercase' }}>
                Password
              </Text>
              <View style={{ position: 'relative' }}>
                <TextInput
                  value={password}
                  onChangeText={t => { setPassword(t); setError(null); }}
                  placeholder="Min. 8 characters"
                  placeholderTextColor={colors.fog}
                  secureTextEntry={!showPassword}
                  autoComplete="password"
                  style={{
                    backgroundColor: colors.cloud,
                    borderRadius: 12,
                    padding: 16,
                    paddingRight: 56,
                    fontFamily: 'Inter-Regular',
                    fontSize: 16,
                    color: colors.night,
                    borderWidth: 1.5,
                    borderColor: password.length >= 8 ? colors.sage : colors.mist,
                  }}
                />
                <Pressable
                  onPress={() => setShowPassword(p => !p)}
                  style={{ position: 'absolute', right: 16, top: 0, bottom: 0, justifyContent: 'center' }}
                >
                  <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 12, color: colors.fog }}>
                    {showPassword ? 'HIDE' : 'SHOW'}
                  </Text>
                </Pressable>
              </View>
            </View>

            {/* Error states */}
            {error?.type === 'wrong-password' && (
              <View style={{ gap: 8 }}>
                <Text style={{ fontFamily: 'Inter-Regular', fontSize: 14, color: colors.mars }}>
                  Incorrect password for this email.
                </Text>
                <Pressable onPress={handleResetPassword}>
                  <Text style={{ fontFamily: 'Inter-Medium', fontSize: 14, color: colors.twilight }}>
                    Forgot password? Send reset link →
                  </Text>
                </Pressable>
              </View>
            )}

            {error?.type === 'reset-sent' && (
              <Text style={{ fontFamily: 'Inter-Regular', fontSize: 14, color: colors.sage }}>
                Reset link sent to {error.email}. Check your inbox.
              </Text>
            )}

            {error?.type === 'generic' && (
              <Text style={{ fontFamily: 'Inter-Regular', fontSize: 14, color: colors.mars }}>
                {error.message}
              </Text>
            )}
          </View>
        </ScrollView>

        <View style={{ paddingHorizontal: 32, paddingBottom: 32, gap: 12 }}>
          {/* Primary CTA */}
          <Pressable
            onPress={handleContinue}
            disabled={!isValid || isLoading}
            style={({ pressed }) => ({
              backgroundColor: isValid ? colors.night : colors.mist,
              borderRadius: 100,
              paddingVertical: 16,
              alignItems: 'center',
              opacity: pressed ? 0.85 : 1,
            })}
          >
            {isLoading ? (
              <ActivityIndicator color={colors.linen} />
            ) : (
              <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 16, color: isValid ? colors.linen : colors.fog }}>
                Continue
              </Text>
            )}
          </Pressable>

          {/* Guest */}
          <Pressable
            onPress={handleGuest}
            disabled={isGuest}
            style={({ pressed }) => ({ paddingVertical: 14, alignItems: 'center', opacity: pressed ? 0.7 : 1 })}
          >
            {isGuest ? (
              <ActivityIndicator color={colors.fog} size="small" />
            ) : (
              <Text style={{ fontFamily: 'Inter-Regular', fontSize: 15, color: colors.fog }}>
                Continue as Guest
              </Text>
            )}
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
