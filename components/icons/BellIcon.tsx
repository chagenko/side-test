import Svg, { Path, Circle } from 'react-native-svg';
import { colors } from '../../constants/colors';

interface Props {
  size?: number;
  color?: string;
}

export function BellIcon({ size = 48, color = colors.night }: Props) {
  const s = size;
  return (
    <Svg width={s} height={s} viewBox="0 0 24 24">
      <Path
        d="M12 2C10.3 2 9 3.3 9 5v.6C6.7 6.5 5 8.6 5 11v5l-1.7 1.7C3 18 3.5 19 4.5 19H9c0 1.7 1.3 3 3 3s3-1.3 3-3h4.5c1 0 1.5-1 .8-1.7L19 16v-5c0-2.4-1.7-4.5-4-5.4V5c0-1.7-1.3-3-3-3z"
        fill={color}
        opacity={0.85}
      />
    </Svg>
  );
}
