import { Pressable, Text, View } from 'react-native';
import { useState } from 'react';
import { colors } from '../constants/colors';
import type { Transit } from '../types';

const HARMONIOUS_ASPECTS = ['trine', 'sextile'];
const TENSE_ASPECTS = ['square', 'opposition'];

function pillColor(transit: Transit): string {
  if (HARMONIOUS_ASPECTS.includes(transit.aspectType)) return colors.sage;
  if (TENSE_ASPECTS.includes(transit.aspectType)) return colors.amber;
  return colors.fog;
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

interface Props {
  transit: Transit;
  isPremium: boolean;
  onPress?: () => void;
}

export function TransitPill({ transit, isPremium, onPress }: Props) {
  const color = pillColor(transit);

  return (
    <Pressable
      onPress={isPremium ? onPress : undefined}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingVertical: 6,
        paddingHorizontal: 12,
        borderRadius: 100,
        backgroundColor: color + '18',
        borderWidth: 1,
        borderColor: color + '40',
      }}
    >
      <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: color }} />
      <Text style={{ fontFamily: 'Inter-Medium', fontSize: 12, color: colors.night }}>
        {capitalize(transit.transitingPlanet)} {transit.aspectType} {capitalize(transit.natalPlanet)}
      </Text>
    </Pressable>
  );
}
