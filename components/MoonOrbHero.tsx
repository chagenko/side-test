import { View, useWindowDimensions } from 'react-native';
import { useEffect } from 'react';
import Svg, { Circle, Ellipse, Path, Defs, RadialGradient, Stop, ClipPath, G } from 'react-native-svg';
import Animated, { Easing, useAnimatedProps, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import type { MoonPhase } from '../types';

/**
 * Home hero "Celestial Orb" (≈ 1.8 s, once): moon fades in → first orbit draws →
 * second tilted orbit draws (overlapping) → 3 markers glide a short arc → light sweeps
 * the lit limb → still. Moon shading follows today's real phase + illumination.
 * Reduce Motion: final state with a short fade.
 */

const AEllipse = Animated.createAnimatedComponent(Ellipse);
const ACircle = Animated.createAnimatedComponent(Circle);
const APath = Animated.createAnimatedComponent(Path);

const ORBIT = '#B8946E';          // muted amber/taupe
const MARKER = '#C4956A';
const ease = Easing.out(Easing.cubic);

function ellipseLength(rx: number, ry: number) {
  const h = ((rx - ry) ** 2) / ((rx + ry) ** 2);
  return Math.PI * (rx + ry) * (1 + (3 * h) / (10 + Math.sqrt(4 - 3 * h)));
}

/** Lit area of the moon disc (northern-hemisphere view). */
function litPath(cx: number, cy: number, r: number, illumination: number, waxing: boolean): string {
  const k = Math.min(1, Math.max(0, illumination));
  const rx = Math.abs(1 - 2 * k) * r;
  const top = `${cx} ${cy - r}`, bottom = `${cx} ${cy + r}`;
  const limbSweep = waxing ? 1 : 0;                 // lit limb on the right while waxing
  const termSweep = (k > 0.5) === waxing ? 1 : 0;   // gibbous bulges into the dark side
  return `M ${top} A ${r} ${r} 0 0 ${limbSweep} ${bottom} A ${rx} ${r} 0 0 ${termSweep} ${top} Z`;
}

interface Props {
  phase: MoonPhase;
  illumination: number;   // 0–1
}

export function MoonOrbHero({ phase, illumination }: Props) {
  const { width: screenW } = useWindowDimensions();
  const W = Math.min(screenW - 40, 420);
  const H = Math.round(W * 0.5);
  const cx = W / 2, cy = H / 2;
  const R = Math.min(48, W * 0.13);
  const o1 = { rx: W * 0.42, ry: H * 0.2, rot: -7 };
  const o2 = { rx: W * 0.38, ry: H * 0.27, rot: 13 };
  const len1 = ellipseLength(o1.rx, o1.ry), len2 = ellipseLength(o2.rx, o2.ry);
  const waxing = ['new', 'waxingCrescent', 'firstQuarter', 'waxingGibbous'].includes(phase);

  const reduce = useReducedMotion();
  const moon = useSharedValue(reduce ? 1 : 0);
  const orbit1 = useSharedValue(reduce ? 1 : 0);
  const orbit2 = useSharedValue(reduce ? 1 : 0);
  const glide = useSharedValue(reduce ? 1 : 0);
  const shimmer = useSharedValue(reduce ? 1 : 0);
  const fade = useSharedValue(reduce ? 0 : 1);

  useEffect(() => {
    if (reduce) { fade.value = withTiming(1, { duration: 300 }); return; }
    moon.value = withTiming(1, { duration: 250, easing: ease });
    orbit1.value = withDelay(250, withTiming(1, { duration: 550, easing: ease }));
    orbit2.value = withDelay(550, withTiming(1, { duration: 500, easing: ease }));
    glide.value = withDelay(900, withTiming(1, { duration: 550, easing: ease }));
    shimmer.value = withDelay(1300, withTiming(1, { duration: 500, easing: Easing.inOut(Easing.quad) }));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const moonStyle = useAnimatedStyle(() => ({ opacity: moon.value, transform: [{ scale: 0.92 + 0.08 * moon.value }] }));
  const rootStyle = useAnimatedStyle(() => ({ opacity: fade.value }));
  const o1Props = useAnimatedProps(() => ({ strokeDashoffset: len1 * (1 - orbit1.value), opacity: Math.min(1, orbit1.value * 3) }));
  const o2Props = useAnimatedProps(() => ({ strokeDashoffset: -len2 * (1 - orbit2.value), opacity: Math.min(1, orbit2.value * 3) }));
  const startMarker = useAnimatedProps(() => ({ opacity: orbit1.value > 0 && orbit1.value < 1 ? 1 : 0 }));

  // Markers: point on a rotated ellipse, gliding a short arc (no full orbit)
  function useMarker(o: { rx: number; ry: number; rot: number }, t0: number, dt: number, visibleAfter: { value: number }) {
    return useAnimatedProps(() => {
      const t = t0 + dt * glide.value;
      const ex = o.rx * Math.cos(t), ey = o.ry * Math.sin(t);
      const a = (o.rot * Math.PI) / 180;
      return {
        cx: cx + ex * Math.cos(a) - ey * Math.sin(a),
        cy: cy + ex * Math.sin(a) + ey * Math.cos(a),
        opacity: visibleAfter.value >= 1 ? Math.min(1, 0.4 + glide.value) : 0,
      };
    });
  }
  const m1 = useMarker(o1, -0.55, 0.3, orbit1);
  const m2 = useMarker(o1, 2.75, 0.28, orbit1);
  const m3 = useMarker(o2, 0.35, -0.32, orbit2);

  // Light sweep along the lit limb
  const limbLen = Math.PI * R;
  const limb = `M ${cx} ${cy - R} A ${R} ${R} 0 0 ${waxing ? 1 : 0} ${cx} ${cy + R}`;
  const shimmerProps = useAnimatedProps(() => ({
    strokeDashoffset: limbLen * (1 - shimmer.value) - 0.0001,
    opacity: shimmer.value > 0 && shimmer.value < 1 ? Math.sin(shimmer.value * Math.PI) * 0.9 : 0,
  }));

  const lit = litPath(cx, cy, R, illumination, waxing);
  const ellipseTransform = (rot: number) => `rotate(${rot} ${cx} ${cy})`;

  return (
    <Animated.View style={[{ alignItems: 'center', height: H }, rootStyle]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {/* Orbits + markers (behind the orb) */}
      <Svg width={W} height={H} style={{ position: 'absolute' }}>
        <AEllipse cx={cx} cy={cy} rx={o1.rx} ry={o1.ry} transform={ellipseTransform(o1.rot + 180)} stroke={ORBIT} strokeWidth={1} fill="none" strokeDasharray={`${len1} ${len1}`} animatedProps={o1Props} />
        <AEllipse cx={cx} cy={cy} rx={o2.rx} ry={o2.ry} transform={ellipseTransform(o2.rot)} stroke={ORBIT} strokeWidth={0.9} fill="none" strokeDasharray={`${len2} ${len2}`} animatedProps={o2Props} opacity={0.8} />
        <ACircle cx={cx - o1.rx * Math.cos((o1.rot * Math.PI) / 180)} cy={cy - o1.rx * Math.sin((o1.rot * Math.PI) / 180)} r={2.6} fill={MARKER} animatedProps={startMarker} />
        <ACircle r={3} fill={MARKER} animatedProps={m1} />
        <ACircle r={2.4} fill={MARKER} animatedProps={m2} />
        <ACircle r={2.6} fill={MARKER} animatedProps={m3} />
      </Svg>

      {/* The orb, in front */}
      <Animated.View style={[{ position: 'absolute', width: W, height: H }, moonStyle]}>
        <Svg width={W} height={H}>
          <Defs>
            <RadialGradient id="moonLit" cx="42%" cy="38%" r="70%">
              <Stop offset="0" stopColor="#F8F1E4" />
              <Stop offset="0.7" stopColor="#EADFCB" />
              <Stop offset="1" stopColor="#DCCDB4" />
            </RadialGradient>
            <ClipPath id="disc"><Circle cx={cx} cy={cy} r={R} /></ClipPath>
          </Defs>
          <Circle cx={cx} cy={cy} r={R} fill="#BBAE9B" />
          <Path d={lit} fill="url(#moonLit)" />
          <G clipPath="url(#disc)" opacity={0.1}>
            {[[-0.35, -0.2, 0.16], [0.25, 0.1, 0.22], [-0.05, 0.42, 0.12], [0.42, -0.38, 0.1], [-0.5, 0.3, 0.09], [0.05, -0.5, 0.08]].map(([dx, dy, rr], i) => (
              <Circle key={i} cx={cx + dx * R} cy={cy + dy * R} r={rr * R} fill="#8A7A66" />
            ))}
          </G>
          <Circle cx={cx} cy={cy} r={R} fill="none" stroke="rgba(120,100,80,0.18)" strokeWidth={0.8} />
          <APath d={limb} stroke="#FFF8EA" strokeWidth={2.2} fill="none" strokeLinecap="round" strokeDasharray={`${limbLen * 0.28} ${limbLen}`} animatedProps={shimmerProps} />
        </Svg>
      </Animated.View>
    </Animated.View>
  );
}
