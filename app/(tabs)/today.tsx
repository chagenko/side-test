import {
  ScrollView, View, Text, ActivityIndicator, RefreshControl, Pressable, Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useReading, todayString } from '../../hooks/useReading';
import { useUserStore } from '../../lib/store/user-store';
import { setUserProfile } from '../../lib/firebase/firestore';
import { ReadingCard } from '../../components/ReadingCard';
import { ShareCard } from '../../components/ShareCard';
import { TransitPill } from '../../components/TransitPill';
import { LockIcon } from '../../components/icons/LockIcon';
import { CheckIcon } from '../../components/icons/CheckIcon';
import { TransitExplainModal } from '../../components/TransitExplainModal';
import { MoodCheckIn } from '../../components/MoodCheckIn';
import { StreakCard } from '../../components/StreakCard';
import { JournalEntry } from '../../components/JournalEntry';
import { PremiumNudgeSheet } from '../../components/PremiumNudgeSheet';
import { PaywallModal } from '../../components/PaywallModal';
import { useReadingStore } from '../../lib/store/reading-store';
import { useJournalStore } from '../../lib/store/journal-store';
import { moonPhaseLabels } from '../../lib/astro/moon-phase';
import { colors } from '../../constants/colors';
import { MoonIcon } from '../../components/icons/MoonIcon';
import { TRANSIT_SUMMARIES } from '../../constants/transit-summaries';
import type { ReadingContent, Transit, UpcomingTransit, UserProfile } from '../../types';

const APP_OPEN_COUNT_KEY = 'siderea_app_open_count';

const MOCK_READING: ReadingContent = {
  headline: 'Softening into what you really need',
  energy: 'There is a quiet, dissolving quality to today — the kind that makes it hard to hold onto firm plans or sharp opinions. Something in you is searching for depth rather than answers. Let that be okay.',
  energyContext: 'Moon ☌ Neptune · House 12 · Depths',
  focus: 'Turn your attention inward. This is a day for feeling your way through decisions rather than thinking through them. Trust your body\'s wisdom over your mind\'s analysis.',
  relationships: 'Someone in your life is reaching toward you in a way that is easy to miss if you are moving too fast. There is tenderness available right now — let yourself receive it without immediately giving something back.',
  relationshipsContext: 'Venus △ Jupiter · House 7 · Partnerships',
  career: 'The work that matters most today is the quiet kind — preparation, reflection, small steps that do not look impressive but are building something real. Resist the urge to perform productivity.',
  careerContext: 'Saturn □ Sun · House 10 · Purpose',
  innerWorld: 'Something old is loosening its grip. You may not be able to name what is shifting, but pay attention to the images that arrive in unguarded moments — they are carrying information.',
  innerWorldContext: 'Moon ☌ Neptune · House 12 · Depths',
  doThis: 'Embrace slow mornings, creative wandering, and conversations that go somewhere unexpected.',
  avoidThis: 'Release the pressure to be productive or decisive. Not every day is for doing.',
  reflection: 'What am I carrying that no longer belongs to me?',
  intention: 'I soften into the truth that rest is also a form of arrival.',
};

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function formatUpcomingDate(dateStr: string, daysFromNow: number): string {
  if (daysFromNow === 0) return 'Today';
  if (daysFromNow === 1) return 'Tomorrow';
  const d = new Date(dateStr + 'T12:00:00Z');
  return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' });
}

function upcomingTransitDotColor(significance: UpcomingTransit['significance']): string {
  if (significance === 'high')   return colors.twilight;
  if (significance === 'medium') return colors.sage;
  return colors.fog;
}

function upcomingTransitSummary(t: UpcomingTransit): string {
  const key = `${t.transitPlanet}_${t.aspect}`;
  return TRANSIT_SUMMARIES[key] ?? t.summary;
}

