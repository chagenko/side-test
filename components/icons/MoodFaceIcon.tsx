import Svg, { Circle, Path } from 'react-native-svg';
import { colors } from '../../constants/colors';

export type MoodType = 'calm' | 'happy' | 'neutral' | 'sad' | 'frustrated';

interface Props {
  mood: MoodType;
  size?: number;
  active?: boolean;
}

const MOOD_COLORS: Record<MoodType, string> = {
  calm:       colors.twilight,
  happy:      colors.sage,
  neutral:    colors.fog,
  sad:        colors.dusk,
  frustrated: colors.amber,
};

export function MoodFaceIcon({ mood, size = 32, active = false }: Props) {
  const color = active ? MOOD_COLORS[mood] : colors.mist;
  const strokeW = 2;

  return (
    <Svg width={size} height={size} viewBox="0 0 32 32" fill="none">
      {/* Face circle */}
      <Circle cx={16} cy={16} r={13} stroke={color} strokeWidth={strokeW} />
      {/* Eyes */}
      <Circle cx={12} cy={13} r={1.5} fill={color} />
      <Circle cx={20} cy={13} r={1.5} fill={color} />
      {/* Mouth */}
      {mood === 'happy' && (
        <Path d="M11 18C11 18 13 21 16 21C19 21 21 18 21 18" stroke={color} strokeWidth={strokeW} strokeLinecap="round" />
      )}
      {mood === 'calm' && (
        <Path d="M12 19.5C12 19.5 13.5 21 16 21C18.5 21 20 19.5 20 19.5" stroke={color} strokeWidth={strokeW} strokeLinecap="round" />
      )}
      {mood === 'neutral' && (
        <Path d="M11.5 19.5H20.5" stroke={color} strokeWidth={strokeW} strokeLinecap="round" />
      )}
      {mood === 'sad' && (
        <Path d="M11 21C11 21 13 18 16 18C19 18 21 21 21 21" stroke={color} strokeWidth={strokeW} strokeLinecap="round" />
      )}
      {mood === 'frustrated' && (
        <>
          <Path d="M11 21C11 21 13 18.5 16 18.5C19 18.5 21 21 21 21" stroke={color} strokeWidth={strokeW} strokeLinecap="round" />
          <Path d="M10.5 11L13.5 12.5" stroke={color} strokeWidth={strokeW} strokeLinecap="round" />
          <Path d="M21.5 11L18.5 12.5" stroke={color} strokeWidth={strokeW} strokeLinecap="round" />
        </>
      )}
    </Svg>
  );
}
