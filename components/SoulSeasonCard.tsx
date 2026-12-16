import { View, Text, Pressable, LayoutAnimation, Platform, UIManager } from 'react-native';
import { useEffect, useRef, useState } from 'react';
import { httpsCallable } from 'firebase/functions';
import Svg, { Path } from 'react-native-svg';
import { colors, currentColorScheme } from '../constants/colors';
import { ShareSheet } from './share/ShareSheet';
import { functions } from '../lib/firebase/config';
import { deriveSoulSeason, type SoulSeasonAnchor } from '../lib/soul-season';
import type { UserProfile } from '../types';

if (Platform.OS === 'android') UIManager.setLayoutAnimationEnabledExperimental?.(true);

const SEGMENTS = [
  { key: 'spring', color: '#E3E6DF', dark: '#343A35' },
  { key: 'summer', color: '#E7DCCD', dark: '#3D3830' },
  { key: 'autumn', color: '#E2CDB6', dark: '#43382D' },
  { key: 'winter', color: '#DDD8E2', dark: '#37343D' },
] as const;

function Chevron({ open }: { open: boolean }) {
  return (
    <Svg width={16} height={16} viewBox="0 0 24 24" style={{ transform: [{ rotate: open ? '180deg' : '0deg' }] }}>
      <Path d="M6 9l6 6 6-6" stroke={colors.twilight} strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

function Expandable({ title, children }: { title: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <View style={{ borderTopWidth: 1, borderTopColor: colors.mist, paddingTop: 14, marginTop: 14 }}>
      <Pressable
        onPress={() => { LayoutAnimation.easeInEaseOut(); setOpen(o => !o); }}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 32 }}
      >
        <Chevron open={open} />
        <Text style={{ fontFamily: 'Inter-Medium', fontSize: 14, color: colors.twilight }}>{title}</Text>
      </Pressable>
      {open && <View style={{ marginTop: 10, gap: 8 }}>{children}</View>}
    </View>
  );
}

/**
 * Soul Season — level 1 is one word, one contrast, one purpose line.
 * Level 2a explains the meaning in plain words, level 2b the astrology behind it.
 */
export function SoulSeasonCard({ user }: { user: UserProfile | null }) {
  const anchor: SoulSeasonAnchor | undefined = user?.soulSeason;
  const requested = useRef(false);
  const [failed, setFailed] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);

  // Existing users computed before Soul Season existed: compute once
  useEffect(() => {
    if (anchor || requested.current || !user?.uid || !user.birthDate) return;
    requested.current = true;
    httpsCallable(functions, 'refreshSoulSeason')({}).catch(() => setFailed(true));
  }, [anchor, user?.uid, user?.birthDate]);

  if (!anchor) {
    if (failed || !user?.birthDate) return null;
    return (
      <View style={{ backgroundColor: colors.cloud, borderRadius: 16, padding: 20 }}>
        <Text style={{ fontFamily: 'Inter-Regular', fontSize: 14, color: colors.fog }}>Finding your Soul Season…</Text>
      </View>
    );
  }

  const v = deriveSoulSeason(anchor, new Date(), user?.timezone);
  const seasonIdx = Math.floor(v.angle / 90);

  return (
    <View style={{ backgroundColor: colors.cloud, borderRadius: 16, padding: 22 }} accessibilityLabel={`Your Soul Season: ${v.headline}. ${v.phase.purpose}`}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 11, color: colors.fog, letterSpacing: 2, textTransform: 'uppercase' }}>
          Your Soul Season
        </Text>
        <Pressable onPress={() => setShareOpen(true)} accessibilityRole="button" accessibilityLabel="Share your Soul Season" hitSlop={10}
          style={({ pressed }) => ({ paddingVertical: 4, paddingHorizontal: 10, borderRadius: 100, borderWidth: 1, borderColor: colors.mist, opacity: pressed ? 0.7 : 1 })}>
          <Text style={{ fontFamily: 'Inter-Medium', fontSize: 12, color: colors.twilight }}>Share ↗</Text>
        </Pressable>
      </View>
      <Text style={{ fontFamily: 'CormorantGaramond-Regular', fontSize: 48, lineHeight: 54, color: colors.night, marginTop: 4 }}>
        {v.headline}
      </Text>
      <Text style={{ fontFamily: 'Inter-Regular', fontSize: 14, color: colors.twilight, marginTop: 2 }}>{v.contrast}</Text>
      <Text style={{ fontFamily: 'CormorantGaramond-Medium', fontSize: 21, lineHeight: 28, color: colors.dusk, marginTop: 14 }}>
        {v.phase.purpose}
      </Text>

      <View style={{ marginTop: 18, height: 22, justifyContent: 'center' }} accessibilityElementsHidden>
        <View style={{ flexDirection: 'row', gap: 3, height: 8 }}>
          {SEGMENTS.map((s, i) => (
            <View key={s.key} style={{ flex: 1, backgroundColor: i === seasonIdx ? colors.amber : (currentColorScheme() === 'dark' ? s.dark : s.color), borderTopLeftRadius: i === 0 ? 4 : 0, borderBottomLeftRadius: i === 0 ? 4 : 0, borderTopRightRadius: i === 3 ? 4 : 0, borderBottomRightRadius: i === 3 ? 4 : 0 }} />
          ))}
        </View>
        <View style={{ position: 'absolute', left: `${v.progress * 100}%`, marginLeft: -7, width: 14, height: 14, borderRadius: 7, backgroundColor: colors.linen, borderWidth: 2, borderColor: colors.night }} />
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 }}>
        {SEGMENTS.map((s, i) => (
          <Text key={s.key} style={{ fontFamily: i === seasonIdx ? 'Inter-Medium' : 'Inter-Regular', fontSize: 11, color: i === seasonIdx ? colors.night : colors.fog }}>
            {s.key.charAt(0).toUpperCase() + s.key.slice(1)}
          </Text>
        ))}
      </View>
      <Text style={{ fontFamily: 'Inter-Regular', fontSize: 13, color: colors.dusk, marginTop: 12 }}>{v.subline}</Text>

      <Expandable title="What does this mean?">
        <Text style={{ fontFamily: 'Inter-Regular', fontSize: 15, lineHeight: 23, color: colors.dusk }}>{v.phase.meaning}</Text>
      </Expandable>
      <ShareSheet
        visible={shareOpen}
        onClose={() => setShareOpen(false)}
        source="soulseason"
        card={{ kind: 'soulseason', headline: v.headline, phaseLabel: v.subline.split(' · ')[0], purpose: v.phase.purpose, contrast: v.contrast, progress: v.progress }}
      />
      <Expandable title="How is this calculated?">
        {v.howCalculated.map((p, i) => (
          <Text key={i} style={{ fontFamily: 'Inter-Regular', fontSize: 13, lineHeight: 20, color: i === v.howCalculated.length - 1 ? colors.fog : colors.dusk }}>{p}</Text>
        ))}
      </Expandable>
    </View>
  );
}
