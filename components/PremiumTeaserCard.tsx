import { View, Text, Pressable } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path, Circle, Rect, G } from 'react-native-svg';
import { colors, gradients, brand } from '../constants/colors';
import { config } from '../constants/config';
import { track } from '../lib/analytics';

/**
 * Premium teaser: a visible promise instead of a grey lock.
 * The preview is DECORATIVE ONLY — fixed shapes, never the user's data, hidden from
 * screen readers — so nothing locked leaks through the UI or accessibility labels.
 * "Blur" is drawn as stacked soft strokes, which works the same on iOS, Android and web.
 */
export type TeaserPreview = 'curve' | 'reading' | 'timeline' | 'none';

interface Props {
  label: string;          // "YOUR PATTERNS"
  title: string;          // "Your moods, written in the stars"
  body: string;
  chip?: string;          // "Mood × Moon · 30 days"
  preview?: TeaserPreview;
  cta?: string;
  onPress: () => void;
}

const W = 300, H = 120;
const SOFT = 'rgba(255,255,255,';

function SoftStroke({ d }: { d: string }) {
  return (
    <G>
      {[[22, 0.05], [14, 0.07], [8, 0.1], [3.5, 0.28]].map(([w, o]) => (
        <Path key={w} d={d} stroke={`${SOFT}${o})`} strokeWidth={w} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      ))}
    </G>
  );
}

function SoftDot({ x, y, r = 5 }: { x: number; y: number; r?: number }) {
  return (
    <G>
      <Circle cx={x} cy={y} r={r * 2.6} fill={`${SOFT}0.06)`} />
      <Circle cx={x} cy={y} r={r * 1.6} fill={`${SOFT}0.1)`} />
      <Circle cx={x} cy={y} r={r} fill={`${SOFT}0.32)`} />
    </G>
  );
}

function SoftBar({ x, y, w, h = 7 }: { x: number; y: number; w: number; h?: number }) {
  return (
    <G>
      <Rect x={x - 4} y={y - 4} width={w + 8} height={h + 8} rx={(h + 8) / 2} fill={`${SOFT}0.05)`} />
      <Rect x={x} y={y} width={w} height={h} rx={h / 2} fill={`${SOFT}0.22)`} />
    </G>
  );
}

function Preview({ kind }: { kind: TeaserPreview }) {
  if (kind === 'none') return null;
  return (
    <View style={{ marginTop: 18, height: H, width: '100%', alignItems: 'center', justifyContent: 'center' }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width="100%" height={H} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet">
        {kind === 'curve' && (
          <G>
            <Path d="M10 92 C40 80 55 58 85 62 S135 88 160 70 S210 30 240 42 S280 60 292 40 L292 112 L10 112 Z" fill={`${SOFT}0.07)`} />
            <SoftStroke d="M10 92 C40 80 55 58 85 62 S135 88 160 70 S210 30 240 42 S280 60 292 40" />
            {[[20, 34], [20, 58], [20, 82]].map(([x, y]) => <SoftDot key={y} x={x} y={y} r={4} />)}
            {[46, 104, 162, 220, 270].map(x => <SoftBar key={x} x={x - 14} y={104} w={28} h={5} />)}
          </G>
        )}
        {kind === 'reading' && (
          <G>
            <SoftBar x={40} y={14} w={150} h={11} />
            {[[40, 40, 220], [40, 56, 200], [40, 72, 210], [40, 88, 150]].map(([x, y, w]) => <SoftBar key={y} x={x} y={y} w={w} />)}
          </G>
        )}
        {kind === 'timeline' && (
          <G>
            <SoftStroke d="M20 60 L280 60" />
            {[40, 95, 150, 205, 260].map((x, i) => (
              <G key={x}><SoftDot x={x} y={60} r={i === 2 ? 6 : 4} /><SoftBar x={x - 18} y={i % 2 ? 80 : 28} w={36} h={6} /></G>
            ))}
          </G>
        )}
      </Svg>
      {/* Lock seal over the preview */}
      <View style={{ position: 'absolute', width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.88)', alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={18} height={18} viewBox="0 0 24 24"><Path d="M6 11h12v9H6z M8.5 11V8a3.5 3.5 0 0 1 7 0v3" stroke={colors.dusk} strokeWidth={2} fill="none" strokeLinejoin="round" /></Svg>
      </View>
    </View>
  );
}

export function PremiumTeaserCard({ label, title, body, chip, preview = 'none', cta, onPress }: Props) {
  const ctaText = cta ?? `Unlock — Try ${config.subscription.trialDays} Days Free →`;
  return (
    <Pressable
      onPress={() => { track('teaser_tapped', { teaser: label.toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 40) }); onPress(); }}
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${body} ${ctaText.replace('→', '')}`}
      style={({ pressed }) => ({ borderRadius: 20, overflow: 'hidden', opacity: pressed ? 0.94 : 1 })}
    >
      <LinearGradient colors={gradients.premium} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ paddingVertical: 26, paddingHorizontal: 22, alignItems: 'center' }}>
        <Svg width={16} height={16} viewBox="0 0 24 24"><Path d="M6 11h12v9H6z M8.5 11V8a3.5 3.5 0 0 1 7 0v3" stroke="white" strokeWidth={2} fill="none" strokeLinejoin="round" /></Svg>
        <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 11, color: 'rgba(255,255,255,0.82)', letterSpacing: 2.5, textTransform: 'uppercase', marginTop: 10 }}>{label}</Text>
        <Text style={{ fontFamily: 'CormorantGaramond-Medium', fontSize: 27, lineHeight: 33, color: 'white', textAlign: 'center', marginTop: 8 }}>{title}</Text>
        <Text style={{ fontFamily: 'Inter-Regular', fontSize: 15, lineHeight: 22, color: 'rgba(255,255,255,0.9)', textAlign: 'center', marginTop: 6 }}>{body}</Text>
        {chip && (
          <View style={{ marginTop: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,0.55)', borderRadius: 100, paddingVertical: 5, paddingHorizontal: 14 }}>
            <Text style={{ fontFamily: 'Inter-Medium', fontSize: 12, color: 'white' }}>{chip}</Text>
          </View>
        )}
        <Preview kind={preview} />
        <View style={{ marginTop: 20, alignSelf: 'stretch', backgroundColor: 'white', borderRadius: 100, paddingVertical: 15, alignItems: 'center' }}>
          <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 16, color: brand.night }}>{ctaText}</Text>
        </View>
      </LinearGradient>
    </Pressable>
  );
}
