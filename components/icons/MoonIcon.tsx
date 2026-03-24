import Svg, { Path, Circle } from 'react-native-svg';
import { colors } from '../../constants/colors';

interface Props {
  size?: number;
  color?: string;
  showDot?: boolean;
}

// Crescent moon using the canonical Siderea path (viewport 0 0 40 48)
export function MoonIcon({ size = 48, color = colors.twilight, showDot = false }: Props) {
  return (
    <Svg width={size} height={size} viewBox="0 0 40 48">
      <Path
        d="M28 6C20 8 14 16 14 24C14 32 20 40 28 42C18 39 10 32 10 22C10 12 18 5 28 6Z"
        fill={color}
      />
      {showDot && (
        <Circle cx="30" cy="10" r="2" fill={colors.amber} opacity={0.85} />
      )}
    </Svg>
  );
}
