import { View, Text } from 'react-native';
import Svg, { Path, Circle, Line, G } from 'react-native-svg';
import { colors, gradients } from '../../constants/colors';
import { LinearGradient } from 'expo-linear-gradient';
import { moonMoodInsight, type MoodPoint } from '../../lib/journal-display';

/** Premium: the user's real mood over the last 30 days with new/full moon markers. Static (no animation). */
export function MoodMoonChart({ points }: { points: MoodPoint[] }) {
  const W = 300, H = 120, P = 12;
  const sorted = [...points].sort((a, b) => a.date.localeCompare(b.date)).slice(-30);
  const x = (i: number) => P + (i * (W - 2 * P)) / Math.max(1, sorted.length - 1);
  const y = (v: number) => H - P - ((v - 1) / 4) * (H - 2 * P);
  const d = sorted.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p.valence).toFixed(1)}`).join(' ');
  const insight = moonMoodInsight(sorted);

  return (
    <View style={{ borderRadius: 20, overflow: 'hidden' }}>
      <LinearGradient colors={gradients.premium} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ padding: 22, gap: 10 }}>
        <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 11, color: 'rgba(255,255,255,0.82)', letterSpacing: 2.5, textTransform: 'uppercase' }}>Your patterns · Mood × Moon</Text>
        <Text style={{ fontFamily: 'CormorantGaramond-Medium', fontSize: 24, color: 'white' }}>Your last {sorted.length} check-ins</Text>
        {sorted.length < 3 ? (
          <Text style={{ fontFamily: 'Inter-Regular', fontSize: 14, lineHeight: 21, color: 'rgba(255,255,255,0.9)' }}>
            Your curve appears after 3 check-ins. Patterns become clearer with every day you add.
          </Text>
        ) : (
          <>
            <Svg width="100%" height={H} viewBox={`0 0 ${W} ${H}`} accessibilityLabel={`Mood over the last ${sorted.length} check-ins`}>
              {[1, 3, 5].map(v => <Line key={v} x1={P} x2={W - P} y1={y(v)} y2={y(v)} stroke="rgba(255,255,255,0.18)" strokeWidth={1} />)}
              {sorted.map((p, i) => (p.phase === 'full' || p.phase === 'new') ? (
                <G key={p.date}>
                  <Line x1={x(i)} x2={x(i)} y1={P} y2={H - P} stroke="rgba(255,255,255,0.25)" strokeDasharray="3 3" />
                  <Circle cx={x(i)} cy={P - 2} r={4} fill={p.phase === 'full' ? 'white' : 'none'} stroke="white" strokeWidth={1.2} />
                </G>
              ) : null)}
              <Path d={d} stroke="white" strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
              {sorted.map((p, i) => <Circle key={`d${p.date}`} cx={x(i)} cy={y(p.valence)} r={2.6} fill="white" />)}
            </Svg>
            <View style={{ flexDirection: 'row', gap: 16 }}>
              <Text style={{ fontFamily: 'Inter-Regular', fontSize: 12, color: 'rgba(255,255,255,0.85)' }}>● Full moon</Text>
              <Text style={{ fontFamily: 'Inter-Regular', fontSize: 12, color: 'rgba(255,255,255,0.85)' }}>○ New moon</Text>
            </View>
            <Text style={{ fontFamily: 'Inter-Regular', fontSize: 14, lineHeight: 21, color: 'white' }}>
              {insight ?? `Keep checking in: a comparison appears once you have 3 check-ins around both full and new moon.`}
            </Text>
          </>
        )}
      </LinearGradient>
    </View>
  );
}
