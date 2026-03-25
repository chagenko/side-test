import Svg, { Path } from 'react-native-svg';
import { colors } from '../../constants/colors';

interface Props {
  size?: number;
  color?: string;
}

// Four-pointed star (✦) — used in place of sparkle/star emoji
export function SparkleIcon({ size = 24, color = colors.amber }: Props) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 2L13.5 10.5L22 12L13.5 13.5L12 22L10.5 13.5L2 12L10.5 10.5Z"
        fill={color}
      />
    </Svg>
  );
}
