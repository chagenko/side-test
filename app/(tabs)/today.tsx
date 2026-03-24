import { ScrollView, View, Text, ActivityIndicator, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useState } from 'react';
import { useReading } from '../../hooks/useReading';
import { useUserStore } from '../../lib/store/user-store';
import { ReadingCard } from '../../components/ReadingCard';
import { TransitPill } from '../../components/TransitPill';
import { TransitExplainModal } from '../../components/TransitExplainModal';
import { JournalEntry } from '../../components/JournalEntry';
import { useReadingStore } from '../../lib/store/reading-store';
import { moonPhaseLabels } from '../../lib/astro/moon-phase';
import { colors } from '../../constants/colors';
import { MoonIcon } from '../../components/icons/MoonIcon';
import type { ReadingContent, Transit } from '../../types';

const MOCK_READING: ReadingContent = {
  headline: 'Softening into what you really need',
  energy: 'The moon in Pisces blends with Neptune today, dissolving the boundaries between what you think you want and what your soul actually craves. There\'s a dreamy, introspective current running through everything — lean into it rather than fighting for clarity that isn\'t ready to arrive.',
  focus: 'Turn your attention inward. This is a day for feeling your way through decisions rather than thinking through them. Trust your body\'s wisdom over your mind\'s analysis.',
  doThis: 'Embrace slow mornings, creative wandering, and conversations that go somewhere unexpected.',
  avoidThis: 'Release the pressure to be productive or decisive. Not every day is for doing.',
  reflection: 'What am I carrying that no longer belongs to me?',
  intention: 'I soften into the truth that rest is also a form of arrival.',
};

export default function TodayScreen() {
  const { user } = useUserStore();
  const { dailyReading, genericHoroscope, moonPhase, isLoading, refresh } = useReading();
  const { transits } = useReadingStore();
  const [selectedTransit, setSelectedTransit] = useState<Transit | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const liveReading = user?.isPremium ? dailyReading : genericHoroscope;
  const reading: ReadingContent = liveReading ?? MOCK_READING;

  async function handleRefresh() {
    setIsRefreshing(true);
    refresh();
    // Give the fetch a moment to start before clearing the indicator
    // isLoading will take over; we clear isRefreshing after a short delay
    setTimeout(() => setIsRefreshing(false), 1500);
  }

  if (isLoading && !isRefreshing) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.linen, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={colors.twilight} size="large" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.linen }}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: 32 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor={colors.sage}
            colors={[colors.sage]}
          />
        }
      >
        {/* App Header */}
        <View style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          paddingTop: 16,
          paddingBottom: 12,
          gap: 8,
        }}>
          <MoonIcon size={24} color={colors.twilight} showDot />
          <Text style={{
            fontFamily: 'CormorantGaramond-Medium',
            fontSize: 22,
            color: colors.night,
            letterSpacing: 1,
          }}>
            Siderea
          </Text>
        </View>

        <View style={{ paddingHorizontal: 20, gap: 20 }}>
          {/* Date + Moon Phase */}
          <View style={{ marginTop: 4 }}>
            <Text style={{
              fontFamily: 'CormorantGaramond-Regular',
              fontSize: 30,
              color: colors.night,
              lineHeight: 36,
            }}>
              {todayFormatted()}
            </Text>
            {moonPhase ? (
              <Text style={{
                fontFamily: 'Inter-Medium',
                fontSize: 11,
                color: colors.fog,
                letterSpacing: 1.5,
                textTransform: 'uppercase',
                marginTop: 6,
              }}>
                {moonPhaseLabels[moonPhase.phase]} · {Math.round(moonPhase.illumination * 100)}% illuminated
              </Text>
            ) : (
              <Text style={{
                fontFamily: 'Inter-Medium',
                fontSize: 11,
                color: colors.fog,
                letterSpacing: 1.5,
                textTransform: 'uppercase',
                marginTop: 6,
              }}>
                Waning Crescent · 34% illuminated
              </Text>
            )}
          </View>

          {/* Reading Card */}
          <ReadingCard reading={reading} isPremium={user?.isPremium ?? false} />

          {/* Reflection prompt */}
          {reading.reflection && (
            <View style={{
              backgroundColor: colors.cloud,
              borderRadius: 12,
              padding: 20,
              gap: 8,
            }}>
              <Text style={{
                fontFamily: 'Inter-SemiBold',
                fontSize: 10,
                color: colors.fog,
                letterSpacing: 2,
                textTransform: 'uppercase',
              }}>
                Reflection
              </Text>
              <Text style={{
                fontFamily: 'CormorantGaramond-Italic',
                fontSize: 20,
                color: colors.night,
                lineHeight: 28,
              }}>
                {reading.reflection}
              </Text>
            </View>
          )}

          {/* Active Transits — always shown, loading state if empty */}
          <View>
            <Text style={{
              fontFamily: 'Inter-SemiBold',
              fontSize: 10,
              color: colors.fog,
              letterSpacing: 2,
              textTransform: 'uppercase',
              marginBottom: 10,
            }}>
              Today's Transits
            </Text>
            {transits.length > 0 ? (
              <>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {transits.slice(0, 6).map((transit, i) => (
                    <TransitPill
                      key={i}
                      transit={transit}
                      isPremium={user?.isPremium ?? false}
                      onPress={() => setSelectedTransit(transit)}
                    />
                  ))}
                </View>
                {!user?.isPremium && (
                  <Text style={{ fontFamily: 'Inter-Regular', fontSize: 12, color: colors.fog, marginTop: 8 }}>
                    Tap any transit for an AI explanation — Premium only
                  </Text>
                )}
              </>
            ) : (
              <View style={{ backgroundColor: colors.cloud, borderRadius: 10, padding: 14 }}>
                <Text style={{ fontFamily: 'Inter-Regular', fontSize: 13, color: colors.fog }}>
                  {user?.chartReady ? 'Transits loading…' : 'Complete your chart to see active transits.'}
                </Text>
              </View>
            )}
          </View>

          {/* Journal Entry */}
          <JournalEntry isPremium={user?.isPremium ?? false} />
        </View>
      </ScrollView>

      <TransitExplainModal
        transit={user?.isPremium ? selectedTransit : null}
        onClose={() => setSelectedTransit(null)}
      />
    </SafeAreaView>
  );
}

function todayFormatted(): string {
  return new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });
}
