import { forwardRef } from 'react';
import { View, Text } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, G, Path } from 'react-native-svg';
import { brand } from '../../constants/colors';
import { SIGN_GLYPHS } from '../../lib/chart/glyphs';

/**
 * 9:16 story image (Instagram/TikTok/WhatsApp status). Laid out at 360×640 pt and captured
 * at device pixel ratio (≈1080×1920 on 3× phones). Fixed brand palette — never follows dark mode.
 * Privacy: shows signs / season / reading text only — never birth date, time or place.
 */
export type StoryCardData =
  | { kind: 'bigthree'; sun: string; moon: string; rising: string }
  | { kind: 'soulseason'; headline: string; phaseLabel: string; purpose: string; contrast: string; progress: number }
  | { kind: 'reading'; dateLabel: string; moonLabel?: string; headline: string; body: string; intention?: string };

export const STORY_W = 360;
export const STORY_H = 640;

const WARM = '#F6DDBE';
const SOFT = 'rgba(255,255,255,';

function Seal({ glyph }: { glyph?: string }) {
  const S = 220, C = S / 2;
  const ticks = Array.from({ length: 72 }, (_, i) => i * 5);
  return (
    <Svg width={S} height={S} viewBox={`0 0 ${S} ${S}`}>
      <Circle cx={C} cy={C} r={104} stroke={`${SOFT}0.45)`} strokeWidth={1} fill="none" />
      <Circle cx={C} cy={C} r={96} stroke={`${SOFT}0.2)`} strokeWidth={0.8} fill="none" />
      {ticks.map(a => {
        const rad = (a * Math.PI) / 180, long = a % 30 === 0;
        const r1 = 96, r2 = long ? 88 : 92;
        return <Path key={a} d={`M${C + r1 * Math.cos(rad)} ${C + r1 * Math.sin(rad)}L${C + r2 * Math.cos(rad)} ${C + r2 * Math.sin(rad)}`} stroke={`${SOFT}${long ? 0.5 : 0.25})`} strokeWidth={long ? 1 : 0.7} />;
      })}
      <Circle cx={C} cy={C} r={70} stroke={`${SOFT}0.18)`} strokeWidth={0.8} fill="none" />
      <Circle cx={C} cy={C} r={58} fill={`${SOFT}0.08)`} />
      {glyph && SIGN_GLYPHS[glyph] ? (
        <G transform={`translate(${C - 30} ${C - 30}) scale(2.5)`}>
          <Path d={SIGN_GLYPHS[glyph]} stroke={WARM} strokeWidth={1.4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </G>
      ) : null}
      <Circle cx={C + 104} cy={C} r={3} fill={WARM} />
    </Svg>
  );
}

function Footer() {
  return (
    <View style={{ alignItems: 'center', gap: 4 }}>
      <Text style={{ fontFamily: 'CormorantGaramond-Medium', fontSize: 22, color: 'white', letterSpacing: 3 }}>siderea</Text>
      <Text style={{ fontFamily: 'Inter-Regular', fontSize: 11, color: `${SOFT}0.7)`, letterSpacing: 1 }}>What does your sky say? · siderea.app</Text>
    </View>
  );
}

function Eyebrow({ children }: { children: string }) {
  return <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 11, color: `${SOFT}0.75)`, letterSpacing: 3, textTransform: 'uppercase', textAlign: 'center' }}>{children}</Text>;
}

