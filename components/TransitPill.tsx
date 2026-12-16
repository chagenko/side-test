import { Pressable, Text, View } from 'react-native';
import { colors } from '../constants/colors';
import type { Transit } from '../types';

const HARMONIOUS = ['trine', 'sextile'];
const TENSE      = ['square', 'opposition'];

const ASPECT_SYMBOLS: Record<string, string> = {
  conjunction: '☌',
  sextile:     '⚹',
  square:      '□',
  trine:       '△',
  opposition:  '☍',
};

function dotColor(transit: Transit): string {
  if (HARMONIOUS.includes(transit.aspectType)) return colors.sage;
  if (TENSE.includes(transit.aspectType))      return colors.amber;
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

export function TransitPill({ transit, isPremium: _isPremium, onPress }: Props) {
  const color  = dotColor(transit);
  const symbol = ASPECT_SYMBOLS[transit.aspectType] ?? transit.aspectType;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingVertical: 7,
        paddingHorizontal: 12,
        borderRadius: 100,
        backgroundColor: colors.surface,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.06,
        shadowRadius: 4,
        elevation: 2,
        opacity: pressed ? 0.8 : 1,
      })}
    >
      {/* Colored significance dot */}
      <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: color }} />

      {/* Planet · symbol · planet */}
      <Text style={{ fontFamily: 'Inter-Medium', fontSize: 13, color: colors.night }}>
        {capitalize(transit.transitingPlanet)} {symbol} {capitalize(transit.natalPlanet)}
      </Text>

      {/* Tappable chevron */}
      <Text style={{ fontFamily: 'Inter-Regular', fontSize: 13, color: colors.fog, marginLeft: 2 }}>
        ›
      </Text>
    </Pressable>
  );
}
