import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { setUserProfile } from './firestore';
import type { PushPrefs } from '../../types';

if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

export const DEFAULT_PUSH_PREFS: Required<PushPrefs> = { daily: true, rituals: true, sky: true, insights: true, account: true };

/** EAS project id is required for Expo push tokens (run `eas init` once → app.json extra.eas.projectId). */
function projectId(): string | undefined {
  return (Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined)?.eas?.projectId
    ?? (Constants as unknown as { easConfig?: { projectId?: string } }).easConfig?.projectId;
}

async function expoToken(): Promise<string | null> {
  const id = projectId();
  if (!id) {
    if (__DEV__) console.warn('[push] No EAS projectId — run `npx eas init`. Push tokens are disabled.');
    return null;
  }
  const { data } = await Notifications.getExpoPushTokenAsync({ projectId: id });
  return data;
}

/** Asks for permission (after the chart reveal, never on first launch) and stores the token. */
export async function registerForPushNotifications(userId: string): Promise<string | null> {
  if (Platform.OS === 'web') return null;
  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;
  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }
  if (finalStatus !== 'granted') return null;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'Siderea',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 200, 120, 200],
    });
  }

  const token = await expoToken().catch(() => null);
  if (!token) return null;
  await setUserProfile(userId, { pushToken: token, notificationsEnabled: true });
  return token;
}

/** Tokens can change (reinstall, restore). Refresh silently if permission is already granted. */
export async function refreshPushToken(userId: string, current?: string): Promise<void> {
  if (Platform.OS === 'web') return;
  const { status } = await Notifications.getPermissionsAsync();
  if (status !== 'granted') return;
  const token = await expoToken().catch(() => null);
  if (token && token !== current) await setUserProfile(userId, { pushToken: token }).catch(() => null);
}

export async function cancelAllNotifications(): Promise<void> {
  if (Platform.OS === 'web') return;
  await Notifications.cancelAllScheduledNotificationsAsync();
}
