import { View, Text, Pressable } from 'react-native';
import { useState } from 'react';
import { colors } from '../constants/colors';
import { LockIcon } from './icons/LockIcon';
import { PLANET_INTERPRETATIONS, HOUSE_LABELS } from '../constants/interpretations';
import type { PlanetPosition } from '../types';

// ── Constants ────────────────────────────────────────────────────────────────

const PLANET_GLYPHS: Record<string, string> = {
  sun:     '☉',
  moon:    '☽',
  mercury: '☿',
  venus:   '♀',
  mars:    '♂',
  jupiter: '♃',
  saturn:  '♄',
  uranus:  '⛢',
  neptune: '♆',
  pluto:   '♇',
  rising:  '↑',
};

const PLANET_COLORS: Record<string, string> = {
  sun: colors.amber,
};

function getPlanetColor(planet: string): string {
  return PLANET_COLORS[planet.toLowerCase()] ?? colors.twilight;
}

const PLANET_TEASERS: Record<string, string> = {
  mercury: 'Discover how you think, communicate, and process information.',
  venus:   'Understand how you love, what you value, and what brings you pleasure.',
  mars:    'See what drives your ambition, desire, and how you take action.',
  jupiter: 'Explore where you find abundance, growth, and optimism.',
  saturn:  'Learn about your relationship with discipline, responsibility, and time.',
  uranus:  'Uncover where you crave freedom, innovation, and breaking the rules.',
  neptune: 'Discover your connection to imagination, spirituality, and compassion.',
  pluto:   'Understand your deepest transformations and sources of power.',
};

// ── Props ─────────────────────────────────────────────────────────────────────

interface Props {
  position: PlanetPosition;
  isPremium: boolean;
  /** Override the planet label — use "Rising" for the ascendant card. */
  displayName?: string;
  /** Skip the premium lock check (e.g. Rising is always visible). */
  alwaysUnlocked?: boolean;
  /** Teased reveal for guests: hidden until the chart is saved (free account), not a paywall. */
  accountLocked?: boolean;
  onSave?: () => void;
  /** Called when tapping "Unlock with Premium →" on a locked card. */
  onUnlock?: () => void;
}

// ── Component ─────────────────────────────────────────────────────────────────