function BigThree({ sun, moon, rising }: { sun: string; moon: string; rising: string }) {
  const rows = [
    { icon: '☉', label: 'Sun', value: sun },
    { icon: '☽', label: 'Moon', value: moon },
    { icon: '↑', label: 'Rising', value: rising },
  ].filter(r => r.value);
  return (
    <View style={{ alignItems: 'center', gap: 22, width: '100%' }}>
      <Eyebrow>My Big Three</Eyebrow>
      <Seal glyph={sun.toLowerCase()} />
      <View style={{ width: '100%', borderRadius: 18, backgroundColor: `${SOFT}0.1)`, borderWidth: 1, borderColor: `${SOFT}0.16)` }}>
        {rows.map((r, i) => (
          <View key={r.label} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 14, paddingHorizontal: 20, borderTopWidth: i ? 1 : 0, borderTopColor: `${SOFT}0.12)` }}>
            <Text style={{ fontSize: 17, color: WARM, width: 28 }}>{r.icon}</Text>
            <Text style={{ flex: 1, fontFamily: 'Inter-SemiBold', fontSize: 11, color: `${SOFT}0.7)`, letterSpacing: 2, textTransform: 'uppercase' }}>{r.label}</Text>
            <Text style={{ fontFamily: 'CormorantGaramond-Medium', fontSize: 26, color: 'white' }}>{r.value}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

function SoulSeason({ headline, phaseLabel, purpose, contrast, progress }: Extract<StoryCardData, { kind: 'soulseason' }>) {
  return (
    <View style={{ alignItems: 'center', gap: 18, width: '100%' }}>
      <Eyebrow>My Soul Season</Eyebrow>
      <Text style={{ fontFamily: 'CormorantGaramond-Regular', fontSize: 76, lineHeight: 82, color: 'white', textAlign: 'center' }}>{headline}</Text>
      <Text style={{ fontFamily: 'Inter-Medium', fontSize: 14, color: WARM, textAlign: 'center' }}>{phaseLabel}</Text>
      <View style={{ width: '86%', height: 18, justifyContent: 'center', marginTop: 6 }}>
        <View style={{ flexDirection: 'row', gap: 3, height: 6 }}>
          {[0, 1, 2, 3].map(i => <View key={i} style={{ flex: 1, borderRadius: 3, backgroundColor: Math.floor(progress * 4) === i ? WARM : `${SOFT}0.25)` }} />)}
        </View>
        <View style={{ position: 'absolute', left: `${Math.max(0, Math.min(1, progress)) * 100}%`, marginLeft: -7, width: 14, height: 14, borderRadius: 7, backgroundColor: 'white' }} />
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', width: '86%' }}>
        {['Spring', 'Summer', 'Autumn', 'Winter'].map(s => <Text key={s} style={{ fontFamily: 'Inter-Regular', fontSize: 10, color: `${SOFT}0.65)` }}>{s}</Text>)}
      </View>
      <Text style={{ fontFamily: 'CormorantGaramond-Medium', fontSize: 27, lineHeight: 34, color: 'white', textAlign: 'center', marginTop: 16, paddingHorizontal: 6 }}>{purpose}</Text>
      <Text style={{ fontFamily: 'Inter-Regular', fontSize: 13, color: `${SOFT}0.75)`, textAlign: 'center' }}>{contrast}</Text>
    </View>
  );
}

function Reading({ dateLabel, moonLabel, headline, body, intention }: Extract<StoryCardData, { kind: 'reading' }>) {
  return (
    <View style={{ gap: 20, width: '100%' }}>
      <Eyebrow>{moonLabel ? `${dateLabel}  ·  ${moonLabel}` : dateLabel}</Eyebrow>
      <Text style={{ fontFamily: 'CormorantGaramond-Medium', fontSize: 38, lineHeight: 46, color: 'white', textAlign: 'center' }}>{headline}</Text>
      <View style={{ height: 1, backgroundColor: `${SOFT}0.2)`, marginHorizontal: 40 }} />
      <Text style={{ fontFamily: 'Inter-Regular', fontSize: 16, lineHeight: 26, color: `${SOFT}0.88)`, textAlign: 'center' }} numberOfLines={6}>{body}</Text>
      {intention ? <Text style={{ fontFamily: 'CormorantGaramond-Italic', fontSize: 21, lineHeight: 29, color: WARM, textAlign: 'center' }}>“{intention}”</Text> : null}
    </View>
  );
}

export const StoryCard = forwardRef<View, { data: StoryCardData }>(function StoryCard({ data }, ref) {
  const grad = data.kind === 'soulseason' ? (['#5E5568', '#8B7E9B', '#C4956A'] as const) : ([brand.night, '#4A4540', '#8B7E9B'] as const);
  return (
    <View ref={ref} collapsable={false} style={{ width: STORY_W, height: STORY_H, backgroundColor: brand.night }}>
      <LinearGradient colors={grad} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={{ flex: 1, paddingHorizontal: 30, paddingTop: 70, paddingBottom: 46, justifyContent: 'space-between', alignItems: 'center' }}>
        <View style={{ flex: 1, width: '100%', justifyContent: 'center', alignItems: 'center' }}>
          {data.kind === 'bigthree' && <BigThree {...data} />}
          {data.kind === 'soulseason' && <SoulSeason {...data} />}
          {data.kind === 'reading' && <Reading {...data} />}
        </View>
        <Footer />
      </LinearGradient>
    </View>
  );
});

/** Text used when an image cannot be shared (web, no share sheet). */
export function storyText(d: StoryCardData): string {
  if (d.kind === 'bigthree') return `My Big Three: ☉ ${d.sun}${d.moon ? ` · ☽ ${d.moon}` : ''}${d.rising ? ` · ↑ ${d.rising}` : ''} — what's yours? siderea.app`;
  if (d.kind === 'soulseason') return `My Soul Season: ${d.headline} (${d.phaseLabel}). ${d.purpose} — siderea.app`;
  return `${d.headline} — ${d.body}${d.intention ? ` “${d.intention}”` : ''} — siderea.app`;
}
