import { View, Text, Pressable, Animated, AccessibilityInfo } from 'react-native';
import { useEffect, useRef } from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter, type Href } from 'expo-router';
import { colors, gradients } from '../constants/colors';
import { useToast } from '../lib/toast';
import { track } from '../lib/analytics';

/** Short, self-closing message above the tab bar (challenge progress, saves). */
export function AppToast() {
  const router = useRouter();
  const { current, hide } = useToast();
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!current) return;
    let reduce = false;
    AccessibilityInfo.isReduceMotionEnabled().then(r => { reduce = r; }).catch(() => null);
    anim.setValue(0);
    Animated.timing(anim, { toValue: 1, duration: 260, useNativeDriver: true }).start();
    const t = setTimeout(() => Animated.timing(anim, { toValue: 0, duration: reduce ? 0 : 220, useNativeDriver: true }).start(() => hide()), 6500);
    return () => clearTimeout(t);
  }, [current?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!current) return null;
  const premium = current.tone === 'premium';
  const Body = (
    <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
      <View style={{ flex: 1, gap: 3 }}>
        <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 15, color: premium ? 'white' : colors.linen }}>{current.title}</Text>
        {current.body ? <Text style={{ fontFamily: 'Inter-Regular', fontSize: 13, lineHeight: 19, color: premium ? 'white' : colors.linen, opacity: 0.88 }}>{current.body}</Text> : null}
      </View>
      {current.cta && (
        <Pressable onPress={() => { track('ui_tap', { screen: 'toast', area: 'toast', element: 'cta' }); hide(); router.push(current.cta!.href as Href); }} accessibilityRole="button"
          style={({ pressed }) => ({ backgroundColor: premium ? 'white' : colors.linen, borderRadius: 100, paddingVertical: 8, paddingHorizontal: 14, opacity: pressed ? 0.85 : 1 })}>
          <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 13, color: premium ? '#2D2A26' : colors.night }}>{current.cta.label}</Text>
        </Pressable>
      )}
    </View>
  );
  return (
    <Animated.View accessibilityLiveRegion="polite" style={{ position: 'absolute', left: 12, right: 12, bottom: 96, opacity: anim, transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }] }}>
      <Pressable onPress={hide} accessibilityHint="Dismiss">
        {premium
          ? <LinearGradient colors={gradients.premium} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: 18, padding: 16 }}>{Body}</LinearGradient>
          : <View style={{ backgroundColor: colors.night, borderRadius: 18, padding: 16 }}>{Body}</View>}
      </Pressable>
    </Animated.View>
  );
}
