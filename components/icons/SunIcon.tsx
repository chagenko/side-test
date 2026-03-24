import Svg, { Circle, Line } from 'react-native-svg';
import { colors } from '../../constants/colors';

interface Props {
  size?: number;
  color?: string;
}

export function SunIcon({ size = 48, color = colors.amber }: Props) {
  const cx = size / 2;
  const cy = size / 2;
  const coreR = size * 0.22;
  const rayCount = 8;

  return (
    <Svg width={size} height={size}>
      <Circle cx={cx} cy={cy} r={coreR} fill={color} />
      {Array.from({ length: rayCount }).map((_, i) => {
        const angle = (i * (360 / rayCount) - 90) * (Math.PI / 180);
        const inner = coreR + size * 0.07;
        const outer = coreR + size * 0.18;
        return (
          <Line
            key={i}
            x1={cx + inner * Math.cos(angle)}
            y1={cy + inner * Math.sin(angle)}
            x2={cx + outer * Math.cos(angle)}
            y2={cy + outer * Math.sin(angle)}
            stroke={color}
            strokeWidth={1.5}
            strokeLinecap="round"
          />
        );
      })}
    </Svg>
  );
}
