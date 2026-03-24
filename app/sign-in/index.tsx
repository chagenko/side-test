import {
  View, Text, Pressable, TextInput,
  KeyboardAvoidingView, Platform, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useState } from 'react';
import { useRouter } from 'expo-router';
import { signIn } from '../../lib/firebase/auth';
import { getUserProfile } from '../../lib/firebase/firestore';
import { useUserStore } from '../../lib/store/user-store';
import { colors } from '../../constants/colors';
import { BackButton } from '../../components/BackButton';

export default function SignInScreen() {
  const router = useRouter();
  const { setUser } = useUserStore();

  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError]       = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const isValid = email.includes('@') && password.length >= 1;

  async function handleSignIn() {
    if (!isValid || isLoading) return;
    setError(null);
    setIsLoading(true);
    try {
      const firebaseUser = await signIn(email, password);
      const profile = await getUserProfile(firebaseUser.uid);
      if (profile) {
        setUser({ ...profile, uid: firebaseUser.uid });
      } else {
        setUser({ uid: firebaseUser.uid, email, onboardingComplete: false });
      }
      router.replace('/(tabs)/today');
    } catch (e: any) {
      const code = e?.code as string | undefined;
      if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
        setError('Incorrect email or password.');
      } else if (code === 'auth/too-many-requests') {
        setError('Too many attempts. Try again later.');
      } else {
        setError('Sign in failed. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  }

  async function handleForgotPassword() {
    router.push('/sign-in/reset');
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.linen }}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={{ flex: 1, paddingHorizontal: 32 }}>
          {/* Header */}
          <View style={{ paddingTop: 16, marginBottom: 40 }}>
            <BackButton />
          </View>

          {/* Title */}
          <View style={{ gap: 10, marginBottom: 40 }}>
            <Text style={{ fontSize: 11, color: colors.fog, letterSpacing: 2, textTransform: 'uppercase', fontWeight: '600' }}>
              Welcome Back
            </Text>
            <Text style={{ fontSize: 36, color: colors.night, lineHeight: 43, fontWeight: '300' }}>
              Sign in to{'\n'}Siderea.
            </Text>
          </View>

          {/* Form */}
          <View style={{ gap: 14 }}>
            <View style={{ gap: 6 }}>
              <Text style={{ fontSize: 11, color: colors.fog, letterSpacing: 1.5, textTransform: 'uppercase', fontWeight: '600' }}>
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
                autoFocus
                style={{
                  backgroundColor: colors.cloud,
                  borderRadius: 12,
                  padding: 16,
                  fontSize: 16,
                  color: colors.night,
                  borderWidth: 1.5,
                  borderColor: colors.mist,
                }}
              />
            </View>

            <View style={{ gap: 6 }}>
              <Text style={{ fontSize: 11, color: colors.fog, letterSpacing: 1.5, textTransform: 'uppercase', fontWeight: '600' }}>
                Password
              </Text>
              <View>
                <TextInput
                  value={password}
                  onChangeText={t => { setPassword(t); setError(null); }}
                  placeholder="Your password"
                  placeholderTextColor={colors.fog}
                  secureTextEntry={!showPassword}
                  autoComplete="current-password"
                  onSubmitEditing={handleSignIn}
                  returnKeyType="go"
                  style={{
                    backgroundColor: colors.cloud,
                    borderRadius: 12,
                    padding: 16,
                    paddingRight: 56,
                    fontSize: 16,
                    color: colors.night,
                    borderWidth: 1.5,
                    borderColor: colors.mist,
                  }}
                />
                <Pressable
                  onPress={() => setShowPassword(p => !p)}
                  style={{ position: 'absolute', right: 16, top: 0, bottom: 0, justifyContent: 'center' }}
                >
                  <Text style={{ fontSize: 12, color: colors.fog, fontWeight: '600' }}>
                    {showPassword ? 'HIDE' : 'SHOW'}
                  </Text>
                </Pressable>
              </View>
            </View>

            {error ? (
              <Text style={{ fontSize: 13, color: colors.mars }}>{error}</Text>
            ) : null}

            <Pressable onPress={handleForgotPassword} style={{ alignSelf: 'flex-start' }}>
              <Text style={{ fontSize: 14, color: colors.twilight }}>Forgot password?</Text>
            </Pressable>
          </View>
        </View>

        {/* CTA */}
        <View style={{ paddingHorizontal: 32, paddingBottom: 32, gap: 12 }}>
          <Pressable
            onPress={handleSignIn}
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
              <Text style={{ fontSize: 16, color: isValid ? colors.linen : colors.fog, fontWeight: '600' }}>
                Sign In
              </Text>
            )}
          </Pressable>

          <Pressable
            onPress={() => router.push('/onboarding/welcome')}
            style={{ paddingVertical: 8, alignItems: 'center' }}
          >
            <Text style={{ fontSize: 14, color: colors.fog }}>
              New to Siderea?{' '}
              <Text style={{ color: colors.twilight, fontWeight: '600' }}>Create account</Text>
            </Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
