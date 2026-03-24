import { View, Text } from 'react-native';
import Svg, { Circle, Line, Text as SvgText, G } from 'react-native-svg';
import { colors } from '../constants/colors';
import type { NatalChart } from '../types';

interface Props {
  chart: NatalChart;
  isPremium: boolean;
  size?: number;
}

const SIGNS = [
  'Ari', 'Tau', 'Gem', 'Can', 'Leo', 'Vir',
  'Lib', 'Sco', 'Sag', 'Cap', 'Aqu', 'Pis',
];

export function ChartWheel({ chart, isPremium, size = 300 }: Props) {
  const cx = size / 2;
  const cy = size / 2;
  const outerR = size / 2 - 8;
  const innerR = outerR * 0.75;
  const planetR = outerR * 0.88;

  return (
    <View style={{ alignItems: 'center' }}>
      <Svg width={size} height={size}>
        {/* Outer circle */}
        <Circle cx={cx} cy={cy} r={outerR} stroke={colors.mist} strokeWidth={1} fill="none" />

        {/* Inner circle */}
        <Circle cx={cx} cy={cy} r={innerR} stroke={colors.mist} strokeWidth={1} fill={colors.cloud} />

        {/* Sign divisions (30° each) */}
        {Array.from({ length: 12 }).map((_, i) => {
          const angle = (i * 30 - 90) * (Math.PI / 180);
          return (
            <Line
              key={i}
              x1={cx + innerR * Math.cos(angle)}
              y1={cy + innerR * Math.sin(angle)}
              x2={cx + outerR * Math.cos(angle)}
              y2={cy + outerR * Math.sin(angle)}
              stroke={colors.mist}
              strokeWidth={0.5}
            />
          );
        })}

        {/* Sign labels */}
        {SIGNS.map((sign, i) => {
          const angle = ((i * 30 + 15) - 90) * (Math.PI / 180);
          const labelR = (outerR + innerR) / 2;
          return (
            <SvgText
              key={sign}
              x={cx + labelR * Math.cos(angle)}
              y={cy + labelR * Math.sin(angle)}
              fontSize={9}
              fill={colors.fog}
              textAnchor="middle"
              alignmentBaseline="middle"
              fontFamily="Inter-Medium"
            >
              {sign}
            </SvgText>
          );
        })}

        {/* Planets */}
        {chart.positions.slice(0, isPremium ? 10 : 3).map((pos) => {
          const signIndex = SIGNS.findIndex(s =>
            pos.sign.startsWith(s.toLowerCase().slice(0, 3)) ||
            pos.sign.slice(0, 3) === s.toLowerCase()
          );
          const angle = ((signIndex * 30 + pos.degree) - chart.ascendantDegree - 90) * (Math.PI / 180);

          return (
            <G key={pos.planet}>
              <Circle
                cx={cx + planetR * Math.cos(angle)}
                cy={cy + planetR * Math.sin(angle)}
                r={10}
                fill={pos.planet === 'sun' ? colors.amber + '30' : colors.twilight + '20'}
                stroke={pos.planet === 'sun' ? colors.amber : colors.twilight}
                strokeWidth={1}
              />
              <SvgText
                x={cx + planetR * Math.cos(angle)}
                y={cy + planetR * Math.sin(angle)}
                fontSize={7}
                fill={pos.planet === 'sun' ? colors.amber : colors.twilight}
                textAnchor="middle"
                alignmentBaseline="middle"
                fontFamily="Inter-SemiBold"
              >
                {pos.planet.slice(0, 2).toUpperCase()}
              </SvgText>
            </G>
          );
        })}

        {/* Ascendant marker */}
        <Line
          x1={cx}
          y1={cy}
          x2={cx + innerR}
          y2={cy}
          stroke={colors.night}
          strokeWidth={1}
          strokeDasharray="4,3"
        />
      </Svg>

      {!isPremium && (
        <Text style={{ fontFamily: 'Inter-Regular', fontSize: 12, color: colors.fog, marginTop: 8 }}>
          Showing Sun, Moon & Rising · Unlock full chart
        </Text>
      )}
    </View>
  );
}
