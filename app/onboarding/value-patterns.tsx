import { View, Text, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter, type Href } from 'expo-router';
import { colors, gradients } from '../../constants/colors';
import { StarIcon } from '../../components/icons/StarIcon';
import { BackButton } from '../../components/BackButton';
import { OnboardingProgress } from '../../components/OnboardingProgress';

export default function ValuePatternsScreen() {
  const router = useRouter();

  return (
    <View style={{ flex: 1, backgroundColor: colors.linen }}>
      {/* Gradient hero top */}
      <LinearGradient
        colors={[gradients.dawn[1], gradients.dawn[0]]} // reversed: amber → twilight
        start={{ x: 0.1, y: 0 }}
        end={{ x: 0.9, y: 1 }}
        style={{ paddingBottom: 40 }}
      >
        <SafeAreaView edges={['top']}>
          <View style={{ paddingHorizontal: 24, paddingTop: 8 }}>
            <BackButton light />
          </View>
          <View style={{ alignItems: 'center', paddingTop: 24, paddingBottom: 8, gap: 20 }}>
            <OnboardingProgress current={2} total={6} light />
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
              <StarIcon size={44} color="white" />
            </View>
            <Text style={{ fontSize: 11, color: 'rgba(255,255,255,0.7)', letterSpacing: 2, textTransform: 'uppercase', fontWeight: '600' }}>
              Self-Knowledge
            </Text>
          </View>
        </SafeAreaView>
      </LinearGradient>

      {/* Content bottom */}
      <View style={{ flex: 1, paddingHorizontal: 32, paddingTop: 32, gap: 16 }}>
        <Text style={{ fontSize: 36, color: colors.night, lineHeight: 43, fontWeight: '300' }}>
          Understand{'\n'}your patterns.
        </Text>
        <Text style={{ fontSize: 15, color: colors.dusk, lineHeight: 25 }}>
          Your natal chart is a map of your inner world — your instincts, your gifts, your recurring themes.
        </Text>
        <Text style={{ fontSize: 15, color: colors.dusk, lineHeight: 25 }}>
          Siderea helps you read that map with kindness and depth, using psychology as much as astrology.
        </Text>
      </View>

      <View style={{ paddingHorizontal: 32, paddingBottom: 32, gap: 12 }}>
        <Pressable
          onPress={() => router.push('/onboarding/privacy' as Href)}
          style={({ pressed }) => ({
            backgroundColor: colors.night,
            borderRadius: 100,
            paddingVertical: 16,
            alignItems: 'center',
            opacity: pressed ? 0.85 : 1,
          })}
        >
          <Text style={{ fontSize: 16, color: colors.linen, fontWeight: '600' }}>
            Create My Chart
          </Text>
        </Pressable>
        <Text style={{ fontSize: 13, color: colors.fog, textAlign: 'center' }}>
          Takes less than 2 minutes
        </Text>
      </View>
    </View>
  );
}
