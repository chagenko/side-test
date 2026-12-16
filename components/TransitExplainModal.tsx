import { track } from '../lib/analytics';
import {
  Modal,
  View,
  Text,
  Pressable,
  ScrollView,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { useState, useEffect } from 'react';
import { explainTransit } from '../lib/ai/client';
import { colors } from '../constants/colors';
import type { Transit } from '../types';

interface Props {
  transit: Transit | null;
  onClose: () => void;
}

const HARMONIOUS = ['trine', 'sextile'];
const TENSE      = ['square', 'opposition'];

function pillColor(aspectType: string): string {
  if (HARMONIOUS.includes(aspectType)) return colors.sage;
  if (TENSE.includes(aspectType))      return colors.amber;
  return colors.fog;
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function formatTransitTitle(t: Transit): string {
  return `${capitalize(t.transitingPlanet)} ${t.aspectType} natal ${capitalize(t.natalPlanet)}`;
}

export function TransitExplainModal({ transit, onClose }: Props) {
  const [explanation, setExplanation] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!transit) {
      setExplanation(null);
      setError(null);
      return;
    }

    async function fetchExplanation() {
      if (!transit) return;
      setIsLoading(true);
      setError(null);

      track('transit_opened', { planet: transit.transitingPlanet, aspect: transit.aspectType });
      try {
        setExplanation(await explainTransit(transit));
      } catch (e: unknown) {
        const code = (e as { code?: string }).code;
        setError(code === 'functions/resource-exhausted'
          ? 'You have explored a lot of transits today. More tomorrow.'
          : 'Could not load explanation. Please try again.');
      } finally {
        setIsLoading(false);
      }
    }

    fetchExplanation();
  }, [transit]);

  if (!transit) return null;

  const accentColor = pillColor(transit.aspectType);

  return (
    <Modal
      visible={!!transit}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <Pressable
        style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' }}
        onPress={onClose}
      >
        <Pressable
          style={{
            backgroundColor: colors.linen,
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            paddingHorizontal: 24,
            paddingTop: 16,
            paddingBottom: Platform.OS === 'ios' ? 40 : 24,
            maxHeight: '65%',
          }}
          onPress={() => {}} // prevent close when tapping content
        >
          {/* Drag handle */}
          <View style={{ width: 40, height: 4, borderRadius: 2, backgroundColor: colors.mist, alignSelf: 'center', marginBottom: 20 }} />

          {/* Transit title */}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 16 }}>
            <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: accentColor }} />
            <Text style={{ fontFamily: 'CormorantGaramond-Medium', fontSize: 22, color: colors.night, flex: 1 }}>
              {formatTransitTitle(transit)}
            </Text>
          </View>

          {/* Orb + significance badges */}
          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 20 }}>
            <View style={{ backgroundColor: accentColor + '18', borderRadius: 100, paddingVertical: 4, paddingHorizontal: 12 }}>
              <Text style={{ fontFamily: 'Inter-Medium', fontSize: 12, color: accentColor }}>
                {transit.orb}° orb
              </Text>
            </View>
            <View style={{ backgroundColor: colors.cloud, borderRadius: 100, paddingVertical: 4, paddingHorizontal: 12 }}>
              <Text style={{ fontFamily: 'Inter-Medium', fontSize: 12, color: colors.fog }}>
                {transit.isApplying ? 'Applying' : 'Separating'}
              </Text>
            </View>
            <View style={{ backgroundColor: colors.cloud, borderRadius: 100, paddingVertical: 4, paddingHorizontal: 12 }}>
              <Text style={{ fontFamily: 'Inter-Medium', fontSize: 12, color: colors.fog }}>
                {capitalize(transit.significance)}
              </Text>
            </View>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            {isLoading && (
              <View style={{ alignItems: 'center', paddingVertical: 32, gap: 12 }}>
                <ActivityIndicator color={colors.twilight} />
                <Text style={{ fontFamily: 'Inter-Regular', fontSize: 13, color: colors.fog }}>
                  Reading the sky…
                </Text>
              </View>
            )}

            {error && !isLoading && (
              <Text style={{ fontFamily: 'Inter-Regular', fontSize: 14, color: colors.mars, textAlign: 'center', paddingVertical: 16 }}>
                {error}
              </Text>
            )}

            {explanation && !isLoading && (
              <Text style={{ fontFamily: 'Inter-Regular', fontSize: 15, color: colors.dusk, lineHeight: 26 }}>
                {explanation}
              </Text>
            )}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
