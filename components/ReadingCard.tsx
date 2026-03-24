import { View, Text, Pressable } from 'react-native';
import { colors } from '../constants/colors';
import type { ReadingContent } from '../types';

interface Props {
  reading: ReadingContent;
  isPremium: boolean;
}

export function ReadingCard({ reading, isPremium }: Props) {
  return (
    <View style={{ backgroundColor: colors.cloud, borderRadius: 12, padding: 20, gap: 16 }}>
      {/* Premium badge */}
      {isPremium && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: colors.twilight }} />
          <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 10, color: colors.twilight, letterSpacing: 2, textTransform: 'uppercase' }}>
            Personal Reading
          </Text>
        </View>
      )}

      {/* Headline */}
      <Text style={{ fontFamily: 'CormorantGaramond-Medium', fontSize: 26, color: colors.night, lineHeight: 34 }}>
        {reading.headline}
      </Text>

      {/* Energy */}
      <View>
        <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 10, color: colors.fog, letterSpacing: 2, textTransform: 'uppercase', marginBottom: 6 }}>
          Energy
        </Text>
        <Text style={{ fontFamily: 'Inter-Regular', fontSize: 15, color: colors.dusk, lineHeight: 25 }}>
          {reading.energy}
        </Text>
      </View>

      {/* Focus */}
      <View>
        <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 10, color: colors.fog, letterSpacing: 2, textTransform: 'uppercase', marginBottom: 6 }}>
          Focus
        </Text>
        <Text style={{ fontFamily: 'Inter-Regular', fontSize: 15, color: colors.dusk, lineHeight: 25 }}>
          {reading.focus}
        </Text>
      </View>

      {/* Do This / Avoid This */}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1, backgroundColor: colors.sage + '18', borderRadius: 8, padding: 12, gap: 4 }}>
          <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 9, color: colors.sage, letterSpacing: 2, textTransform: 'uppercase' }}>
            Embrace
          </Text>
          <Text style={{ fontFamily: 'Inter-Regular', fontSize: 13, color: colors.night, lineHeight: 20 }}>
            {reading.doThis.replace(/^Embrace\s*/i, '')}
          </Text>
        </View>
        <View style={{ flex: 1, backgroundColor: colors.amber + '18', borderRadius: 8, padding: 12, gap: 4 }}>
          <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 9, color: colors.amber, letterSpacing: 2, textTransform: 'uppercase' }}>
            Release
          </Text>
          <Text style={{ fontFamily: 'Inter-Regular', fontSize: 13, color: colors.night, lineHeight: 20 }}>
            {reading.avoidThis.replace(/^Release\s*/i, '')}
          </Text>
        </View>
      </View>

      {/* Intention */}
      <View style={{ borderTopWidth: 1, borderTopColor: colors.mist, paddingTop: 14 }}>
        <Text style={{ fontFamily: 'CormorantGaramond-Italic', fontSize: 18, color: colors.night, lineHeight: 26, textAlign: 'center' }}>
          "{reading.intention}"
        </Text>
      </View>
    </View>
  );
}
