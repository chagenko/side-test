import React, { useState } from 'react';
import { ShareSheet } from './share/ShareSheet';
import { View, Text, Pressable } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, gradients } from '../constants/colors';
import type { ReadingContent } from '../types';

// ── Types ─────────────────────────────────────────────────────────────────────

interface Props {
  reading: ReadingContent;
  dateLabel: string;       // e.g. "Tuesday, March 25"
  moonLabel?: string;      // e.g. "Waning Crescent"
}

// ── Share card visual ─────────────────────────────────────────────────────────

/**
 * The actual card content rendered inside the gradient.
 * Kept as a separate component so it can be used both for display and capture.
 */
export function ShareCardContent({
  reading,
  dateLabel,
  moonLabel,
}: Omit<Props, 'enableImageShare'>) {
  return (
    <LinearGradient
      colors={gradients.nightSky}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={{
        borderRadius: 16,
        padding: 28,
        gap: 16,
        minWidth: 300,
      }}
    >
      {/* Header */}
      <View style={{ gap: 4 }}>
        <Text style={{
          fontFamily: 'Inter-SemiBold',
          fontSize: 10,
          color: 'rgba(255,255,255,0.5)',
          letterSpacing: 2,
          textTransform: 'uppercase',
        }}>
          {dateLabel}
          {moonLabel ? `  ·  ${moonLabel}` : ''}
        </Text>
      </View>

      {/* Headline */}
      <Text style={{
        fontFamily: 'CormorantGaramond-Medium',
        fontSize: 26,
        color: colors.moonlight,
        lineHeight: 34,
      }}>
        {reading.headline}
      </Text>

      {/* Divider */}
      <View style={{ height: 1, backgroundColor: 'rgba(255,255,255,0.12)' }} />

      {/* Energy snippet — first sentence only */}
      <Text
        style={{
          fontFamily: 'Inter-Regular',
          fontSize: 14,
          color: 'rgba(255,255,255,0.75)',
          lineHeight: 23,
        }}
        numberOfLines={3}
      >
        {firstSentence(reading.energy)}
      </Text>

      {/* Intention */}
      <Text style={{
        fontFamily: 'CormorantGaramond-Italic',
        fontSize: 17,
        color: 'rgba(255,255,255,0.6)',
        lineHeight: 25,
        textAlign: 'center',
        paddingTop: 4,
      }}>
        "{reading.intention}"
      </Text>

      {/* Watermark */}
      <View style={{ flexDirection: 'row', justifyContent: 'flex-end', marginTop: 4 }}>
        <Text style={{
          fontFamily: 'CormorantGaramond-Regular',
          fontSize: 13,
          color: 'rgba(255,255,255,0.3)',
          letterSpacing: 1,
        }}>
          siderea
        </Text>
      </View>
    </LinearGradient>
  );
}

// ── Share button ──────────────────────────────────────────────────────────────

/**
 * ShareCard: renders the shareable card + a share button below.
 *
 * Image capture via react-native-view-shot is opt-in (enableImageShare prop).
 * When disabled or unavailable, falls back to sharing the reading text via the
 * native share sheet — no extra native dependencies required.
 */
export function ShareCard({ reading, dateLabel, moonLabel }: Props) {
  const [open, setOpen] = useState(false);
  return (
    <View>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        style={({ pressed }) => ({
          flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
          backgroundColor: colors.cloud, borderRadius: 100, paddingVertical: 12, paddingHorizontal: 24,
          opacity: pressed ? 0.7 : 1,
        })}
      >
        <Text style={{ fontSize: 16, color: colors.night }}>↗</Text>
        <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 14, color: colors.night }}>Share today's reading</Text>
      </Pressable>
      <ShareSheet
        visible={open}
        onClose={() => setOpen(false)}
        source="today"
        card={{ kind: 'reading', dateLabel, moonLabel, headline: reading.headline, body: firstSentence(reading.energy ?? ''), intention: reading.intention }}
      />
    </View>
  );
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function firstSentence(text: string): string {
  if (!text) return '';
  const match = text.match(/^[^.!?]+[.!?]/);
  return match ? match[0].trim() : text.split(' ').slice(0, 20).join(' ') + '…';
}
