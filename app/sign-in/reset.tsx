import { View, Text, Pressable, TextInput, KeyboardAvoidingView, Platform, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useState } from 'react';
import { useRouter } from 'expo-router';
import { resetPassword } from '../../lib/firebase/auth';
import { colors } from '../../constants/colors';
import { BackButton } from '../../components/BackButton';

export default function ResetPasswordScreen() {
  const router = useRouter();
  const [email, setEmail]     = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [sent, setSent]       = useState(false);
  const [error, setError]     = useState<string | null>(null);

  async function handleReset() {
    if (!email.includes('@') || isLoading) return;
    setError(null);
    setIsLoading(true);
    try {
      await resetPassword(email);
      setSent(true);
    } catch {
      setError('Could not send reset email. Check the address and try again.');
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.linen }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <View style={{ flex: 1, paddingHorizontal: 32 }}>
          <View style={{ paddingTop: 16, marginBottom: 40 }}>
            <BackButton />
          </View>

          <View style={{ gap: 10, marginBottom: 40 }}>
            <Text style={{ fontSize: 11, color: colors.fog, letterSpacing: 2, textTransform: 'uppercase', fontWeight: '600' }}>
              Reset Password
            </Text>
            <Text style={{ fontSize: 36, color: colors.night, lineHeight: 43, fontWeight: '300' }}>
              {sent ? 'Check your\ninbox.' : 'Forgotten\nyour password?'}
            </Text>
            <Text style={{ fontSize: 15, color: colors.dusk, lineHeight: 25 }}>
              {sent
                ? `We've sent a reset link to ${email}.`
                : 'Enter your email and we\'ll send you a reset link.'}
            </Text>
          </View>

          {!sent && (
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
                autoFocus
                onSubmitEditing={handleReset}
                returnKeyType="send"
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
              {error ? <Text style={{ fontSize: 13, color: colors.mars }}>{error}</Text> : null}
            </View>
          )}
        </View>

        <View style={{ paddingHorizontal: 32, paddingBottom: 32 }}>
          {sent ? (
            <Pressable
              onPress={() => router.push('/sign-in')}
              style={{ backgroundColor: colors.night, borderRadius: 100, paddingVertical: 16, alignItems: 'center' }}
            >
              <Text style={{ fontSize: 16, color: colors.linen, fontWeight: '600' }}>Back to Sign In</Text>
            </Pressable>
          ) : (
            <Pressable
              onPress={handleReset}
              disabled={!email.includes('@') || isLoading}
              style={({ pressed }) => ({
                backgroundColor: email.includes('@') ? colors.night : colors.mist,
                borderRadius: 100,
                paddingVertical: 16,
                alignItems: 'center',
                opacity: pressed ? 0.85 : 1,
              })}
            >
              {isLoading
                ? <ActivityIndicator color={colors.linen} />
                : <Text style={{ fontSize: 16, color: email.includes('@') ? colors.linen : colors.fog, fontWeight: '600' }}>Send Reset Link</Text>
              }
            </Pressable>
          )}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
