import { View, Text, Pressable, TextInput, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useState } from 'react';
import { useRouter } from 'expo-router';
import { useUserStore } from '../../lib/store/user-store';
import { colors } from '../../constants/colors';
import { OnboardingProgress } from '../../components/OnboardingProgress';
import { BackButton } from '../../components/BackButton';
import type { UserIntent } from '../../types';

const INTENTS: { key: UserIntent; label: string }[] = [
  { key: 'self-discovery',  label: 'Self-discovery'   },
  { key: 'relationships',   label: 'Relationships'    },
  { key: 'career',          label: 'Career & purpose' },
  { key: 'mental-health',   label: 'Mental wellbeing' },
  { key: 'spirituality',    label: 'Spirituality'     },
  { key: 'curiosity',       label: 'Pure curiosity'   },
];

export default function IntentScreen() {
  const router = useRouter();
  const { updateUser } = useUserStore();
  const [selected, setSelected] = useState<UserIntent[]>([]);
  const [refCode, setRefCode] = useState('');

  function toggleIntent(intent: UserIntent) {
    setSelected(prev =>
      prev.includes(intent) ? prev.filter(i => i !== intent) : [...prev, intent],
    );
  }

  function handleContinue() {
    updateUser({
      intents: selected.length > 0 ? selected : undefined,
      referralCode: refCode.trim() ? refCode.trim().toLowerCase() : undefined,
    });
    router.push('/onboarding/auth');
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.linen }}>
      <ScrollView
        contentContainerStyle={{ padding: 32, gap: 24 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Header row */}
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <BackButton />
          <View style={{ flex: 1, alignItems: 'center', marginRight: 40 }}>
            <OnboardingProgress current={7} total={7} />
          </View>
        </View>

        <View style={{ gap: 8 }}>
          <Text style={{ fontSize: 11, color: colors.fog, letterSpacing: 2, textTransform: 'uppercase', fontWeight: '600' }}>
            Your Intention
          </Text>
          <Text style={{ fontSize: 36, color: colors.night, lineHeight: 43 }}>
            What brings{'\n'}you here?
          </Text>
          <Text style={{ fontSize: 15, color: colors.dusk, lineHeight: 25 }}>
            Select all that resonate. This shapes your readings.
          </Text>
        </View>

        {/* Intent pills */}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {INTENTS.map(({ key, label }) => {
            const isSelected = selected.includes(key);
            return (
              <Pressable
                key={key}
                onPress={() => toggleIntent(key)}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 8,
                  paddingVertical: 12,
                  paddingHorizontal: 18,
                  borderRadius: 100,
                  borderWidth: 1.5,
                  borderColor: isSelected ? colors.night : colors.mist,
                  backgroundColor: isSelected ? colors.night : 'transparent',
                }}
              >
                {isSelected && (
                  <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: colors.linen }} />
                )}
                <Text style={{
                  fontSize: 14,
                  fontWeight: '500',
                  color: isSelected ? colors.linen : colors.dusk,
                }}>
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Referral code */}
        <View style={{ gap: 8 }}>
          <Text style={{ fontSize: 11, color: colors.fog, letterSpacing: 2, textTransform: 'uppercase', fontWeight: '600' }}>
            Referral Code (optional)
          </Text>
          <TextInput
            value={refCode}
            onChangeText={setRefCode}
            placeholder="e.g. stellarpath"
            placeholderTextColor={colors.fog}
            autoCapitalize="none"
            autoCorrect={false}
            style={{
              backgroundColor: colors.cloud,
              borderRadius: 12,
              padding: 14,
              fontSize: 15,
              color: colors.night,
            }}
          />
        </View>

        <Pressable
          onPress={handleContinue}
          style={{ backgroundColor: colors.night, borderRadius: 100, paddingVertical: 16, alignItems: 'center' }}
        >
          <Text style={{ fontSize: 16, color: colors.linen, fontWeight: '600' }}>
            {selected.length > 0 ? 'Create My Chart' : 'Skip & Continue'}
          </Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}
