import { View, Text, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { colors, gradients } from '../../constants/colors';
import { SunIcon } from '../../components/icons/SunIcon';
import { BackButton } from '../../components/BackButton';
import { OnboardingProgress } from '../../components/OnboardingProgress';

export default function ValueDailyScreen() {
  const router = useRouter();

  return (
    <View style={{ flex: 1, backgroundColor: colors.linen }}>
      {/* Gradient hero top */}
      <LinearGradient
        colors={gradients.dawn}
        start={{ x: 0.1, y: 0 }}
        end={{ x: 0.9, y: 1 }}
        style={{ paddingBottom: 40 }}
      >
        <SafeAreaView edges={['top']}>
          <View style={{ paddingHorizontal: 24, paddingTop: 8 }}>
            <BackButton light />
          </View>
          <View style={{ alignItems: 'center', paddingTop: 24, paddingBottom: 8, gap: 20 }}>
            <OnboardingProgress current={1} total={6} light />
            <View style={{
              width: 88,
              height: 88,
              borderRadius: 44,
              backgroundColor: 'rgba(255,255,255,0.18)',
              borderWidth: 1.5,
              borderColor: 'rgba(255,255,255,0.4)',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
              <SunIcon size={44} color="white" />
            </View>
            <Text style={{ fontSize: 11, color: 'rgba(255,255,255,0.7)', letterSpacing: 2, textTransform: 'uppercase', fontWeight: '600' }}>
              Daily Guidance
            </Text>
          </View>
        </SafeAreaView>
      </LinearGradient>

      {/* Content bottom */}
      <View style={{ flex: 1, paddingHorizontal: 32, paddingTop: 32, gap: 16 }}>
        <Text style={{ fontSize: 36, color: colors.night, lineHeight: 43, fontWeight: '300' }}>
          Daily clarity,{'\n'}every morning.
        </Text>
        <Text style={{ fontSize: 15, color: colors.dusk, lineHeight: 25 }}>
          Each day, Siderea reads the sky and translates it into practical guidance — tailored to your natal chart, not just your sun sign.
        </Text>
        <Text style={{ fontSize: 15, color: colors.dusk, lineHeight: 25 }}>
          Think of it as a wise friend who knows both astrology and you.
        </Text>
      </View>

      <View style={{ paddingHorizontal: 32, paddingBottom: 32 }}>
        <Pressable
          onPress={() => router.push('/onboarding/value-patterns')}
          style={({ pressed }) => ({
            backgroundColor: colors.night,
            borderRadius: 100,
            paddingVertical: 16,
            alignItems: 'center',
            opacity: pressed ? 0.85 : 1,
          })}
        >
          <Text style={{ fontSize: 16, color: colors.linen, fontWeight: '600' }}>
            Continue
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
