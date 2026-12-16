import { ScrollView, View, Text, Pressable, Switch, Alert, Platform, Linking } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useState } from 'react';
import { useRouter, type Href } from 'expo-router';
import { httpsCallable } from 'firebase/functions';
import { useUserStore } from '../../lib/store/user-store';
import { signOut, deleteAccount, isGuestUser } from '../../lib/firebase/auth';
import { deleteUserData, setUserProfile } from '../../lib/firebase/firestore';
import { applyPrivacyConsent, makeConsent } from '../../lib/privacy';
import { functions } from '../../lib/firebase/config';
import { PaywallModal } from '../../components/PaywallModal';
import { colors } from '../../constants/colors';
import { config } from '../../constants/config';
import type { UserProfile, PushPrefs } from '../../types';
import { registerForPushNotifications, DEFAULT_PUSH_PREFS } from '../../lib/firebase/messaging';
import { useThemeStore } from '../../lib/theme';
import { track } from '../../lib/analytics';

const PUSH_ROWS: { key: keyof PushPrefs; label: string; description: string }[] = [
  { key: 'daily',    label: 'Daily reading',      description: 'Every morning' },
  { key: 'rituals',  label: 'Rhythm reminders',   description: 'At 19:00, only if your streak would break' },
  { key: 'sky',      label: 'Moon & transits',    description: 'New and full moon, major transits' },
  { key: 'insights', label: 'Insights',           description: 'Weekly deep dive, Soul Season changes' },
  { key: 'account',  label: 'Account & Premium day', description: 'Saving your chart, your Premium day' },
];

