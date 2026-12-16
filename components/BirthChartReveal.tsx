import { View, Text } from 'react-native';
import { useEffect, useRef } from 'react';
import Svg, { Circle, G, Path } from 'react-native-svg';
import Animated, {
  Easing, cancelAnimation, useAnimatedProps, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { SIGN_GLYPHS } from '../lib/chart/glyphs';
import { SIGN_ORDER } from '../lib/chart/wheel-layout';

/**
 * "Your Birth Chart" reveal (≈ 2.8 s, runs once):
 * star → rings draw outward → zodiac + title + card → warm light scans the ring →
 * stops on the real Sun, Moon and Rising signs (rows highlight in sync) → still.
 * Signs come from real data (props). If Moon/Rising are still being calculated the scan
 * keeps orbiting gently (max ~4 s) and reveals as soon as they arrive.
 * Reduce Motion: final state with a short fade only.
 */

const S = 264;
const C = S / 2;
const RINGS = [44, 74, 96, 124];
const R_GLYPH = 110;
const R_ORBIT = 124;
const WARM = '#F6DDBE';
const LINE = 'rgba(255,255,255,0.42)';
const STAR = 'M0 -11 C1.2 -2.2 2.2 -1.2 11 0 C2.2 1.2 1.2 2.2 0 11 C-1.2 2.2 -2.2 1.2 -11 0 C-2.2 -1.2 -1.2 -2.2 0 -11 Z';

const ACircle = Animated.createAnimatedComponent(Circle);
const AG = Animated.createAnimatedComponent(G);

/** Screen angle (deg, math CCW) of a sign's centre: Aries left, counter-clockwise. */
function signAngle(index: number): number {
  return 180 + index * 30 + 15;
}

function xy(angleDeg: number, r: number) {
  'worklet';
  const a = (angleDeg * Math.PI) / 180;
  return { x: C + r * Math.cos(a), y: C - r * Math.sin(a) };
}

function signIndex(name: string | null | undefined): number {
  if (!name) return -1;
  return SIGN_ORDER.indexOf(name.toLowerCase());
}

const wait = (ms: number) => new Promise<void>(res => setTimeout(res, ms));

interface Props {
  sun: string;                 // e.g. "Capricorn"
  moon: string | null;         // null while calculating, '' if unknown/failed
  rising: string | null;       // null while calculating, '' if unknown (no birth time)
  /** Teased reveal: only the Sun is shown; Moon + Rising stay hidden until the chart is saved. */
  locked?: boolean;
}

function Ring({ r, progress }: { r: number; progress: SharedValue<number> }) {
  const circ = 2 * Math.PI * r;
  const props = useAnimatedProps(() => ({ strokeDashoffset: circ * (1 - progress.value), opacity: Math.min(1, progress.value * 1.6) }));
  return <ACircle cx={C} cy={C} r={r} stroke={LINE} strokeWidth={r === R_ORBIT ? 1 : 0.8} fill="none" strokeDasharray={`${circ} ${circ}`} animatedProps={props} transform={`rotate(-90 ${C} ${C})`} />;
}

function SignGlyph({ i, appear, dot, dotOn, accent }: { i: number; appear: SharedValue<number>; dot: SharedValue<number>; dotOn: SharedValue<number>; accent: SharedValue<number> }) {
  const ang = signAngle(i);            // plain number, captured by the worklets below
  const p = xy(ang, R_GLYPH);
  const size = 15;
  const k = size / 24;
  const base = useAnimatedProps(() => {
    const d = Math.abs((((dot.value - ang) % 360) + 540) % 360 - 180);
    const flash = Math.max(0, 1 - d / 16) * dotOn.value;
    return { opacity: Math.min(1, appear.value * (0.62 + flash * 0.38)) * (1 - accent.value * 0.9) };
  });
  const warm = useAnimatedProps(() => ({ opacity: accent.value * appear.value }));
  const halo = useAnimatedProps(() => ({ opacity: accent.value * 0.22 }));
  const t = `translate(${p.x - size / 2} ${p.y - size / 2}) scale(${k})`;
  return (
    <G>
      <ACircle cx={p.x} cy={p.y} r={13} fill={WARM} animatedProps={halo} />
      <AG transform={t} animatedProps={base}>
        <Path d={SIGN_GLYPHS[SIGN_ORDER[i]]} stroke="white" strokeWidth={1.6 / k} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </AG>
      <AG transform={t} animatedProps={warm}>
        <Path d={SIGN_GLYPHS[SIGN_ORDER[i]]} stroke={WARM} strokeWidth={1.9 / k} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </AG>
    </G>
  );
}

const LOCK = 'M4 7V5a4 4 0 1 1 8 0v2h.5A1.5 1.5 0 0 1 14 8.5v5A1.5 1.5 0 0 1 12.5 15h-9A1.5 1.5 0 0 1 2 13.5v-5A1.5 1.5 0 0 1 3.5 7H4Zm1.5 0h5V5a2.5 2.5 0 0 0-5 0v2Z';

function HiddenValue() {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }} accessible accessibilityLabel="Hidden until you save your chart">
      <View style={{ flexDirection: 'row', gap: 4 }}>
        {[22, 14, 18].map((w, i) => <View key={i} style={{ width: w, height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.32)' }} />)}
      </View>
      <Svg width={14} height={16} viewBox="0 0 16 16"><Path d={LOCK} fill="rgba(255,255,255,0.8)" fillRule="evenodd" /></Svg>
    </View>
  );
}

function Row({ label, value, icon, highlight, first, hidden }: { label: string; value: string; icon: string; highlight: SharedValue<number>; first: boolean; hidden?: boolean }) {
  const style = useAnimatedStyle(() => ({ backgroundColor: `rgba(255,255,255,${0.14 * highlight.value})` }));
  return (
    <Animated.View style={[{ flexDirection: 'row', alignItems: 'center', paddingVertical: 14, paddingHorizontal: 20, borderTopWidth: first ? 0 : 1, borderTopColor: 'rgba(255,255,255,0.1)' }, style]}>
      <Text style={{ fontSize: 16, color: 'rgba(255,255,255,0.55)', width: 28 }}>{icon}</Text>
      <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 11, color: 'rgba(255,255,255,0.62)', letterSpacing: 2, textTransform: 'uppercase', flex: 1 }}>{label}</Text>
      {hidden ? <HiddenValue /> : <Text style={{ fontFamily: 'Inter-Regular', fontSize: 18, color: 'white' }}>{value}</Text>}
    </Animated.View>
  );
}

