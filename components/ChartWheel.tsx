import { View, Text, Pressable, useWindowDimensions } from 'react-native';
import { useResolvedScheme } from '../lib/theme';
import { useMemo } from 'react';
import Svg, { Circle, Line, Path, G, Text as SvgText } from 'react-native-svg';
import { colors } from '../constants/colors';
import { layoutWheel, type WheelPalette } from '../lib/chart/wheel-layout';
import { SIGN_GLYPHS, PLANET_GLYPHS, LOCK_GLYPH } from '../lib/chart/glyphs';
import type { NatalChart } from '../types';

/**
 * "Classic Editorial" natal chart wheel.
 * Geometry lives in lib/chart/wheel-layout.ts (pure, previewable); this file only renders.
 * - Ascendant at 9 o'clock, MC up, custom line glyphs (no Unicode → no iOS emoji)
 * - Collision-free planets with leader lines to their exact degree
 * - Free tier: Sun, Moon, Ascendant; other planets as quiet silhouettes, no aspects
 */

const LIGHT: WheelPalette = {
  linen: colors.linen, cloud: colors.cloud, mist: colors.mist, fog: colors.fog, dusk: colors.dusk,
  night: colors.night, twilight: colors.twilight, amber: colors.amber, sage: colors.sage,
};
const DARK: WheelPalette = {
  linen: '#1A1816', cloud: '#252220', mist: '#4A4540', fog: colors.fog, dusk: colors.mist,
  night: '#F5F2EE', twilight: '#B9AEC6', amber: colors.amber, sage: '#9AAA9C',
};

function glyphPath(id: string): string {
  if (id === 'lock') return LOCK_GLYPH;
  const [kind, name] = id.split(':');
  return (kind === 'sign' ? SIGN_GLYPHS[name] : PLANET_GLYPHS[name]) ?? '';
}

const FONT: Record<number, string> = { 400: 'Inter-Regular', 500: 'Inter-Medium', 600: 'Inter-SemiBold' };

interface ChartWheelProps {
  chart: NatalChart;
  isPremium: boolean;
  size?: number;
  onUnlock?: () => void;
  onPlanetPress?: (planet: string) => void;
  /** Teased reveal for guests: Moon and the angles stay hidden until the chart is saved. */
  accountLocked?: boolean;
}

export function ChartWheel({ chart, isPremium, size, onUnlock, onPlanetPress, accountLocked = false }: ChartWheelProps) {
  const { width } = useWindowDimensions();
  const scheme = useResolvedScheme();
  const s = size ?? Math.min(420, width - 32);
  const palette = scheme === 'dark' ? DARK : LIGHT;

  const prims = useMemo(() => layoutWheel({
    positions: (chart.positions ?? []).map(p => ({ planet: p.planet, sign: p.sign, degree: p.degree })),
    houses: accountLocked ? [] : (chart.houses ?? []).map(h => ({ sign: h.sign, degree: h.degree })),
    // Locked: neutral orientation (0° Aries on the left) so the Rising sign can't be read off the wheel
    ascendant: accountLocked ? { sign: 'aries', degree: 0 } : { sign: chart.ascendant, degree: chart.ascendantDegree },
    midheaven: accountLocked ? null : chart.midheaven ? { sign: chart.midheaven, degree: chart.midheavenDegree } : null,
    size: s,
    isPremium,
    palette,
    hiddenPlanets: accountLocked ? ['moon'] : [],
    hideAngles: accountLocked,
  }), [chart, isPremium, s, palette, accountLocked]);

  return (
    <View style={{ alignItems: 'center' }} accessibilityLabel={accountLocked ? 'Natal chart. Moon and Rising are hidden until you save your chart.' : `Natal chart. Rising sign ${chart.ascendant}.`}>
      <Svg width={s} height={s} viewBox={`0 0 ${s} ${s}`}>
        {prims.map((p, i) => {
          switch (p.k) {
            case 'circle':
              return <Circle key={i} cx={p.cx} cy={p.cy} r={p.r} fill={p.fill ?? 'none'} stroke={p.stroke ?? 'none'} strokeWidth={p.sw ?? 0} opacity={p.opacity ?? 1} />;
            case 'line':
              return <Line key={i} x1={p.x1} y1={p.y1} x2={p.x2} y2={p.y2} stroke={p.stroke} strokeWidth={p.sw} opacity={p.opacity ?? 1} strokeDasharray={p.dash} strokeLinecap="round" />;
            case 'poly':
              return <Path key={i} d={p.d} fill={p.fill} stroke={p.stroke} strokeWidth={p.sw} />;
            case 'glyph': {
              const k = p.size / 24;
              return (
                <G key={i} transform={`translate(${p.x - p.size / 2} ${p.y - p.size / 2}) scale(${k})`} opacity={p.opacity ?? 1}>
                  <Path d={glyphPath(p.glyph)} fill="none" stroke={p.color} strokeWidth={p.sw / k} strokeLinecap="round" strokeLinejoin="round" />
                </G>
              );
            }
            case 'text':
              return (
                <SvgText key={i} x={p.x} y={p.y} fontSize={p.size} fill={p.color} fontFamily={FONT[p.weight]}
                  textAnchor="middle" alignmentBaseline="central">
                  {p.text}
                </SvgText>
              );
            case 'hit': {
              const onPress = p.id === 'unlock' ? onUnlock : onPlanetPress ? () => onPlanetPress(p.id) : undefined;
              if (!onPress) return null;
              return <Circle key={i} cx={p.x} cy={p.y} r={p.r} fill={palette.linen} opacity={0.01} onPress={onPress} />;
            }
            default:
              return null;
          }
        })}
      </Svg>

      {!isPremium && onUnlock && (
        <Pressable onPress={onUnlock} accessibilityRole="button" style={{ marginTop: 10, paddingVertical: 6 }}>
          <Text style={{ fontFamily: 'Inter-Medium', fontSize: 13, color: colors.twilight }}>
            Showing Sun, Moon and Rising · See all planets →
          </Text>
        </Pressable>
      )}
    </View>
  );
}
