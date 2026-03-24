import { ScrollView, View, Text, Pressable, Switch, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useState } from 'react';
import { useRouter } from 'expo-router';
import { useUserStore } from '../../lib/store/user-store';
import { signOut, deleteAccount, isGuestUser } from '../../lib/firebase/auth';
import { deleteUserData } from '../../lib/firebase/firestore';
import { setUserProfile } from '../../lib/firebase/firestore';
import { PaywallModal } from '../../components/PaywallModal';
import { colors } from '../../constants/colors';
import { config } from '../../constants/config';

export default function SettingsScreen() {
  const router = useRouter();
  const { user, updateUser } = useUserStore();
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

        {/* Account */}
        <View>
          <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 11, color: colors.fog, letterSpacing: 2, textTransform: 'uppercase', marginBottom: 12 }}>
            Account
          </Text>

          {isGuest ? (
            /* Guest user — prompt to create account */
            <Pressable
              onPress={() => router.push('/onboarding/auth')}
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
