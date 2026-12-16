import { View, Text, TextInput, Pressable, ScrollView, KeyboardAvoidingView, Platform, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useState } from 'react';
import { httpsCallable } from 'firebase/functions';
import { functions } from '../lib/firebase/config';
import { useUserStore } from '../lib/store/user-store';
import { colors } from '../constants/colors';
import { config } from '../constants/config';
import { BackButton } from '../components/BackButton';
import { track } from '../lib/analytics';

const TOPICS = [
  { key: 'support', label: 'Help with the app' },
  { key: 'billing', label: 'Purchases' },
  { key: 'privacy', label: 'Privacy & my data' },
  { key: 'feedback', label: 'Feedback' },
  { key: 'other', label: 'Something else' },
] as const;

/** Contact form — linked from Settings and the Impressum (siderea.app/contact). Works without an account. */
export default function ContactScreen() {
  const user = useUserStore(s => s.user);
  const [email, setEmail] = useState(user?.email ?? '');
  const [topic, setTopic] = useState<string>('support');
  const [message, setMessage] = useState('');
  const [website, setWebsite] = useState('');      // honeypot, hidden
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [error, setError] = useState<string | null>(null);
  const valid = /^\S+@\S+\.\S{2,}$/.test(email.trim()) && message.trim().length >= 10;

  async function send() {
    if (!valid || state === 'sending') return;
    setState('sending');
    setError(null);
    try {
      await httpsCallable(functions, 'submitContact')({ email: email.trim(), topic, message: message.trim(), website });
      track('ui_tap', { screen: 'contact', area: 'form', element: 'sent' });
      setState('sent');
    } catch (e: unknown) {
      const code = (e as { code?: string }).code ?? '';
      setError(code.includes('resource-exhausted')
        ? 'Too many messages today. Please try again tomorrow.'
        : code.includes('invalid-argument') ? 'Please check your email address and write at least a short sentence.'
        : 'Could not send. Check your connection and try again.');
      setState('error');
    }
  }

  const input = { backgroundColor: colors.cloud, borderRadius: 12, padding: 16, fontFamily: 'Inter-Regular', fontSize: 16, color: colors.night, borderWidth: 1.5, borderColor: colors.mist } as const;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.linen }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={{ padding: 24, gap: 16, maxWidth: 560, width: '100%', alignSelf: 'center' }} keyboardShouldPersistTaps="handled">
          <BackButton />
          <Text style={{ fontFamily: 'CormorantGaramond-Regular', fontSize: 36, color: colors.night }}>Contact</Text>
          {state === 'sent' ? (
            <View style={{ backgroundColor: colors.cloud, borderRadius: 16, padding: 20, gap: 8 }}>
              <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 16, color: colors.night }}>Thank you, your message is on its way.</Text>
              <Text style={{ fontFamily: 'Inter-Regular', fontSize: 14, color: colors.dusk, lineHeight: 21 }}>We usually reply within two working days to {email.trim()}.</Text>
            </View>
          ) : (
            <>
              <Text style={{ fontFamily: 'Inter-Regular', fontSize: 15, color: colors.dusk, lineHeight: 23 }}>
                Questions, problems or feedback? Write to us and we reply by email.
              </Text>
              <View style={{ gap: 6 }}>
                <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 11, color: colors.fog, letterSpacing: 1.5, textTransform: 'uppercase' }}>Your email</Text>
                <TextInput value={email} onChangeText={setEmail} placeholder="your@email.com" placeholderTextColor={colors.fog}
                  keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" style={input} accessibilityLabel="Your email" />
              </View>
              <View style={{ gap: 8 }}>
                <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 11, color: colors.fog, letterSpacing: 1.5, textTransform: 'uppercase' }}>Topic</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {TOPICS.map(t => (
                    <Pressable key={t.key} onPress={() => setTopic(t.key)} accessibilityRole="button" accessibilityState={{ selected: topic === t.key }}
                      style={{ paddingVertical: 8, paddingHorizontal: 14, borderRadius: 100, borderWidth: 1.5, borderColor: topic === t.key ? colors.night : colors.mist, backgroundColor: topic === t.key ? colors.night : 'transparent' }}>
                      <Text style={{ fontFamily: 'Inter-Medium', fontSize: 14, color: topic === t.key ? colors.linen : colors.night }}>{t.label}</Text>
                    </Pressable>
                  ))}
                </View>
              </View>
              <View style={{ gap: 6 }}>
                <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 11, color: colors.fog, letterSpacing: 1.5, textTransform: 'uppercase' }}>Message</Text>
                <TextInput value={message} onChangeText={setMessage} multiline maxLength={3000} placeholder="How can we help?" placeholderTextColor={colors.fog}
                  style={[input, { minHeight: 160, textAlignVertical: 'top' }]} accessibilityLabel="Message" />
              </View>
              {/* Honeypot: invisible to people, filled by bots */}
              <TextInput value={website} onChangeText={setWebsite} style={{ position: 'absolute', width: 1, height: 1, opacity: 0, left: -1000 }}
                importantForAutofill="no" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" tabIndex={-1} />
              {error && <Text style={{ fontFamily: 'Inter-Regular', fontSize: 14, color: colors.mars }}>{error}</Text>}
              <Pressable onPress={send} disabled={!valid || state === 'sending'} accessibilityRole="button"
                style={({ pressed }) => ({ backgroundColor: valid ? colors.night : colors.mist, borderRadius: 100, paddingVertical: 16, alignItems: 'center', opacity: pressed ? 0.85 : 1 })}>
                {state === 'sending' ? <ActivityIndicator color={colors.linen} /> :
                  <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 16, color: valid ? colors.linen : colors.fog }}>Send message</Text>}
              </Pressable>
              <Text style={{ fontFamily: 'Inter-Regular', fontSize: 12, color: colors.fog, lineHeight: 18 }}>
                We use your email and message only to answer you and delete them after 12 months. Privacy policy: {config.app.privacyUrl}
              </Text>
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
