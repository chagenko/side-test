import { View, Text, Pressable } from 'react-native';
import { useState } from 'react';
import { colors } from '../constants/colors';
import type { PlanetPosition } from '../types';

const PLANET_GLYPHS: Record<string, string> = {
  sun:     '☉',
  moon:    '☽',
  mercury: '☿',
  venus:   '♀',
  mars:    '♂',
  jupiter: '♃',
  saturn:  '♄',
  uranus:  '⛢',
  neptune: '♆',
  pluto:   '♇',
};

const PLANET_DESCRIPTIONS: Record<string, string> = {
  sun:     'Your core identity, ego, and life purpose.',
  moon:    'Your emotional nature, instincts, and inner world.',
  mercury: 'How you think, communicate, and process information.',
  venus:   'What you love, value, and find beautiful.',
  mars:    'Your drive, ambition, anger, and sexual energy.',
  jupiter: 'Where you find expansion, luck, and philosophy.',
  saturn:  'Where you face responsibility, limitation, and growth.',
  uranus:  'Where you seek freedom, innovation, and disruption.',
  neptune: 'Where you dream, idealize, and dissolve boundaries.',
  pluto:   'Where you experience transformation, power, and rebirth.',
};

interface Props {
  position: PlanetPosition;
  isPremium: boolean;
}

export function PlanetCard({ position, isPremium }: Props) {
  const [expanded, setExpanded] = useState(false);
  const isLocked = !isPremium && !['sun', 'moon'].includes(position.planet);

  return (
    <Pressable
      onPress={() => !isLocked && setExpanded(e => !e)}
      style={{
        backgroundColor: colors.cloud,
        borderRadius: 12,
        padding: 16,
        opacity: isLocked ? 0.5 : 1,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        {/* Glyph */}
        <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.linen, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontSize: 20, color: position.planet === 'sun' ? colors.amber : colors.twilight }}>
            {PLANET_GLYPHS[position.planet]}
          </Text>
        </View>

        {/* Info */}
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 11, color: colors.fog, letterSpacing: 2, textTransform: 'uppercase' }}>
            {position.planet}
          </Text>
          <Text style={{ fontFamily: 'CormorantGaramond-Medium', fontSize: 18, color: colors.night }}>
            {position.sign.charAt(0).toUpperCase() + position.sign.slice(1)}
            {position.retrograde ? ' ℞' : ''}
          </Text>
        </View>

        {/* Degree + house */}
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={{ fontFamily: 'Inter-Regular', fontSize: 13, color: colors.dusk }}>
            {position.degree.toFixed(1)}°
          </Text>
          {position.house && (
            <Text style={{ fontFamily: 'Inter-Regular', fontSize: 11, color: colors.fog }}>
              House {position.house}
            </Text>
          )}
        </View>
      </View>

      {/* Expanded description */}
      {expanded && (
        <View style={{ marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.mist }}>
          <Text style={{ fontFamily: 'Inter-Regular', fontSize: 14, color: colors.dusk, lineHeight: 22 }}>
            {PLANET_DESCRIPTIONS[position.planet]}
          </Text>
        </View>
      )}
    </Pressable>
  );
}
