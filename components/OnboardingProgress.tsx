import { View } from 'react-native';
import { colors } from '../constants/colors';

interface Props {
  current: number;  // 1-based
  total: number;
  light?: boolean;  // white dots for gradient backgrounds
}

export function OnboardingProgress({ current, total, light = false }: Props) {
  const activeColor   = light ? 'rgba(255,255,255,0.9)' : colors.night;
  const inactiveColor = light ? 'rgba(255,255,255,0.3)' : colors.mist;

  return (
    <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
      {Array.from({ length: total }).map((_, i) => (
        <View
          key={i}
          style={{
            height: 4,
            width: i < current ? 20 : 8,
            borderRadius: 2,
            backgroundColor: i < current ? activeColor : inactiveColor,
          }}
        />
      ))}
    </View>
  );
}