export default function TodayScreen() {
  const router = useRouter();
  const { user, updateUser } = useUserStore();
  const { dailyReading, genericHoroscope, moonPhase, weeklyReading, upcomingTransits, isLoading, refresh } = useReading();
  const { transits } = useReadingStore();
  const { entries } = useJournalStore();
  const [selectedTransit, setSelectedTransit] = useState<Transit | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showPaywall, setShowPaywall] = useState(false);
  const [showNudgeSheet, setShowNudgeSheet] = useState(false);
  const [showTransitPaywall, setShowTransitPaywall] = useState(false);
  const nudgeChecked = useRef(false);
  const currentDateRef = useRef(todayString());

  // Midnight refresh: poll every 60s, auto-refresh when date changes
  useEffect(() => {
    const id = setInterval(() => {
      const now = todayString();
      if (now !== currentDateRef.current) {
        currentDateRef.current = now;
        refresh();
      }
    }, 60_000);
    return () => clearInterval(id);
  }, [refresh]);

  const liveReading = user?.isPremium ? dailyReading : genericHoroscope;
  const reading: ReadingContent = liveReading ?? MOCK_READING;

  // Premium nudge: show after 3 app opens, 1+ journal entry, not premium, not already shown
  useEffect(() => {
    if (nudgeChecked.current) return;
    if (!user || user.isPremium || user.premiumPromptShown) return;
    nudgeChecked.current = true;

    async function checkNudge() {
      try {
        const raw = await AsyncStorage.getItem(APP_OPEN_COUNT_KEY);
        const count = raw ? parseInt(raw, 10) : 0;
        const newCount = count + 1;
        await AsyncStorage.setItem(APP_OPEN_COUNT_KEY, String(newCount));

        if (newCount >= 3 && entries.length >= 1) {
          setShowNudgeSheet(true);
        }
      } catch {
        // AsyncStorage failure is non-critical
      }
    }

    checkNudge();
  }, [user, entries.length]);

  async function handleDismissNudge() {
    setShowNudgeSheet(false);
    if (user?.uid) {
      updateUser({ premiumPromptShown: true });
      await setUserProfile(user.uid, { premiumPromptShown: true }).catch(() => null);
    }
  }

  async function handleRefresh() {
    setIsRefreshing(true);
    refresh();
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
        contentContainerStyle={{ paddingBottom: 40 }}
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

          {/* Daily Check-In */}
          {user?.uid && <MoodCheckIn userId={user.uid} />}
          {user?.uid && <StreakCard user={user} />}

          {/* Reading Card */}
          <ReadingCard
            reading={reading}
            isPremium={user?.isPremium ?? false}
            onUnlockPremium={() => setShowPaywall(true)}
          />

          {/* Share card */}
          <ShareCard
            reading={reading}
            dateLabel={todayFormatted()}
            moonLabel={moonPhase ? moonPhaseLabels[moonPhase.phase] : undefined}
          />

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

          {/* Active Transits */}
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
                      onPress={() => {
                        if (user?.isPremium) {
                          setSelectedTransit(transit);
                        } else {
                          setShowTransitPaywall(true);
                        }
                      }}
                    />
                  ))}
                </View>
              </>
            ) : (
              <View style={{ backgroundColor: colors.cloud, borderRadius: 10, padding: 14 }}>
                <Text style={{ fontFamily: 'Inter-Regular', fontSize: 13, color: colors.fog }}>
                  {user?.chartReady ? 'Transits loading…' : 'Complete your chart to see active transits.'}
                </Text>
              </View>
            )}
          </View>

          {/* Upcoming Transits — future transits approaching in the next 14 days */}
          {user?.chartReady && (
            <View>
              <Text style={{
                fontFamily: 'Inter-SemiBold',
                fontSize: 10,
                color: colors.fog,
                letterSpacing: 2,
                textTransform: 'uppercase',
                marginBottom: 10,
              }}>
                Upcoming Transits
              </Text>

              {user.isPremium ? (
                upcomingTransits.length > 0 ? (
                  <View style={{ backgroundColor: colors.cloud, borderRadius: 12, overflow: 'hidden' }}>
                    {upcomingTransits.map((t, i) => (
                      <View key={`${t.transitPlanet}_${t.aspect}_${t.natalPlanet}_${i}`}>
                        <Pressable
                          onPress={() => {
                            // Convert UpcomingTransit → Transit shape for modal
                            setSelectedTransit({
                              transitingPlanet: t.transitPlanet as Transit['transitingPlanet'],
                              natalPlanet:      t.natalPlanet as Transit['natalPlanet'],
                              aspectType:       t.aspect as Transit['aspectType'],
                              exactDate:        t.date,
                              orb:              t.orb,
                              significance:     t.significance === 'high' ? 'major' : 'minor',
                              isApplying:       true,
                            });
                          }}
                          style={({ pressed }) => ({
                            flexDirection: 'row',
                            alignItems: 'flex-start',
                            padding: 14,
                            gap: 12,
                            opacity: pressed ? 0.75 : 1,
                          })}
                        >
                          {/* Significance dot */}
                          <View style={{
                            width: 8, height: 8, borderRadius: 4,
                            backgroundColor: upcomingTransitDotColor(t.significance),
                            marginTop: 5,
                          }} />

                          <View style={{ flex: 1, gap: 3 }}>
                            {/* Date pill */}
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 2 }}>
                              <View style={{ backgroundColor: colors.linen, borderRadius: 100, paddingVertical: 2, paddingHorizontal: 8 }}>
                                <Text style={{ fontFamily: 'Inter-Medium', fontSize: 10, color: colors.fog }}>
                                  {formatUpcomingDate(t.date, t.daysFromNow)}
                                </Text>
                              </View>
                            </View>
                            {/* Transit description */}
                            <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 13, color: colors.night }}>
                              {capitalize(t.transitPlanet)} {t.aspect} natal {capitalize(t.natalPlanet)}
                              {t.houseLabel ? ` · ${t.houseLabel}` : ''}
                            </Text>
                            {/* Summary */}
                            <Text style={{ fontFamily: 'Inter-Regular', fontSize: 12, color: colors.dusk, lineHeight: 18 }}>
                              {upcomingTransitSummary(t)}
                            </Text>
                          </View>
                        </Pressable>
                        {i < upcomingTransits.length - 1 && (
                          <View style={{ height: 1, backgroundColor: colors.mist, marginHorizontal: 14 }} />
                        )}
                      </View>
                    ))}
                  </View>
                ) : (
                  <View style={{ backgroundColor: colors.cloud, borderRadius: 10, padding: 14 }}>
                    <Text style={{ fontFamily: 'Inter-Regular', fontSize: 13, color: colors.fog }}>
                      No major transits in the next 14 days.
                    </Text>
                  </View>
                )
              ) : (
                /* Free user — locked upcoming transits card */
                <Pressable
                  onPress={() => setShowPaywall(true)}
                  style={{ backgroundColor: colors.cloud, borderRadius: 16, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.mist, padding: 24, alignItems: 'center', gap: 10 }}
                >
                  <LockIcon size={16} color={colors.fog} />
                  <Text style={{ fontFamily: 'CormorantGaramond-Medium', fontSize: 18, color: colors.night, textAlign: 'center' }}>
                    See what's coming
                  </Text>
                  <Text style={{ fontFamily: 'Inter-Regular', fontSize: 14, color: colors.dusk, textAlign: 'center', lineHeight: 22 }}>
                    {upcomingTransits.length > 0
                      ? `${upcomingTransits.length} planetary events in the next 14 days — unlock to see them.`
                      : 'Upcoming transits personalized to your chart'}
                  </Text>
                  <View style={{ backgroundColor: colors.sage, borderRadius: 100, paddingVertical: 12, paddingHorizontal: 24, marginTop: 4 }}>
                    <Text style={{ fontFamily: 'Inter-Medium', fontSize: 14, color: 'white' }}>
                      Unlock Premium →
                    </Text>
                  </View>
                </Pressable>
              )}
            </View>
          )}

          {/* Weekly Teaser */}
          <View>
            <Text style={{
              fontFamily: 'Inter-SemiBold',
              fontSize: 10,
              color: colors.fog,
              letterSpacing: 2,
              textTransform: 'uppercase',
              marginBottom: 10,
            }}>
              Weekly Deep Dive
            </Text>

            {user?.isPremium ? (
              weeklyReading ? (
                <Pressable
                  onPress={() => router.push('/weekly')}
                  style={({ pressed }) => ({
                    backgroundColor: colors.cloud,
                    borderRadius: 12,
                    padding: 20,
                    gap: 8,
                    opacity: pressed ? 0.85 : 1,
                  })}
                >
                  <Text style={{ fontFamily: 'CormorantGaramond-Medium', fontSize: 20, color: colors.night }}>
                    {weeklyReading.weekTitle}
                  </Text>
                  <Text style={{ fontFamily: 'Inter-Regular', fontSize: 14, color: colors.dusk, lineHeight: 22 }} numberOfLines={2}>
                    {weeklyReading.overview}
                  </Text>
                  <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 13, color: colors.twilight, marginTop: 4 }}>
                    Read full weekly reading →
                  </Text>
                </Pressable>
              ) : (
                <View style={{ backgroundColor: colors.cloud, borderRadius: 12, padding: 20, gap: 6 }}>
                  <Text style={{ fontFamily: 'Inter-Regular', fontSize: 13, color: colors.fog }}>
                    Your weekly reading is being prepared…
                  </Text>
                </View>
              )
            ) : (
              /* Free user — locked weekly teaser */
              <Pressable
                onPress={() => setShowPaywall(true)}
                style={{ backgroundColor: colors.cloud, borderRadius: 16, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.mist, padding: 24, gap: 10, alignItems: 'center' }}
              >
                <Text style={{ fontFamily: 'CormorantGaramond-Italic', fontSize: 20, color: colors.fog, opacity: 0.4 }}>
                  Finding your voice…
                </Text>
                <LockIcon size={16} color={colors.fog} />
                <Text style={{ fontFamily: 'Inter-Regular', fontSize: 14, color: colors.dusk, textAlign: 'center', lineHeight: 22 }}>
                  Your full weekly reading is waiting
                </Text>
                <View style={{ backgroundColor: colors.sage, borderRadius: 100, paddingVertical: 12, paddingHorizontal: 24, marginTop: 4 }}>
                  <Text style={{ fontFamily: 'Inter-Medium', fontSize: 14, color: 'white' }}>
                    Unlock Premium →
                  </Text>
                </View>
              </Pressable>
            )}
          </View>

          {/* Journal Entry */}
          <JournalEntry isPremium={user?.isPremium ?? false} />

          {/* Free user transit prompt nudge */}
          {!user?.isPremium && (
            <Text style={{
              fontFamily: 'Inter-Regular',
              fontSize: 12,
              color: colors.fog,
              fontStyle: 'italic',
              textAlign: 'center',
              marginTop: -8,
            }}>
              Premium members get transit-based prompts personalized to their chart.
            </Text>
          )}

          {/* Ask Siderea Teaser — Phase 5.1 */}
          <AskSidereaCard user={user} updateUser={updateUser} />

        </View>
      </ScrollView>

      <TransitExplainModal
        transit={user?.isPremium ? selectedTransit : null}
        onClose={() => setSelectedTransit(null)}
      />

      <PremiumNudgeSheet
        visible={showNudgeSheet}
        onOpenPaywall={() => { setShowNudgeSheet(false); setShowPaywall(true); }}
        onDismiss={handleDismissNudge}
      />

      <PaywallModal visible={showPaywall} onClose={() => setShowPaywall(false)} />

      {/* Transit explanation paywall — free users */}
      <Modal
        visible={showTransitPaywall}
        transparent
        animationType="slide"
        onRequestClose={() => setShowTransitPaywall(false)}
      >
        <Pressable
          style={{ flex: 1, backgroundColor: 'rgba(45,42,38,0.5)', justifyContent: 'flex-end' }}
          onPress={() => setShowTransitPaywall(false)}
        >
          <Pressable
            onPress={() => {}}
            style={{
              backgroundColor: colors.linen,
              borderTopLeftRadius: 24,
              borderTopRightRadius: 24,
              padding: 28,
              gap: 16,
              alignItems: 'center',
            }}
          >
            <View style={{ width: 36, height: 4, borderRadius: 2, backgroundColor: colors.mist, marginBottom: 4 }} />
            <LockIcon size={20} color={colors.fog} />
            <Text style={{ fontFamily: 'CormorantGaramond-Medium', fontSize: 22, color: colors.night, textAlign: 'center' }}>
              Transit Explanations
            </Text>
            <Text style={{ fontFamily: 'Inter-Regular', fontSize: 15, color: colors.dusk, textAlign: 'center', lineHeight: 24 }}>
              Understand how each planetary movement affects YOUR chart personally — with AI explanations tailored to your natal placements.
            </Text>
            <Pressable
              onPress={() => { setShowTransitPaywall(false); setShowPaywall(true); }}
              style={({ pressed }) => ({
                backgroundColor: colors.sage,
                borderRadius: 100,
                paddingVertical: 14,
                paddingHorizontal: 32,
                marginTop: 4,
                opacity: pressed ? 0.85 : 1,
              })}
            >
              <Text style={{ fontFamily: 'Inter-Medium', fontSize: 15, color: 'white' }}>
                Unlock Premium →
              </Text>
            </Pressable>
            <Pressable onPress={() => setShowTransitPaywall(false)}>
              <Text style={{ fontFamily: 'Inter-Regular', fontSize: 13, color: colors.fog, marginTop: 4 }}>
                Dismiss
              </Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

