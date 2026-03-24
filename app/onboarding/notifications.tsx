import { View, Text, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useUserStore } from '../../lib/store/user-store';
import { registerForPushNotifications } from '../../lib/firebase/messaging';
import { setUserProfile } from '../../lib/firebase/firestore';
import { colors } from '../../constants/colors';
import { BellIcon } from '../../components/icons/BellIcon';
import { BackButton } from '../../components/BackButton';

export default function NotificationsScreen() {
  const router = useRouter();
  const { user, updateUser } = useUserStore();

  async function handleEnable() {
    if (!user) return;
    const token = await registerForPushNotifications(user.uid!);
    const update = { notificationsEnabled: !!token, morningNotification: !!token, onboardingComplete: true };
    updateUser(update);
    await setUserProfile(user.uid!, update).catch(() => {});
    router.replace('/(tabs)/today');
  }

  async function handleSkip() {
    if (!user) return;
    const update = { notificationsEnabled: false, onboardingComplete: true };
    updateUser(update);
    await setUserProfile(user.uid!, update).catch(() => {});
    router.replace('/(tabs)/today');
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.linen }}>
      <View style={{ paddingHorizontal: 32, paddingTop: 16 }}>
        <BackButton />
      </View>
      <View style={{ flex: 1, justifyContent: 'center', gap: 28, paddingHorizontal: 32 }}>
        {/* Icon */}
        <View style={{
          width: 80,
          height: 80,
          borderRadius: 40,
          backgroundColor: colors.cloud,
          alignItems: 'center',
          justifyContent: 'center',
        }}>
          <BellIcon size={36} color={colors.night} />
        </View>

        <View style={{ gap: 12 }}>
          <Text style={{ fontSize: 36, color: colors.night, lineHeight: 43 }}>
            Start your day{'\n'}with the sky.
          </Text>
          <Text style={{ fontSize: 15, color: colors.dusk, lineHeight: 25 }}>
            Receive your daily reading each morning at 8:00 AM. No spam, no noise — just your chart.
          </Text>
        </View>

        {/* Notification preview card */}
        <View style={{
          backgroundColor: colors.cloud,
          borderRadius: 16,
          padding: 16,
          gap: 6,
          borderWidth: 1,
          borderColor: colors.mist,
        }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            {/* App icon placeholder */}
            <View style={{
              width: 28,
              height: 28,
              borderRadius: 7,
              backgroundColor: colors.twilight,
              alignItems: 'center',
              justifyContent: 'center',
            }}>
              <Text style={{ fontSize: 12, color: 'white', fontWeight: '600' }}>S</Text>
            </View>
            <Text style={{ fontSize: 13, color: colors.night, fontWeight: '600' }}>Siderea</Text>
            <Text style={{ fontSize: 12, color: colors.fog, marginLeft: 'auto' }}>now</Text>
          </View>
          <Text style={{ fontSize: 14, color: colors.night, fontWeight: '500' }}>
            Your reading for today is ready
          </Text>
          <Text style={{ fontSize: 13, color: colors.dusk }}>
            Mars trine your natal Venus — a day for connection.
          </Text>
        </View>
      </View>

      <View style={{ gap: 12, paddingHorizontal: 32, paddingBottom: 32 }}>
        <Pressable
          onPress={handleEnable}
          style={{ backgroundColor: colors.night, borderRadius: 100, paddingVertical: 16, alignItems: 'center' }}
        >
          <Text style={{ fontSize: 16, color: colors.linen, fontWeight: '600' }}>
            Turn On Notifications
          </Text>
        </Pressable>

        <Pressable onPress={handleSkip} style={{ paddingVertical: 12, alignItems: 'center' }}>
          <Text style={{ fontSize: 15, color: colors.fog }}>Not now</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}
