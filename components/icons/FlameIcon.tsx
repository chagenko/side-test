import Svg, { Path } from 'react-native-svg';
import { colors } from '../../constants/colors';

interface Props {
  size?: number;
  color?: string;
}

export function FlameIcon({ size = 24, color = colors.amber }: Props) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 2C12 2 10 6 10 9C10 9 8 7 8 7C8 7 7 11 9 13.5C9 13.5 8.5 13 8 13C8 13 8 16 11 18C11 18 10.5 17 10.5 16C10.5 16 13 17.5 13 20C13 20 15 18 15 15.5C15 15.5 16 16.5 16 17.5C16 17.5 18 15 17 12C17 12 16 13 15.5 13C15.5 13 17 11 16 8C16 8 14 10 13 10C13 10 14 7 12 2Z"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