function AskSidereaCard({
  user,
  updateUser,
}: {
  user: UserProfile | null;
  updateUser: (patch: Partial<UserProfile>) => void;
}) {
  const [notifyDone, setNotifyDone] = useState(user?.askSidereaNotify === true);

  useEffect(() => {
    if (user?.askSidereaNotify) setNotifyDone(true);
  }, [user?.askSidereaNotify]);

  async function handleNotify() {
    if (!user?.uid || notifyDone) return;
    setNotifyDone(true);
    updateUser({ askSidereaNotify: true });
    await setUserProfile(user.uid, { askSidereaNotify: true, askSidereaInterest: true }).catch(() => null);
  }

  return (
    <View style={{
      backgroundColor: colors.cloud,
      borderRadius: 12,
      padding: 20,
      gap: 10,
      alignItems: 'center',
    }}>
      <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 11, color: colors.twilight, letterSpacing: 2, textTransform: 'uppercase' }}>
        Coming Soon
      </Text>
      <Text style={{ fontFamily: 'CormorantGaramond-Medium', fontSize: 20, color: colors.night, textAlign: 'center' }}>
        Ask Siderea
      </Text>
      <Text style={{ fontFamily: 'Inter-Regular', fontSize: 13, color: colors.dusk, textAlign: 'center', lineHeight: 20 }}>
        Ask your chart anything. A conversational astrology companion, built just for you.
      </Text>
      {notifyDone ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 }}>
          <CheckIcon size={14} color={colors.sage} />
          <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 13, color: colors.sage }}>
            We'll let you know!
          </Text>
        </View>
      ) : (
        <Pressable
          onPress={handleNotify}
          style={({ pressed }) => ({
            backgroundColor: colors.night,
            borderRadius: 100,
            paddingVertical: 10,
            paddingHorizontal: 24,
            marginTop: 4,
            opacity: pressed ? 0.8 : 1,
          })}
        >
          <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 13, color: colors.linen }}>
            Get Notified →
          </Text>
        </Pressable>
      )}
    </View>
  );
}

function todayFormatted(): string {
  return new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });
}
