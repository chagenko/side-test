import React, { useRef, useState } from 'react';
import { View, Text, Pressable, ActivityIndicator, Share } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, gradients } from '../constants/colors';
import type { ReadingContent } from '../types';

// ── Types ─────────────────────────────────────────────────────────────────────

interface Props {
  reading: ReadingContent;
  dateLabel: string;       // e.g. "Tuesday, March 25"
  moonLabel?: string;      // e.g. "Waning Crescent"
  /** If true, the share button will attempt image capture (requires react-native-view-shot). */
  enableImageShare?: boolean;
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
export function ShareCard({ reading, dateLabel, moonLabel, enableImageShare = false }: Props) {
  const cardRef = useRef<View>(null);
  const [isSharing, setIsSharing] = useState(false);

  async function handleShare() {
    if (isSharing) return;
    setIsSharing(true);

    try {
      if (enableImageShare) {
        // Attempt image capture — requires react-native-view-shot to be installed
        try {
          // Dynamic import so the app doesn't crash if the package isn't installed
          // eslint-disable-next-line @typescript-eslint/no-require-imports
          const { captureRef } = require('react-native-view-shot') as {
            captureRef: (ref: React.RefObject<View>, opts?: Record<string, unknown>) => Promise<string>;
          };
          // eslint-disable-next-line @typescript-eslint/no-require-imports
          const Sharing = require('expo-sharing') as {
            isAvailableAsync: () => Promise<boolean>;
            shareAsync: (uri: string, opts?: Record<string, unknown>) => Promise<void>;
          };

          const isAvailable = await Sharing.isAvailableAsync();
          if (!isAvailable) throw new Error('Sharing not available');

          const uri = await captureRef(cardRef as React.RefObject<View>, { format: 'png', quality: 1, result: 'tmpfile' });
          await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: 'Share your reading' });
          return;
        } catch {
          // Fall through to text share
        }
      }

      // Text fallback — always available
      await Share.share({
        message: `${reading.headline}\n\n${firstSentence(reading.energy)}\n\n"${reading.intention}"\n\n— siderea`,
        title: reading.headline,
      });
    } finally {
      setIsSharing(false);
    }
  }

  return (
    <View style={{ gap: 12 }}>
      {/* Capturable card */}
      <View ref={cardRef} collapsable={false}>
        <ShareCardContent reading={reading} dateLabel={dateLabel} moonLabel={moonLabel} />
      </View>

      {/* Share button */}
      <Pressable
        onPress={handleShare}
        disabled={isSharing}
        style={({ pressed }) => ({
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          backgroundColor: colors.cloud,
          borderRadius: 100,
          paddingVertical: 12,
          paddingHorizontal: 24,
          opacity: pressed || isSharing ? 0.7 : 1,
        })}
      >
        {isSharing ? (
          <ActivityIndicator size="small" color={colors.twilight} />
        ) : (
          <>
            <Text style={{ fontSize: 16 }}>↗</Text>
            <Text style={{
              fontFamily: 'Inter-SemiBold',
              fontSize: 14,
              color: colors.night,
            }}>
              Share Reading
            </Text>
          </>
        )}
      </Pressable>
    </View>
  );
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function firstSentence(text: string): string {
  const match = text.match(/^[^.!?]+[.!?]/);
  return match ? match[0].trim() : text.split(' ').slice(0, 20).join(' ') + '…';
}
