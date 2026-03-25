import Svg, { Path } from 'react-native-svg';
import { colors } from '../../constants/colors';

interface Props {
  size?: number;
  color?: string;
}

export function CheckIcon({ size = 24, color = colors.sage }: Props) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M5 12L10 17L19 7"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
