import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import Svg, { Path } from 'react-native-svg';
import { colors } from '../constants/colors';

interface Props {
  light?: boolean; // white arrow for dark/gradient backgrounds
}

export function BackButton({ light = false }: Props) {
  const router = useRouter();
  const color = light ? 'rgba(255,255,255,0.85)' : colors.night;
  const bg = light ? 'rgba(255,255,255,0.15)' : colors.cloud;

  return (
    <Pressable
      onPress={() => router.back()}
      hitSlop={12}
      style={({ pressed }) => ({
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: bg,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: pressed ? 0.6 : 1,
      })}
    >
      <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
        <Path
          d="M15 19L8 12L15 5"
          stroke={color}
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    </Pressable>
  );
}
