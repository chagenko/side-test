import Svg, { Circle, Line } from 'react-native-svg';

interface Props {
  size?: number;
  color?: string;
}

export function ChartIcon({ size = 24, color = '#2D2A26' }: Props) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx="12" cy="12" r="9.5" stroke={color} strokeWidth={1.75} />
      <Circle cx="12" cy="12" r="4" stroke={color} strokeWidth={1.75} />
      <Line x1="12" y1="2.5" x2="12" y2="8" stroke={color} strokeWidth={1.75} strokeLinecap="round" />
      <Line x1="12" y1="16" x2="12" y2="21.5" stroke={color} strokeWidth={1.75} strokeLinecap="round" />
      <Line x1="2.5" y1="12" x2="8" y2="12" stroke={color} strokeWidth={1.75} strokeLinecap="round" />
      <Line x1="16" y1="12" x2="21.5" y2="12" stroke={color} strokeWidth={1.75} strokeLinecap="round" />
    </Svg>
  );
}
