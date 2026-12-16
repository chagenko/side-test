import { View, Text, Pressable, ScrollView, Switch, Linking, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { colors } from '../../constants/colors';
import { config } from '../../constants/config';
import { BackButton } from '../../components/BackButton';
import { OnboardingProgress } from '../../components/OnboardingProgress';
import { useUserStore } from '../../lib/store/user-store';
import { setAnalyticsOptOut, track } from '../../lib/analytics';
import { applyPrivacyConsent, makeConsent } from '../../lib/privacy';

/**
 * The ONE privacy moment. Everything data-related is decided here, before any personal
 * data (birth data) is entered and before any analytics runs. The app never asks again;
 * choices can be changed in Settings. `?mode=update` = existing user after a text change.
 * Copy must be reviewed by a privacy professional before launch.
 */
export default function PrivacyScreen() {
  const router = useRouter();
  const { mode } = useLocalSearchParams<{ mode?: string }>();
  const isUpdate = mode === 'update';
  const { user, updateUser } = useUserStore();
  const [moodData, setMoodData] = useState(user?.privacyConsent?.moodData ?? true);
  const [analytics, setAnalytics] = useState(user?.privacyConsent?.analytics ?? false);
  const [saving, setSaving] = useState(false);

  async function decide(choice: { analytics: boolean; moodData: boolean }) {
    const consent = makeConsent(choice);
    setAnalyticsOptOut(!choice.analytics);
    if (choice.analytics) track('onboarding_started', { mood: choice.moodData });
    if (isUpdate && user?.uid) {
      setSaving(true);
      try { await applyPrivacyConsent(user.uid, consent, user); } catch { /* retried next launch */ }
      setSaving(false);
      updateUser({ privacyConsent: consent });
      router.replace('/(tabs)/today');
      return;
    }
    // New user: kept in memory, written with the profile in chart-reveal
    updateUser({ privacyConsent: consent });
    router.push('/onboarding/birth-date');
  }

  const row = (title: string, body: string, value?: boolean, onChange?: (v: boolean) => void) => (
    <View style={{ backgroundColor: colors.cloud, borderRadius: 16, padding: 18, gap: 6 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 15, color: colors.night, flex: 1 }}>{title}</Text>
        {onChange ? (
          <Switch value={value} onValueChange={onChange} trackColor={{ true: colors.sage, false: colors.mist }} thumbColor={colors.linen} accessibilityLabel={title} />
        ) : (
          <Text style={{ fontFamily: 'Inter-Medium', fontSize: 12, color: colors.fog }}>Required</Text>
        )}
      </View>
      <Text style={{ fontFamily: 'Inter-Regular', fontSize: 14, lineHeight: 21, color: colors.dusk }}>{body}</Text>
    </View>
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.linen }}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 28, paddingBottom: 24, gap: 14 }}>
        <View style={{ paddingTop: 16, marginBottom: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          {!isUpdate ? <BackButton /> : <View />}
          {!isUpdate && <OnboardingProgress current={3} total={6} />}
        </View>
        <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 11, color: colors.fog, letterSpacing: 2, textTransform: 'uppercase' }}>
          {isUpdate ? 'Privacy update' : 'Your data, your choice'}
        </Text>
        <Text style={{ fontFamily: 'CormorantGaramond-Regular', fontSize: 34, lineHeight: 40, color: colors.night }}>
          Decide once.{'\n'}Change anytime.
        </Text>
        <Text style={{ fontFamily: 'Inter-Regular', fontSize: 15, lineHeight: 23, color: colors.dusk, marginBottom: 4 }}>
          We ask about your data only here. You can change every choice later in Settings.
        </Text>

        {row('Your account and chart',
          'Your birth date, time and place are used to calculate your chart and readings. Stored in the EU (Google Firebase, Frankfurt). Our AI partner Anthropic receives only planet positions and transits, never your name, email, moods or journal. Payments run through Apple or Google and RevenueCat.')}
        {row('Mood and journal insights',
          'Save daily mood check-ins so Siderea can show your patterns. Moods can count as health data, so we need your explicit consent. Only used for your own insights, never for ads, never sold. Turning this off later deletes all check-ins.',
          moodData, setMoodData)}
        {row('Anonymous usage analytics',
          'Helps us see which screens work and where people get stuck (PostHog, EU). Never includes your chart, moods or journal. Off unless you turn it on.',
          analytics, setAnalytics)}

        <Pressable onPress={() => Linking.openURL(config.app.privacyUrl)} accessibilityRole="link">
          <Text style={{ fontFamily: 'Inter-Medium', fontSize: 14, color: colors.twilight }}>Read the privacy policy</Text>
        </Pressable>
        <Pressable onPress={() => Linking.openURL(config.app.termsUrl)} accessibilityRole="link">
          <Text style={{ fontFamily: 'Inter-Medium', fontSize: 14, color: colors.twilight }}>Read the terms</Text>
        </Pressable>
      </ScrollView>

      <View style={{ paddingHorizontal: 28, paddingBottom: 28, gap: 10 }}>
        <Text style={{ fontFamily: 'Inter-Regular', fontSize: 12, lineHeight: 18, color: colors.fog, textAlign: 'center' }}>
          By continuing you accept the terms and privacy policy.
        </Text>
        <Pressable
          onPress={() => decide({ analytics, moodData })}
          disabled={saving}
          accessibilityRole="button"
          style={({ pressed }) => ({ backgroundColor: colors.night, borderRadius: 100, paddingVertical: 16, alignItems: 'center', opacity: pressed ? 0.85 : 1 })}
        >
          {saving ? <ActivityIndicator color={colors.linen} /> : (
            <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 16, color: colors.linen }}>Save my choices</Text>
          )}
        </Pressable>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Pressable onPress={() => decide({ analytics: false, moodData: false })} accessibilityRole="button"
            style={({ pressed }) => ({ flex: 1, borderRadius: 100, paddingVertical: 14, alignItems: 'center', borderWidth: 1.5, borderColor: colors.mist, opacity: pressed ? 0.7 : 1 })}>
            <Text style={{ fontFamily: 'Inter-Medium', fontSize: 14, color: colors.dusk }}>Only required</Text>
          </Pressable>
          <Pressable onPress={() => decide({ analytics: true, moodData: true })} accessibilityRole="button"
            style={({ pressed }) => ({ flex: 1, borderRadius: 100, paddingVertical: 14, alignItems: 'center', borderWidth: 1.5, borderColor: colors.mist, opacity: pressed ? 0.7 : 1 })}>
            <Text style={{ fontFamily: 'Inter-Medium', fontSize: 14, color: colors.dusk }}>Accept all</Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}
