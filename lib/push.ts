import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { track } from './analytics';
import { useUserStore } from './store/user-store';
import { refreshPushToken } from './firebase/messaging';

/** Only these deep links are followed (mirrors functions/src/push-plan.ts → KIND_URL). */
export const PUSH_ROUTES: Record<string, string> = {
  '/today': '/(tabs)/today',
  '/journal': '/(tabs)/journal',
  '/chart': '/(tabs)/chart',
  '/weekly': '/weekly',
  '/account/upgrade': '/account/upgrade',
};

export function routeForPush(url: unknown): string | null {
  return typeof url === 'string' && PUSH_ROUTES[url] ? PUSH_ROUTES[url] : null;
}

/** Root layout: open the right screen when a push is tapped (also from a cold start). */
export function usePushResponses(): void {
  const router = useRouter();
  const uid = useUserStore(s => s.user?.uid);
  const enabled = useUserStore(s => s.user?.notificationsEnabled);
  const token = useUserStore(s => s.user?.pushToken);
  const handled = useRef<string | null>(null);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const Notifications = require('expo-notifications') as typeof import('expo-notifications');
    const open = (r: import('expo-notifications').NotificationResponse | null) => {
      if (!r) return;
      const id = r.notification.request.identifier;
      if (handled.current === id) return;
      handled.current = id;
      const data = (r.notification.request.content.data ?? {}) as Record<string, unknown>;
      track('push_opened', { kind: String(data.kind ?? 'unknown'), category: String(data.category ?? 'unknown') });
      const route = routeForPush(data.url);
      if (route) setTimeout(() => router.push(route as Href), 50);
    };
    Notifications.getLastNotificationResponseAsync().then(open).catch(() => null);
    const sub = Notifications.addNotificationResponseReceivedListener(open);
    return () => sub.remove();
  }, [router]);

  useEffect(() => {
    if (uid && enabled) refreshPushToken(uid, token).catch(() => null);
  }, [uid, enabled]); // eslint-disable-line react-hooks/exhaustive-deps
}
