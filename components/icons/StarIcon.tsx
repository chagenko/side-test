import Svg, { Path } from 'react-native-svg';

interface Props {
  size?: number;
  color?: string;
}

export function StarIcon({ size = 24, color = '#2D2A26' }: Props) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 2L14.09 8.26L20.68 8.63L15.77 12.97L17.36 19.37L12 16.1L6.64 19.37L8.23 12.97L3.32 8.63L9.91 8.26L12 2Z"
        stroke={color}
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