export default function SettingsScreen() {
  const router = useRouter();
  const { user, updateUser } = useUserStore();

  function updatePrivacy(change: { analytics?: boolean; moodData?: boolean }) {
    if (!user?.uid) return;
    const next = makeConsent({
      analytics: change.analytics ?? user.privacyConsent?.analytics ?? false,
      moodData: change.moodData ?? user.privacyConsent?.moodData ?? !!user.healthDataConsent,
    });
    updateUser({ privacyConsent: next, analyticsOptOut: !next.analytics });
    applyPrivacyConsent(user.uid, next, user).catch(() => null);
  }

  function handleWithdrawConsent() {
    if (!user?.uid) return;
    Alert.alert(
      'Turn off mood check-ins?',
      'All your mood check-ins will be deleted. Your journal and chart stay.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Turn off and delete', style: 'destructive', onPress: () => updatePrivacy({ moodData: false }) },
      ],
    );
  }
  const [showPaywall, setShowPaywall] = useState(false);
  const isGuest = isGuestUser();

  const themePref = useThemeStore(st => st.preference);
  const setThemePref = useThemeStore(st => st.setPreference);
  const [pushNote, setPushNote] = useState<string | null>(null);
  const prefs: PushPrefs = { ...DEFAULT_PUSH_PREFS, ...(user?.pushPrefs ?? {}) };
  const pushHour = user?.pushHour ?? 8;

  async function handleEnablePush() {
    if (!user?.uid) return;
    const token = await registerForPushNotifications(user.uid).catch(() => null);
    track('push_permission', { granted: !!token, from: 'settings' });
    if (!token) {
      setPushNote(Platform.OS === 'web' ? 'Notifications are available in the iPhone and Android app.' : 'Please allow notifications for Siderea in your phone settings.');
      return;
    }
    const update = { notificationsEnabled: true, pushPrefs: prefs, pushHour };
    updateUser(update);
    await setUserProfile(user.uid, update).catch(() => null);
  }

  async function handleTogglePushCategory(key: keyof PushPrefs, value: boolean) {
    if (!user?.uid) return;
    const next = { ...prefs, [key]: value };
    updateUser({ pushPrefs: next });
    track('push_settings_changed', { category: key, on: value });
    await setUserProfile(user.uid, { pushPrefs: next }).catch(() => null);
  }

  async function handlePushHour(h: number) {
    if (!user?.uid) return;
    updateUser({ pushHour: h });
    track('push_settings_changed', { category: 'hour', hour: h });
    await setUserProfile(user.uid, { pushHour: h }).catch(() => null);
  }

  async function handleSignOut() {
    await signOut();
    router.replace('/onboarding/welcome');
  }

  function handleDeleteAccount() {
    Alert.alert(
      'Delete Account',
      'This will permanently delete your account and all your data. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            if (!user) return;
            await deleteUserData(user.uid!);
            await deleteAccount();
            router.replace('/onboarding/welcome');
          },
        },
      ],
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.linen }}>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 24 }} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={{ marginTop: 8 }}>
          <Text style={{ fontFamily: 'CormorantGaramond-Regular', fontSize: 28, color: colors.night }}>
            Settings
          </Text>
        </View>

        {/* Subscription */}
        {!user?.isPremium && (
          <Pressable
            onPress={() => setShowPaywall(true)}
            style={{ backgroundColor: colors.twilight, borderRadius: 12, padding: 20, gap: 4 }}
          >
            <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 11, color: 'rgba(255,255,255,0.7)', letterSpacing: 2, textTransform: 'uppercase', marginBottom: 4 }}>
              Free Plan
            </Text>
            <Text style={{ fontFamily: 'CormorantGaramond-Medium', fontSize: 22, color: 'white', marginBottom: 4 }}>
              Upgrade to Premium
            </Text>
            <Text style={{ fontFamily: 'Inter-Regular', fontSize: 13, color: 'rgba(255,255,255,0.85)', lineHeight: 20 }}>
              Personalized readings · Full chart · Weekly deep dives · Transit alerts
            </Text>
            <Text style={{ fontFamily: 'Inter-Regular', fontSize: 14, color: 'rgba(255,255,255,0.75)', marginTop: 4 }}>
              From {config.subscription.currencySymbol}{(config.subscription.annualPrice / 12).toFixed(2)}/month with the yearly plan · cancel anytime
            </Text>
          </Pressable>
        )}

        {/* Notifications */}
        <View>
          <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 11, color: colors.fog, letterSpacing: 2, textTransform: 'uppercase', marginBottom: 12 }}>
            Notifications
          </Text>
          {!user?.notificationsEnabled ? (
            <View style={{ backgroundColor: colors.cloud, borderRadius: 12, padding: 16, gap: 10 }}>
              <Text style={{ fontFamily: 'Inter-Regular', fontSize: 14, color: colors.dusk, lineHeight: 21 }}>
                Notifications are off. Turn them on for your morning reading and the big moments in your sky. Max two a day, never at night.
              </Text>
              <Pressable onPress={handleEnablePush} accessibilityRole="button"
                style={({ pressed }) => ({ alignSelf: 'flex-start', backgroundColor: colors.night, borderRadius: 100, paddingVertical: 10, paddingHorizontal: 18, opacity: pressed ? 0.85 : 1 })}>
                <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 14, color: colors.linen }}>Turn on notifications</Text>
              </Pressable>
              {pushNote && <Text style={{ fontFamily: 'Inter-Regular', fontSize: 13, color: colors.fog }}>{pushNote}</Text>}
            </View>
          ) : (
            <View style={{ backgroundColor: colors.cloud, borderRadius: 12, overflow: 'hidden' }}>
              {PUSH_ROWS.map((row, i) => (
                <View key={row.key}>
                  {i > 0 && <View style={{ height: 1, backgroundColor: colors.mist, marginHorizontal: 16 }} />}
                  <SettingRow
                    label={row.label}
                    description={row.key === 'daily' ? `Every morning at ${pushHour}:00` : row.description}
                    value={prefs[row.key] !== false}
                    onToggle={(v) => handleTogglePushCategory(row.key, v)}
                  />
                </View>
              ))}
              <View style={{ height: 1, backgroundColor: colors.mist, marginHorizontal: 16 }} />
              <View style={{ padding: 16, gap: 10 }}>
                <Text style={{ fontFamily: 'Inter-Medium', fontSize: 15, color: colors.night }}>Morning time</Text>
                <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                  {[6, 7, 8, 9, 10, 11].map(h => (
                    <Pressable key={h} onPress={() => handlePushHour(h)} accessibilityRole="button" accessibilityState={{ selected: h === pushHour }}
                      style={{ paddingVertical: 8, paddingHorizontal: 14, borderRadius: 100, borderWidth: 1.5, borderColor: h === pushHour ? colors.night : colors.mist, backgroundColor: h === pushHour ? colors.night : 'transparent' }}>
                      <Text style={{ fontFamily: 'Inter-Medium', fontSize: 14, color: h === pushHour ? colors.linen : colors.night }}>{h}:00</Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            </View>
          )}
        </View>

        {/* Appearance */}
        <View>
          <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 11, color: colors.fog, letterSpacing: 2, textTransform: 'uppercase', marginBottom: 12 }}>
            Appearance
          </Text>
          <View style={{ flexDirection: 'row', backgroundColor: colors.cloud, borderRadius: 12, padding: 4 }}>
            {(['system', 'light', 'dark'] as const).map(opt => (
              <Pressable key={opt} onPress={() => setThemePref(opt)} accessibilityRole="button" accessibilityState={{ selected: themePref === opt }}
                style={{ flex: 1, paddingVertical: 10, borderRadius: 9, alignItems: 'center', backgroundColor: themePref === opt ? colors.surface : 'transparent' }}>
                <Text style={{ fontFamily: themePref === opt ? 'Inter-SemiBold' : 'Inter-Regular', fontSize: 14, color: colors.night }}>
                  {opt === 'system' ? 'Automatic' : opt === 'light' ? 'Light' : 'Dark'}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Privacy */}
        <View>
          <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 11, color: colors.fog, letterSpacing: 2, textTransform: 'uppercase', marginBottom: 12 }}>
            Privacy
          </Text>
          <View style={{ backgroundColor: colors.cloud, borderRadius: 12, overflow: 'hidden' }}>
            <SettingRow
              label="Mood check-ins"
              description="Daily mood and energy for your patterns. Turning this off deletes all check-ins."
              value={user?.privacyConsent?.moodData ?? !!user?.healthDataConsent}
              onToggle={(v) => (v ? updatePrivacy({ moodData: true }) : handleWithdrawConsent())}
            />
            <View style={{ height: 1, backgroundColor: colors.mist, marginHorizontal: 16 }} />
            <SettingRow
              label="Anonymous usage analytics"
              description="Helps us improve Siderea. Never includes your chart, moods or journal."
              value={user?.privacyConsent?.analytics ?? false}
              onToggle={(v) => updatePrivacy({ analytics: v })}
            />
          </View>
        </View>

        {/* Account */}
        <View>
          <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 11, color: colors.fog, letterSpacing: 2, textTransform: 'uppercase', marginBottom: 12 }}>
            Account
          </Text>

          {isGuest ? (
            /* Guest user — prompt to create account */
            <Pressable
              onPress={() => router.push('/account/upgrade' as Href)}
              style={{ backgroundColor: colors.cloud, borderRadius: 12, padding: 20, gap: 8 }}
            >
              <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 11, color: colors.fog, letterSpacing: 2, textTransform: 'uppercase' }}>
                Guest Account
              </Text>
              <Text style={{ fontFamily: 'CormorantGaramond-Medium', fontSize: 20, color: colors.night }}>
                Save your chart & readings
              </Text>
              <Text style={{ fontFamily: 'Inter-Regular', fontSize: 14, color: colors.dusk, lineHeight: 22 }}>
                Create a free account to keep your data across devices and sessions.
              </Text>
              <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 14, color: colors.twilight, marginTop: 4 }}>
                Create Account →
              </Text>
            </Pressable>
          ) : (
            <View style={{ backgroundColor: colors.cloud, borderRadius: 12, overflow: 'hidden' }}>
              <AccountRow label={user?.email ?? ''} dimmed />
              <View style={{ height: 1, backgroundColor: colors.mist, marginHorizontal: 16 }} />
              <AccountRow label="Sign Out" onPress={handleSignOut} />
              <View style={{ height: 1, backgroundColor: colors.mist, marginHorizontal: 16 }} />
              <AccountRow label="Delete Account" onPress={handleDeleteAccount} destructive />
            </View>
          )}
        </View>

        {/* Dev Tools — only visible for @siderea.app emails */}
        {user?.email?.endsWith('@siderea.app') && (
          <DevTools user={user} updateUser={updateUser} />
        )}

        {/* Help & legal */}
        <View>
          <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 11, color: colors.fog, letterSpacing: 2, textTransform: 'uppercase', marginBottom: 12 }}>
            Help & legal
          </Text>
          <View style={{ backgroundColor: colors.cloud, borderRadius: 12, overflow: 'hidden' }}>
            {[
              { label: 'Contact us', onPress: () => router.push('/contact' as Href) },
              { label: 'Privacy Policy', onPress: () => Linking.openURL(config.app.privacyUrl) },
              { label: 'Terms of Use', onPress: () => Linking.openURL(config.app.termsUrl) },
              { label: 'Imprint', onPress: () => Linking.openURL(config.app.imprintUrl) },
            ].map((row, i) => (
              <View key={row.label}>
                {i > 0 && <View style={{ height: 1, backgroundColor: colors.mist, marginHorizontal: 16 }} />}
                <Pressable onPress={row.onPress} accessibilityRole="link" style={({ pressed }) => ({ padding: 16, flexDirection: 'row', justifyContent: 'space-between', opacity: pressed ? 0.7 : 1 })}>
                  <Text style={{ fontFamily: 'Inter-Medium', fontSize: 15, color: colors.night }}>{row.label}</Text>
                  <Text style={{ fontFamily: 'Inter-Regular', fontSize: 15, color: colors.fog }}>→</Text>
                </Pressable>
              </View>
            ))}
          </View>
        </View>

        <View style={{ alignItems: 'center', gap: 4 }}>
          <Text style={{ fontFamily: 'Inter-Regular', fontSize: 12, color: colors.fog }}>
            Siderea · Version {config.app.version}
          </Text>
        </View>
      </ScrollView>

      <PaywallModal visible={showPaywall} onClose={() => setShowPaywall(false)} />
    </SafeAreaView>
  );
}

