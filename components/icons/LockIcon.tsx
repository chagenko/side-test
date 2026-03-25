import Svg, { Path, Rect } from 'react-native-svg';
import { colors } from '../../constants/colors';

interface Props {
  size?: number;
  color?: string;
}

export function LockIcon({ size = 24, color = colors.fog }: Props) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {/* Shackle */}
      <Path
        d="M8 11V7a4 4 0 0 1 8 0v4"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Body */}
      <Rect
        x="4"
        y="11"
        width="16"
        height="12"
        rx="3"
        stroke={color}
        strokeWidth={2}
        fill="none"
      />
      {/* Keyhole dot */}
      <Path
        d="M12 16v2"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
      />
    </Svg>
  );
}
