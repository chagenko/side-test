import { View, Text, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter, type Href } from 'expo-router';
import { useEffect } from 'react';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
  withSpring,
  Easing,
} from 'react-native-reanimated';
import { colors, gradients, brand } from '../../constants/colors';
import { MoonIcon } from '../../components/icons/MoonIcon';

export default function WelcomeScreen() {
  const router = useRouter();

  // Animation values
  const logoScale  = useSharedValue(0.6);
  const logoOpacity = useSharedValue(0);
  const wordmarkY  = useSharedValue(20);
  const wordmarkOp = useSharedValue(0);
  const taglineOp  = useSharedValue(0);
  const ctaOp      = useSharedValue(0);

  useEffect(() => {
    // Staggered entrance
    logoOpacity.value = withTiming(1, { duration: 600 });
    logoScale.value   = withSpring(1, { damping: 12, stiffness: 80 });

    wordmarkOp.value = withDelay(400, withTiming(1, { duration: 600 }));
    wordmarkY.value  = withDelay(400, withTiming(0, { duration: 500, easing: Easing.out(Easing.cubic) }));

    taglineOp.value = withDelay(700, withTiming(1, { duration: 500 }));
    ctaOp.value     = withDelay(1000, withTiming(1, { duration: 500 }));
  }, []);

  const logoStyle = useAnimatedStyle(() => ({
    opacity: logoOpacity.value,
    transform: [{ scale: logoScale.value }],
  }));

  const wordmarkStyle = useAnimatedStyle(() => ({
    opacity: wordmarkOp.value,
    transform: [{ translateY: wordmarkY.value }],
  }));

  const taglineStyle = useAnimatedStyle(() => ({ opacity: taglineOp.value }));
  const ctaStyle     = useAnimatedStyle(() => ({ opacity: ctaOp.value }));

  return (
    <LinearGradient
      colors={gradients.dawn}
      start={{ x: 0.15, y: 0 }}
      end={{ x: 0.85, y: 1 }}
      style={{ flex: 1 }}
    >
      <SafeAreaView style={{ flex: 1, padding: 32 }}>
        {/* Logo area */}
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 20 }}>

          <Animated.View style={[logoStyle, {
            width: 88,
            height: 88,
            borderRadius: 44,
            borderWidth: 1.5,
            borderColor: 'rgba(255,255,255,0.45)',
            backgroundColor: 'rgba(255,255,255,0.12)',
            alignItems: 'center',
            justifyContent: 'center',
          }]}>
            <MoonIcon size={48} color="white" showDot />
          </Animated.View>

          <Animated.Text style={[wordmarkStyle, {
            fontSize: 52,
            fontWeight: '300',
            color: 'white',
            letterSpacing: 5,
          }]}>
            Siderea
          </Animated.Text>

          {/* Decorative divider */}
          <Animated.View style={[taglineStyle, { flexDirection: 'row', alignItems: 'center', gap: 10 }]}>
            <View style={{ height: 1, width: 40, backgroundColor: 'rgba(255,255,255,0.3)' }} />
            <Text style={{ fontSize: 10, color: 'rgba(255,255,255,0.45)' }}>✦</Text>
            <View style={{ height: 1, width: 40, backgroundColor: 'rgba(255,255,255,0.3)' }} />
          </Animated.View>

          <Animated.Text style={[taglineStyle, {
            fontSize: 20,
            fontStyle: 'italic',
            fontWeight: '300',
            color: 'rgba(255,255,255,0.85)',
            textAlign: 'center',
            lineHeight: 30,
          }]}>
            Your stars. Your story.
          </Animated.Text>
        </View>

        {/* CTA */}
        <Animated.View style={[ctaStyle, { gap: 12 }]}>
          <Pressable
            onPress={() => router.push('/onboarding/value-daily')}
            style={({ pressed }) => ({
              backgroundColor: 'white',
              borderRadius: 100,
              paddingVertical: 16,
              alignItems: 'center',
              opacity: pressed ? 0.85 : 1,
            })}
          >
            <Text style={{ fontSize: 16, fontWeight: '600', color: brand.night }}>
              Begin
            </Text>
          </Pressable>
          <Text style={{ fontSize: 13, color: 'rgba(255,255,255,0.7)', textAlign: 'center' }}>
            No payment required to start
          </Text>
          <Pressable
            onPress={() => router.push('/onboarding/auth?mode=signin' as Href)}
            accessibilityRole="link"
            style={({ pressed }) => ({ paddingVertical: 8, alignItems: 'center', opacity: pressed ? 0.7 : 1 })}
          >
            <Text style={{ fontFamily: 'Inter-Medium', fontSize: 14, color: 'white' }}>I already have an account</Text>
          </Pressable>
        </Animated.View>
      </SafeAreaView>
    </LinearGradient>
  );
}
