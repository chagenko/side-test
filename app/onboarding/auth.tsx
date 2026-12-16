import { track } from '../../lib/analytics';
import {
  View, Text, Pressable, TextInput,
  KeyboardAvoidingView, Platform, ScrollView, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useState } from 'react';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useUserStore } from '../../lib/store/user-store';
import { signIn, signUp, signInAnonymously, resetPassword } from '../../lib/firebase/auth';
import { getUserProfile } from '../../lib/firebase/firestore';
import { colors } from '../../constants/colors';
import { BackButton } from '../../components/BackButton';

type Mode = 'signup' | 'signin';

type ErrorState =
  | { type: 'wrong-password' }
  | { type: 'account-exists' }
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
  const params = useLocalSearchParams<{ mode?: string }>();
  const [mode, setMode]             = useState<Mode>(params.mode === 'signin' ? 'signin' : 'signup');

  function switchMode(next: Mode) {
    setMode(next);
    setError(null);
  }

  const isValid = email.includes('@') && password.length >= 8;

  /**
   * Explicit sign-up / sign-in. Firebase's email-enumeration protection returns the
   * same error for "unknown email" and "wrong password", so a combined
   * "try sign-in, else sign up" flow can never detect new users.
   */
  async function handleContinue() {
    if (!isValid || isLoading) return;
    setError(null);
    setIsLoading(true);

    try {
      if (mode === 'signup') {
        try {
          await signUp(email.trim(), password);
        } catch (e: unknown) {
          const code = (e as { code?: string }).code;
          if (code === 'auth/email-already-in-use') {
            setMode('signin');
            setError({ type: 'account-exists' });
            return;
          }
          throw e;
        }
        updateUser({ email: email.trim() });
        track('signup_completed', { method: 'email' });
        router.push('/onboarding/chart-reveal');
        return;
      }

      // Sign in (returning user)
      try {
        const firebaseUser = await signIn(email.trim(), password);
        const profile = await getUserProfile(firebaseUser.uid);
        setUser(profile ?? { uid: firebaseUser.uid, email: email.trim() });
        if (profile?.onboardingComplete) {
          router.replace('/(tabs)/today');
        } else {
          router.push('/onboarding/birth-date');
        }
      } catch (e: unknown) {
        const code = (e as { code?: string }).code;
        if (code === 'auth/wrong-password' || code === 'auth/invalid-credential' || code === 'auth/user-not-found') {
          setError({ type: 'wrong-password' });
          return;
        }
        throw e;
      }
    } catch (e: unknown) {
      setError({ type: 'generic', message: friendlyAuthError(e) });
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
      track('signup_completed', { method: 'guest' });
      // Guests still need a profile + natal chart, otherwise Today/Chart stay empty
      router.push('/onboarding/chart-reveal');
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
              {mode === 'signup' ? 'Create Account' : 'Welcome Back'}
            </Text>
            <Text style={{ fontFamily: 'CormorantGaramond-Regular', fontSize: 38, color: colors.night, lineHeight: 46 }}>
              {mode === 'signup' ? <>Save your{'\n'}chart.</> : <>Sign in to{'\n'}your chart.</>}
            </Text>
            <Text style={{ fontFamily: 'Inter-Regular', fontSize: 15, color: colors.dusk, lineHeight: 25 }}>
              {mode === 'signup'
                ? 'Create an account so your chart and journal are safe on every device.'
                : 'Use the email and password you registered with.'}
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
                  autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                  textContentType={mode === 'signup' ? 'newPassword' : 'password'}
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
                  Email or password is incorrect.
                </Text>
                <Pressable onPress={handleResetPassword}>
                  <Text style={{ fontFamily: 'Inter-Medium', fontSize: 14, color: colors.twilight }}>
                    Forgot password? Send reset link →
                  </Text>
                </Pressable>
              </View>
            )}

            {error?.type === 'account-exists' && (
              <Text style={{ fontFamily: 'Inter-Regular', fontSize: 14, color: colors.dusk }}>
                You already have an account with this email. Enter your password to sign in.
              </Text>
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
                {mode === 'signup' ? 'Create account' : 'Sign in'}
              </Text>
            )}
          </Pressable>

          {/* Mode switch */}
          <Pressable
            onPress={() => switchMode(mode === 'signup' ? 'signin' : 'signup')}
            style={({ pressed }) => ({ paddingVertical: 6, alignItems: 'center', opacity: pressed ? 0.7 : 1 })}
          >
            <Text style={{ fontFamily: 'Inter-Medium', fontSize: 14, color: colors.twilight }}>
              {mode === 'signup' ? 'Already have an account? Sign in' : 'New here? Create an account'}
            </Text>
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

function friendlyAuthError(e: unknown): string {
  const code = (e as { code?: string }).code ?? '';
  switch (code) {
    case 'auth/invalid-email':          return 'That email address does not look right.';
    case 'auth/weak-password':          return 'Please choose a stronger password (min. 8 characters).';
    case 'auth/too-many-requests':      return 'Too many attempts. Please wait a moment and try again.';
    case 'auth/network-request-failed': return 'No connection. Check your internet and try again.';
    default:                            return 'Something went wrong. Please try again.';
  }
}
