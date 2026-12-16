import { View, Text, Pressable } from 'react-native';
import { useState } from 'react';
import { Redirect } from 'expo-router';
import { colors } from '../../constants/colors';
import { ShareSheet } from '../../components/share/ShareSheet';
import type { StoryCardData } from '../../components/share/StoryCard';

/** DEV ONLY: preview all share images. /dev/share */
const CARDS: StoryCardData[] = [
  { kind: 'bigthree', sun: 'Capricorn', moon: 'Taurus', rising: 'Leo' },
  { kind: 'soulseason', headline: 'Autumn', phaseLabel: 'Late autumn', purpose: 'Share what you have learned, then let it go.', contrast: 'Outside it’s winter. Inside you, it’s autumn.', progress: 0.65 },
  { kind: 'reading', dateLabel: 'Wednesday, December 16', moonLabel: 'Waning Crescent', headline: 'Softening into what you really need', body: 'There is a quiet, dissolving quality to today.', intention: 'I soften into the truth that rest is also a form of arrival.' },
];

export default function SharePreview() {
  const [open, setOpen] = useState<number | null>(null);
  if (!__DEV__) return <Redirect href="/" />;
  return (
    <View style={{ flex: 1, backgroundColor: colors.linen, padding: 32, gap: 16, justifyContent: 'center' }}>
      {CARDS.map((c, i) => (
        <Pressable key={c.kind} onPress={() => setOpen(i)} style={{ padding: 16, borderRadius: 12, backgroundColor: colors.cloud }}>
          <Text style={{ fontFamily: 'Inter-SemiBold', color: colors.night }}>Open {c.kind}</Text>
        </Pressable>
      ))}
      {open !== null && <ShareSheet visible onClose={() => setOpen(null)} card={CARDS[open]} source="dev" />}
    </View>
  );
}
