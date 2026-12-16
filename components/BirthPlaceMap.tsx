import { View, Text, Animated, Easing, AccessibilityInfo, LayoutChangeEvent } from 'react-native';
import { useEffect, useRef, useState } from 'react';
import Svg, { Path, Circle, Line, Rect } from 'react-native-svg';
import { colors } from '../constants/colors';
import { WORLD_LAND, WORLD_BORDERS } from '../lib/geo/world-map';

/**
 * Birth place map in the Siderea palette. Own vector data (Natural Earth, public domain):
 * no map API, no key, no cost, works offline and on web.
 * Shows the world, then settles on a regional view with the pin (crossfade + gentle zoom).
 */
interface Props {
  lat: number | null;
  lon: number | null;
  label?: string;
}

const SPAN = 36;          // degrees of longitude in the regional view (2:1 card → 18° latitude)

function viewBoxFor(lat: number, lon: number): string {
  const x = lon + 180, y = 90 - lat;
  const w = SPAN, h = SPAN / 2;
  const vx = Math.min(Math.max(x - w / 2, -w / 2), 360 - w / 2);
  const vy = Math.min(Math.max(y - h / 2, 0), 180 - h);
  return `${vx} ${vy} ${w} ${h}`;
}

function fmt(lat: number, lon: number): string {
  return `${Math.abs(lat).toFixed(2)}° ${lat >= 0 ? 'N' : 'S'} · ${Math.abs(lon).toFixed(2)}° ${lon >= 0 ? 'E' : 'W'}`;
}

export function BirthPlaceMap({ lat, lon, label }: Props) {
  const [width, setWidth] = useState(0);
  const height = width / 2;
  const region = useRef(new Animated.Value(0)).current;   // 0 = world, 1 = region
  const hasPin = lat != null && lon != null;

  useEffect(() => {
    let cancelled = false;
    AccessibilityInfo.isReduceMotionEnabled().then(reduce => {
      if (cancelled) return;
      region.stopAnimation();
      if (!hasPin) { region.setValue(0); return; }
      if (reduce) { region.setValue(1); return; }
      region.setValue(0);
      Animated.timing(region, { toValue: 1, duration: 900, delay: 150, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
    }).catch(() => region.setValue(hasPin ? 1 : 0));
    return () => { cancelled = true; };
  }, [lat, lon, hasPin, region]);

  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);

  const worldOpacity = region.interpolate({ inputRange: [0, 0.6, 1], outputRange: [1, 0.15, 0] });
  const regionOpacity = region.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, 0.6, 1] });
  const regionScale = region.interpolate({ inputRange: [0, 1], outputRange: [0.86, 1] });

  const x = hasPin ? lon! + 180 : 0, y = hasPin ? 90 - lat! : 0;

  return (
    <View
      onLayout={onLayout}
      style={{ borderRadius: 16, overflow: 'hidden', backgroundColor: colors.cloud, borderWidth: 1, borderColor: colors.mist, aspectRatio: 2 }}
      accessibilityLabel={hasPin && label ? `Map showing ${label}` : 'World map'}
    >
      {width > 0 && (
        <>
          <Animated.View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, opacity: worldOpacity }}>
            <Svg width={width} height={height} viewBox="0 0 360 180">
              <Rect x={0} y={0} width={360} height={180} fill={colors.cloud} />
              <Path d={WORLD_LAND} fill={colors.mist} />
              {hasPin && <Circle cx={x} cy={y} r={2.2} fill={colors.amber} />}
            </Svg>
          </Animated.View>

          {hasPin && (
            <Animated.View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, opacity: regionOpacity, transform: [{ scale: regionScale }] }}>
              <Svg width={width} height={height} viewBox={viewBoxFor(lat!, lon!)}>
                <Rect x={-400} y={-200} width={1200} height={600} fill={colors.cloud} />
                <Path d={WORLD_LAND} fill={colors.mist} />
                <Path d={WORLD_BORDERS} fill="none" stroke={colors.linen} strokeWidth={SPAN / 500} />
                {/* Crosshair through the exact point */}
                <Line x1={x} y1={-200} x2={x} y2={400} stroke={colors.fog} strokeWidth={SPAN / 900} opacity={0.5} />
                <Line x1={-400} y1={y} x2={800} y2={y} stroke={colors.fog} strokeWidth={SPAN / 900} opacity={0.5} />
                <Circle cx={x} cy={y} r={SPAN / 34} fill={colors.amber} opacity={0.18} />
                <Circle cx={x} cy={y} r={SPAN / 70} fill="none" stroke={colors.amber} strokeWidth={SPAN / 600} />
                <Circle cx={x} cy={y} r={SPAN / 200} fill={colors.amber} />
              </Svg>
            </Animated.View>
          )}

          {hasPin && label && (
            <View style={{ position: 'absolute', left: 14, bottom: 12, right: 14 }} pointerEvents="none">
              <Text numberOfLines={1} style={{ fontFamily: 'CormorantGaramond-Medium', fontSize: 20, color: colors.night }}>{label}</Text>
              <Text style={{ fontFamily: 'Inter-Regular', fontSize: 12, color: colors.dusk }}>{fmt(lat!, lon!)}</Text>
            </View>
          )}
        </>
      )}
    </View>
  );
}
