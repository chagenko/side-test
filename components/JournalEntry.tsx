import { View, Text, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { useJournalStore } from '../lib/store/journal-store';
import { colors } from '../constants/colors';

interface Props {
  isPremium: boolean;
}

export function JournalEntry({ isPremium }: Props) {
  const router = useRouter();
  const { activePrompt } = useJournalStore();

  return (
    <Pressable
      onPress={() => router.push('/(tabs)/journal')}
      style={{ backgroundColor: colors.cloud, borderRadius: 12, padding: 16, gap: 10 }}
    >
      <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 11, color: colors.fog, letterSpacing: 2, textTransform: 'uppercase' }}>
        Journal Prompt
      </Text>

      {activePrompt ? (
        <Text style={{ fontFamily: 'CormorantGaramond-Italic', fontSize: 18, color: colors.night, lineHeight: 26 }}>
          {activePrompt}
        </Text>
      ) : (
        <Text style={{ fontFamily: 'CormorantGaramond-Italic', fontSize: 18, color: colors.fog, lineHeight: 26 }}>
          What are you ready to let go of today?
        </Text>
      )}

      <Text style={{ fontFamily: 'Inter-Medium', fontSize: 13, color: colors.twilight }}>
        Write a reflection →
      </Text>
    </Pressable>
  );
}
