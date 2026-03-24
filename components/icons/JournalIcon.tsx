import Svg, { Path, Line } from 'react-native-svg';

interface Props {
  size?: number;
  color?: string;
}

export function JournalIcon({ size = 24, color = '#2D2A26' }: Props) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M4 4.5C4 3.67 4.67 3 5.5 3H18C18.55 3 19 3.45 19 4V20C19 20.55 18.55 21 18 21H5.5C4.67 21 4 20.33 4 19.5V4.5Z"
        stroke={color}
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Line x1="4" y1="18" x2="19" y2="18" stroke={color} strokeWidth={1.75} strokeLinecap="round" />
      <Line x1="8" y1="7" x2="15" y2="7" stroke={color} strokeWidth={1.75} strokeLinecap="round" />
      <Line x1="8" y1="11" x2="15" y2="11" stroke={color} strokeWidth={1.75} strokeLinecap="round" />
      <Line x1="8" y1="15" x2="12" y2="15" stroke={color} strokeWidth={1.75} strokeLinecap="round" />
    </Svg>
  );
}