export function BirthChartReveal({ sun, moon, rising, locked = false }: Props) {
  const reduce = useReducedMotion();
  const star = useSharedValue(0);
  const starRest = useSharedValue(0);
  const rings = [useSharedValue(0), useSharedValue(0), useSharedValue(0), useSharedValue(0)];
  const appear = useSharedValue(0);
  const content = useSharedValue(0);
  const dot = useSharedValue(0);
  const dotOn = useSharedValue(0);
  const accents = Array.from({ length: 12 }, () => useSharedValue(0)); // eslint-disable-line react-hooks/rules-of-hooks
  const rows = [useSharedValue(0), useSharedValue(0), useSharedValue(0)];
  const fade = useSharedValue(reduce ? 0 : 1);

  const latest = useRef({ moon, rising, locked });
  latest.current = { moon, rising, locked };
  const scanDone = useRef(false);
  const started = useRef(false);

  const sunI = signIndex(sun);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    let cancelled = false;
    const ease = Easing.out(Easing.cubic);

    if (reduce) {
      star.value = 1; starRest.value = 1; rings.forEach(r => { r.value = 1; }); appear.value = 1; content.value = 1;
      fade.value = withTiming(1, { duration: 300 });
      return;
    }

    (async () => {
      // 1 · star 0.0–0.3 s
      star.value = withTiming(1, { duration: 300, easing: ease });
      await wait(300);
      // 2 · rings 0.3–0.8 s, staggered; star settles
      starRest.value = withTiming(1, { duration: 500, easing: ease });
      rings.forEach((r, i) => { r.value = withDelay(i * 70, withTiming(1, { duration: 290, easing: ease })); });
      await wait(500);
      // 3 · zodiac, title, card 0.8–1.3 s
      appear.value = withTiming(1, { duration: 300, easing: ease });
      content.value = withDelay(150, withTiming(1, { duration: 350, easing: ease }));
      await wait(500);
      if (cancelled) return;

      // 4 · scan 1.3–2.0 s: start far from the Sun, sweep past several signs, land on the Sun
      const target = sunI >= 0 ? signAngle(sunI) : 195;
      dot.value = target - 300;
      dotOn.value = withTiming(1, { duration: 120 });
      dot.value = withTiming(target, { duration: 700, easing: Easing.inOut(Easing.cubic) });
      await wait(700);

      // Waiting for Moon/Rising? keep a calm orbit until data arrives (max ~4 s)
      let waited = 0;
      while (!latest.current.locked && latest.current.moon === null && waited < 4000 && !cancelled) {
        dot.value = withTiming(dot.value + 60, { duration: 500, easing: Easing.linear });
        await wait(500);
        waited += 500;
      }
      if (cancelled) return;
      if (waited > 0) { dot.value = withTiming(target + Math.ceil((dot.value - target) / 360) * 360, { duration: 450, easing: Easing.inOut(Easing.cubic) }); await wait(450); }

      // 5 · reveal 2.0–2.6 s: Sun → Moon → Rising, rows in sync
      const stops = (latest.current.locked
        ? [{ i: sunI, row: 0 }]
        : [
          { i: sunI, row: 0 },
          { i: signIndex(latest.current.moon), row: 1 },
          { i: signIndex(latest.current.rising), row: 2 },
        ]).filter(s => s.i >= 0);

      for (let k = 0; k < stops.length; k++) {
        const s = stops[k];
        if (k > 0) {
          const from = dot.value;
          const delta = ((((signAngle(s.i) - from) % 360) + 540) % 360) - 180; // shortest arc
          dot.value = withTiming(from + delta, { duration: 130, easing: Easing.inOut(Easing.quad) });
          await wait(130);
        }
        accents[s.i].value = withTiming(1, { duration: 160 });
        rows.forEach((r, j) => { r.value = withTiming(j === s.row ? 1 : 0, { duration: 140 }); });
        await wait(170);
      }

      // Teased: the light drifts on towards the hidden part of the chart, then rests
      if (latest.current.locked) {
        dot.value = withTiming(dot.value + 140, { duration: 900, easing: Easing.inOut(Easing.cubic) });
        rows[1].value = withTiming(0.6, { duration: 300 });
        await wait(600);
        rows[2].value = withTiming(0.6, { duration: 300 });
        await wait(300);
      }

      // 6 · settle: light fades, rows back to normal, accents stay quietly
      dotOn.value = withTiming(0, { duration: 400 });
      rows.forEach(r => { r.value = withTiming(0, { duration: 300 }); });
      scanDone.current = true;
    })();

    return () => {
      cancelled = true;
      [star, starRest, appear, content, dot, dotOn, ...rings, ...rows, ...accents].forEach(v => cancelAnimation(v));
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Reduce Motion: accents appear without scan once data is known
  useEffect(() => {
    if (!reduce) return;
    (locked ? [sunI] : [sunI, signIndex(moon), signIndex(rising)]).forEach(i => { if (i >= 0) accents[i].value = 1; });
  }, [reduce, sunI, moon, rising, locked]); // eslint-disable-line react-hooks/exhaustive-deps

  // Unlocked after saving: Moon and Rising light up one after the other
  const wasLocked = useRef(locked);
  useEffect(() => {
    if (!wasLocked.current || locked) return;
    wasLocked.current = false;
    const items = [{ i: signIndex(moon), row: 1 }, { i: signIndex(rising), row: 2 }];
    items.forEach((it, k) => {
      if (it.i >= 0) accents[it.i].value = withDelay(k * 450, withTiming(1, { duration: 300 }));
      rows[it.row].value = withDelay(k * 450, withTiming(1, { duration: 200 }));
      rows[it.row].value = withDelay(k * 450 + 700, withTiming(0, { duration: 400 }));
    });
  }, [locked, moon, rising]); // eslint-disable-line react-hooks/exhaustive-deps

  const starStyle = useAnimatedStyle(() => ({
    opacity: star.value * (1 - 0.25 * starRest.value),
    transform: [{ scale: 0.35 + 0.65 * star.value - 0.2 * starRest.value }],
  }));
  const dotProps = useAnimatedProps(() => { const p = xy(dot.value, R_ORBIT); return { cx: p.x, cy: p.y, opacity: dotOn.value }; });
  const tail1 = useAnimatedProps(() => { const p = xy(dot.value - 5, R_ORBIT); return { cx: p.x, cy: p.y, opacity: dotOn.value * 0.35 }; });
  const tail2 = useAnimatedProps(() => { const p = xy(dot.value - 10, R_ORBIT); return { cx: p.x, cy: p.y, opacity: dotOn.value * 0.15 }; });
  const glowProps = useAnimatedProps(() => { const p = xy(dot.value, R_ORBIT); return { cx: p.x, cy: p.y, opacity: dotOn.value * 0.25 }; });
  const contentStyle = useAnimatedStyle(() => ({ opacity: content.value, transform: [{ translateY: (1 - content.value) * 6 }] }));
  const rootStyle = useAnimatedStyle(() => ({ opacity: fade.value }));

  const moonText = moon === null ? '…' : moon || '—';
  const risingText = rising === null ? '…' : rising || 'Unknown';

  return (
    <Animated.View style={[{ alignItems: 'center', gap: 28, width: '100%' }, rootStyle]}>
      <View style={{ width: S, height: S }}>
      <Svg width={S} height={S} viewBox={`0 0 ${S} ${S}`} accessibilityLabel={locked ? `Your birth chart. Sun ${sun}. Moon and Rising are hidden until you save your chart.` : `Your birth chart. Sun ${sun}, Moon ${moonText}, Rising ${risingText}.`}>
        {RINGS.map((r, i) => <Ring key={r} r={r} progress={rings[i]} />)}
        {SIGN_ORDER.map((_, i) => <SignGlyph key={i} i={i} appear={appear} dot={dot} dotOn={dotOn} accent={accents[i]} />)}
        <ACircle r={9} fill={WARM} animatedProps={glowProps} />
        <ACircle r={1.8} fill={WARM} animatedProps={tail2} />
        <ACircle r={2.2} fill={WARM} animatedProps={tail1} />
        <ACircle r={3} fill="white" animatedProps={dotProps} />
      </Svg>
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: C - 14, top: C - 14, width: 28, height: 28 }, starStyle]}>
        <Svg width={28} height={28} viewBox="-14 -14 28 28"><Path d={STAR} fill="white" /></Svg>
      </Animated.View>
      </View>

      <Animated.View style={[{ gap: 16, alignItems: 'center', width: '100%' }, contentStyle]}>
        <Text style={{ fontFamily: 'CormorantGaramond-Regular', fontSize: 30, color: 'white', letterSpacing: 0.5 }}>Your Birth Chart</Text>
        <View style={{ width: '100%', backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: 16, overflow: 'hidden' }}>
          <Row label="Sun" value={sun} icon="☉" highlight={rows[0]} first />
          <Row label="Moon" value={moonText} icon="☽" highlight={rows[1]} first={false} hidden={locked} />
          <Row label="Rising" value={risingText} icon="↑" highlight={rows[2]} first={false} hidden={locked} />
        </View>
      </Animated.View>
    </Animated.View>
  );
}
