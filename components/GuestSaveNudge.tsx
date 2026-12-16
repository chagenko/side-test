import { View, Text, Pressable, Animated, AccessibilityInfo, AppState } from 'react-native';
import { useEffect, useRef } from 'react';
import { useRouter, type Href } from 'expo-router';
import Svg, { Path } from 'react-native-svg';
import { colors } from '../constants/colors';
import { useGuestNudge } from '../lib/guest-nudge';
import { nudgeCopy } from '../lib/guest-nudge-logic';
import { useJournalStore } from '../lib/store/journal-store';
import { track } from '../lib/analytics';
import { useUserStore } from '../lib/store/user-store';

/** App-wide, dismissible reminder for guests. Sits above the tab bar on every tab. */
export function GuestSaveNudge() {
  const router = useRouter();
  const { visible, load, dismiss, hide, evaluate } = useGuestNudge();
  const streakDays = useUserStore(s => s.user?.streak?.longest ?? 0);
  const entries = useJournalStore(s => s.entries.length);
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    const sub = AppState.addEventListener('change', st => { if (st === 'active') evaluate(false); });
    return () => sub.remove();
  }, [evaluate]);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(reduce => {
      if (visible) track('nudge_shown', { kind: 'guest_save' });
      Animated.timing(anim, { toValue: visible ? 1 : 0, duration: reduce ? 0 : 280, useNativeDriver: true }).start();
    }).catch(() => anim.setValue(visible ? 1 : 0));
  }, [visible, anim]);

  if (!visible) return null;
  const copy = nudgeCopy(entries, streakDays);

  return (
    <Animated.View
      accessibilityLiveRegion="polite"
      style={{
        position: 'absolute', left: 12, right: 12, bottom: 96,
        opacity: anim, transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) }],
      }}
    >
      <View style={{ backgroundColor: colors.night, borderRadius: 18, padding: 16, flexDirection: 'row', gap: 12, alignItems: 'flex-start', shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 16, shadowOffset: { width: 0, height: 6 }, elevation: 8 }}>
        <Svg width={22} height={22} viewBox="0 0 24 24" style={{ marginTop: 2 }}>
          <Path d="M12 3l7 3v5c0 4.5-3 8.2-7 10-4-1.8-7-5.5-7-10V6l7-3z" stroke={colors.amber} strokeWidth={1.8} fill="none" strokeLinejoin="round" />
          <Path d="M8.5 12l2.4 2.4L15.5 9.8" stroke={colors.amber} strokeWidth={1.8} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 15, color: colors.linen }}>{copy.title}</Text>
          <Text style={{ fontFamily: 'Inter-Regular', fontSize: 13, lineHeight: 19, color: colors.linen, opacity: 0.85 }}>{copy.body}</Text>
          <Pressable
            onPress={() => { track('nudge_clicked', { reason: copy.reason }); hide(); router.push('/account/upgrade' as Href); }}
            accessibilityRole="button"
            style={({ pressed }) => ({ alignSelf: 'flex-start', marginTop: 8, backgroundColor: colors.linen, borderRadius: 100, paddingVertical: 9, paddingHorizontal: 16, opacity: pressed ? 0.85 : 1 })}
          >
            <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 14, color: colors.night }}>Create free account</Text>
          </Pressable>
        </View>
        <Pressable onPress={() => { track('nudge_dismissed', { reason: copy.reason }); dismiss(); }} accessibilityRole="button" accessibilityLabel="Not now" hitSlop={12}>
          <Svg width={18} height={18} viewBox="0 0 24 24"><Path d="M6 6l12 12M18 6L6 18" stroke={colors.linen} strokeOpacity={0.7} strokeWidth={2} strokeLinecap="round" /></Svg>
        </Pressable>
      </View>
    </Animated.View>
  );
}
