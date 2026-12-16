import { ScrollView, View, Text, Pressable, Switch, Alert } from 'react-native';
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
import type { UserProfile } from '../../types';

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

  async function handleToggleNotification(
    key: 'morningNotification' | 'eveningNotification' | 'transitAlerts',
    value: boolean,
  ) {
    if (!user) return;
    updateUser({ [key]: value });
    await setUserProfile(user.uid!, { [key]: value });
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
              {config.subscription.currencySymbol}{config.subscription.monthlyPrice}/mo · {config.subscription.trialDays}-day free trial
            </Text>
          </Pressable>
        )}

        {/* Notifications */}
        <View>
          <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 11, color: colors.fog, letterSpacing: 2, textTransform: 'uppercase', marginBottom: 12 }}>
            Notifications
          </Text>
          <View style={{ backgroundColor: colors.cloud, borderRadius: 12, overflow: 'hidden' }}>
            <SettingRow
              label="Morning Reading"
              description="Daily at 8:00 AM"
              value={user?.morningNotification ?? false}
              onToggle={(v) => handleToggleNotification('morningNotification', v)}
            />
            <View style={{ height: 1, backgroundColor: colors.mist, marginHorizontal: 16 }} />
            <SettingRow
              label="Evening Reflection"
              description="Daily at 8:00 PM"
              value={user?.eveningNotification ?? false}
              onToggle={(v) => handleToggleNotification('eveningNotification', v)}
            />
            {user?.isPremium && (
              <>
                <View style={{ height: 1, backgroundColor: colors.mist, marginHorizontal: 16 }} />
                <SettingRow
                  label="Transit Alerts"
                  description="When a major transit approaches"
                  value={user?.transitAlerts ?? false}
                  onToggle={(v) => handleToggleNotification('transitAlerts', v)}
                />
              </>
            )}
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

        {/* Legal */}
        <View style={{ alignItems: 'center', gap: 4 }}>
          <Text style={{ fontFamily: 'Inter-Regular', fontSize: 12, color: colors.fog }}>
            Siderea · Version {config.app.version}
          </Text>
          <Text style={{ fontFamily: 'Inter-Regular', fontSize: 12, color: colors.fog }}>
            {config.app.privacyUrl}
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
        thumbColor={colors.linen}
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