// ── Dev Tools ─────────────────────────────────────────────────────────────────

function DevTools({
  user,
  updateUser,
}: {
  user: UserProfile;
  updateUser: (patch: Partial<UserProfile>) => void;
}) {
  const [pipelineLog, setPipelineLog] = useState<string[]>([]);
  const [isRunning, setIsRunning] = useState(false);

  async function handleTogglePremium() {
    const newValue = !user.isPremium;
    try {
      // Server-side toggle: requires a verified @siderea.app email (Firestore rules block client writes)
      await httpsCallable<{ isPremium: boolean }, { isPremium: boolean }>(functions, 'devSetPremium')({ isPremium: newValue });
      updateUser({ isPremium: newValue });
    } catch {
      setPipelineLog(l => [...l, 'devSetPremium failed — is your @siderea.app email verified?']);
    }
  }

  async function handleRunPipeline() {
    if (isRunning) return;
    setIsRunning(true);
    const lines: string[] = ['Starting pipeline…'];
    setPipelineLog([...lines]);

    const log = (msg: string) => {
      lines.push(msg);
      setPipelineLog([...lines]);
    };

    // Step 1: generateReading (exercises Anthropic API + Firestore write)
    try {
      log('→ generateReading…');
      const fn = httpsCallable<Record<string, never>, { reading: unknown; source: string }>(
        functions, 'generateReading',
      );
      const result = await fn();
      log(`✓ generateReading: ${result.data.source}`);
    } catch (e: unknown) {
      log(`✗ generateReading: ${e instanceof Error ? e.message : String(e)}`);
    }

    log('Pipeline complete.');
    setIsRunning(false);
  }

  return (
    <View>
      <Text style={{
        fontFamily: 'Inter-SemiBold',
        fontSize: 11,
        color: colors.mars,
        letterSpacing: 2,
        textTransform: 'uppercase',
        marginBottom: 12,
      }}>
        Dev Tools
      </Text>
      <View style={{ backgroundColor: colors.cloud, borderRadius: 12, overflow: 'hidden' }}>

        {/* Toggle Premium */}
        <Pressable
          onPress={handleTogglePremium}
          style={({ pressed }) => ({
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: 16,
            opacity: pressed ? 0.75 : 1,
          })}
        >
          <Text style={{ fontFamily: 'Inter-Medium', fontSize: 15, color: colors.night }}>
            {user.isPremium ? 'Switch to Free' : 'Switch to Premium'}
          </Text>
          <Text style={{
            fontFamily: 'Inter-SemiBold',
            fontSize: 12,
            color: user.isPremium ? colors.twilight : colors.sage,
          }}>
            {user.isPremium ? 'Premium' : 'Free'}
          </Text>
        </Pressable>

        <View style={{ height: 1, backgroundColor: colors.mist, marginHorizontal: 16 }} />

        {/* Run pipeline */}
        <Pressable
          onPress={handleRunPipeline}
          disabled={isRunning}
          style={({ pressed }) => ({
            padding: 16,
            opacity: pressed || isRunning ? 0.6 : 1,
          })}
        >
          <Text style={{ fontFamily: 'Inter-Medium', fontSize: 15, color: isRunning ? colors.fog : colors.night }}>
            {isRunning ? 'Running pipeline…' : 'Run Daily Pipeline'}
          </Text>
        </Pressable>

        {/* Pipeline log */}
        {pipelineLog.length > 0 && (
          <View style={{ paddingHorizontal: 16, paddingBottom: 14, gap: 2 }}>
            {pipelineLog.map((line, i) => (
              <Text
                key={i}
                style={{ fontFamily: 'Inter-Regular', fontSize: 11, color: colors.dusk, lineHeight: 18 }}
              >
                {line}
              </Text>
            ))}
          </View>
        )}
      </View>
    </View>
  );
}

// ── SettingRow ─────────────────────────────────────────────────────────────────

function SettingRow({
  label,
  description,
  value,
  onToggle,
}: {
  label: string;
  description: string;
  value: boolean;
  onToggle: (value: boolean) => void;
}) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', padding: 16 }}>
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: 'Inter-Medium', fontSize: 15, color: colors.night }}>{label}</Text>
        <Text style={{ fontFamily: 'Inter-Regular', fontSize: 12, color: colors.fog, marginTop: 2 }}>{description}</Text>
      </View>
      <Switch
        value={value}
        onValueChange={onToggle}
        trackColor={{ true: colors.sage, false: colors.mist }}
        thumbColor="#FFFFFF"
      />
    </View>
  );
}

function AccountRow({
  label,
  onPress,
  destructive,
  dimmed,
}: {
  label: string;
  onPress?: () => void;
  destructive?: boolean;
  dimmed?: boolean;
}) {
  return (
    <Pressable onPress={onPress} disabled={!onPress} style={{ padding: 16 }}>
      <Text style={{
        fontFamily: 'Inter-Regular',
        fontSize: 15,
        color: destructive ? colors.mars : dimmed ? colors.fog : colors.night,
      }}>
        {label}
      </Text>
    </Pressable>
  );
}