export function PlanetCard({ position, isPremium, displayName, alwaysUnlocked, onUnlock, accountLocked, onSave }: Props) {
  const [expanded, setExpanded] = useState(false);

  const label = displayName ?? position.planet;
  const labelLower = label.toLowerCase();
  const isLocked = !isPremium && !alwaysUnlocked && !['sun', 'moon'].includes(position.planet);

  const interpretationKey = `${labelLower}_${position.sign.toLowerCase()}`;
  const interpretation = PLANET_INTERPRETATIONS[interpretationKey];
  const houseLabel = position.house ? HOUSE_LABELS[position.house] : null;
  const isSun = labelLower === 'sun';
  const glyph = PLANET_GLYPHS[labelLower] ?? '●';
  const glyphColor = isSun ? colors.amber : getPlanetColor(labelLower);

  // ── Account lock (teased reveal) ─────────────────────────────────────────
  if (accountLocked) {
    return (
      <Pressable
        onPress={onSave}
        accessibilityRole="button"
        accessibilityLabel={`${label} is hidden. Save your chart for free to see it.`}
        style={{ backgroundColor: colors.cloud, borderRadius: 16, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.mist, padding: 24, gap: 10, alignItems: 'center' }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <LockIcon size={16} color={colors.fog} />
          <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 11, color: colors.fog, letterSpacing: 2, textTransform: 'uppercase' }}>
            {label.toUpperCase()}
          </Text>
        </View>
        <View style={{ flexDirection: 'row', gap: 5 }} accessibilityElementsHidden>
          {[44, 28, 36].map((w, i) => <View key={i} style={{ width: w, height: 10, borderRadius: 5, backgroundColor: colors.mist }} />)}
        </View>
        <Text style={{ fontFamily: 'Inter-Regular', fontSize: 14, color: colors.dusk, lineHeight: 22, textAlign: 'center' }}>
          Already calculated. Save your chart for free to see it.
        </Text>
        <View style={{ backgroundColor: colors.night, borderRadius: 100, paddingVertical: 12, paddingHorizontal: 24, marginTop: 4 }}>
          <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 14, color: colors.linen }}>Save & reveal →</Text>
        </View>
      </Pressable>
    );
  }

  // ── Locked state ──────────────────────────────────────────────────────────
  if (isLocked) {
    const teaser = PLANET_TEASERS[labelLower] ?? 'Unlock to discover this planet\'s influence in your chart.';
    return (
      <Pressable
        onPress={onUnlock}
        style={{
          backgroundColor: colors.cloud,
          borderRadius: 16,
          borderWidth: 1.5,
          borderStyle: 'dashed',
          borderColor: colors.mist,
          padding: 24,
          gap: 10,
          alignItems: 'center',
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <LockIcon size={16} color={colors.fog} />
          <Text style={{
            fontFamily: 'Inter-SemiBold',
            fontSize: 11,
            color: colors.fog,
            letterSpacing: 2,
            textTransform: 'uppercase',
          }}>
            {label.toUpperCase()}
          </Text>
        </View>
        <Text style={{
          fontFamily: 'Inter-Regular',
          fontSize: 14,
          color: colors.dusk,
          lineHeight: 22,
          textAlign: 'center',
        }}>
          {teaser}
        </Text>
        <View style={{ backgroundColor: colors.sage, borderRadius: 100, paddingVertical: 12, paddingHorizontal: 24, marginTop: 4 }}>
          <Text style={{ fontFamily: 'Inter-Medium', fontSize: 14, color: 'white' }}>
            Unlock Premium →
          </Text>
        </View>
      </Pressable>
    );
  }

  // ── Unlocked state ────────────────────────────────────────────────────────
  return (
    <Pressable
      onPress={() => setExpanded(e => !e)}
      style={{
        backgroundColor: colors.cloud,
        borderRadius: 12,
        padding: 16,
      }}
    >
      {/* Header row */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        {/* Glyph circle */}
        <View style={{
          width: 40, height: 40, borderRadius: 20,
          backgroundColor: colors.linen,
          alignItems: 'center', justifyContent: 'center',
        }}>
          <Text style={{ fontSize: 20, color: glyphColor }}>
            {glyph}
          </Text>
        </View>

        {/* Planet name + sign */}
        <View style={{ flex: 1 }}>
          <Text style={{
            fontFamily: 'Inter-SemiBold',
            fontSize: 11,
            color: colors.fog,
            letterSpacing: 2,
            textTransform: 'uppercase',
          }}>
            {label.toUpperCase()}
          </Text>
          <Text style={{
            fontFamily: 'CormorantGaramond-Medium',
            fontSize: 22,
            color: colors.night,
            lineHeight: 28,
          }}>
            {position.sign.charAt(0).toUpperCase() + position.sign.slice(1)}
            {position.retrograde ? ' ℞' : ''}
          </Text>
        </View>

        {/* Chevron */}
        <Text style={{ fontFamily: 'Inter-Regular', fontSize: 12, color: colors.fog }}>
          {expanded ? '▲' : '▼'}
        </Text>
      </View>

      {/* Meta: house + degree */}
      {(houseLabel || position.degree !== undefined) && (
        <View style={{ marginTop: 6, gap: 2 }}>
          {houseLabel && (
            <Text style={{
              fontFamily: 'Inter-Regular',
              fontSize: 12,
              color: colors.fog,
              lineHeight: 18,
            }}>
              {houseLabel}
            </Text>
          )}
          <Text style={{
            fontFamily: 'Inter-Medium',
            fontSize: 11,
            color: colors.fog,
          }}>
            {position.degree.toFixed(1)}°
            {position.retrograde ? ' · Retrograde' : ' · Direct'}
          </Text>
        </View>
      )}

      {/* Expanded: interpretation */}
      {expanded && (
        <View style={{
          marginTop: 12,
          paddingTop: 12,
          borderTopWidth: 1,
          borderTopColor: colors.mist,
          gap: 8,
        }}>
          <Text style={{
            fontFamily: 'Inter-SemiBold',
            fontSize: 10,
            color: colors.fog,
            letterSpacing: 1.5,
            textTransform: 'uppercase',
          }}>
            Read Interpretation
          </Text>
          {interpretation ? (
            <Text style={{
              fontFamily: 'Inter-Regular',
              fontSize: 14,
              color: colors.dusk,
              lineHeight: 23,
            }}>
              {interpretation}
            </Text>
          ) : (
            <Text style={{
              fontFamily: 'Inter-Regular',
              fontSize: 14,
              color: colors.fog,
              lineHeight: 23,
              fontStyle: 'italic',
            }}>
              Interpretation coming soon.
            </Text>
          )}
        </View>
      )}
    </Pressable>
  );
}
