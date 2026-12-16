import { ScrollView, View, Text, ActivityIndicator, Pressable } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState, useCallback } from 'react';
import { httpsCallable } from 'firebase/functions';
import { useUserStore } from '../../lib/store/user-store';
import { getNatalChart } from '../../lib/firebase/firestore';
import { cacheGet, cacheSet } from '../../lib/offline-cache';
import { functions } from '../../lib/firebase/config';
import { ChartWheel } from '../../components/ChartWheel';
import { PlanetCard } from '../../components/PlanetCard';
import { PaywallModal } from '../../components/PaywallModal';
import { colors, gradients, brand } from '../../constants/colors';
import {
  getBigThreeInterpretation,
  getAspectDescription,
} from '../../constants/interpretations';
import { LockIcon } from '../../components/icons/LockIcon';
import { SoulSeasonCard } from '../../components/SoulSeasonCard';
import { ShareSheet } from '../../components/share/ShareSheet';
import { useAccountLock } from '../../lib/account-lock';
import { useRouter, type Href } from 'expo-router';
import { trackTap } from '../../lib/analytics';
import type { NatalChart, PlanetPosition, AspectType } from '../../types';

// ── Aspect calculation (shared with ChartWheel) ───────────────────────────────

const SIGN_ORDER_LOWER = [
  'aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo',
  'libra', 'scorpio', 'sagittarius', 'capricorn', 'aquarius', 'pisces',
];

function toLongitude(sign: string, degree: number): number {
  const idx = SIGN_ORDER_LOWER.indexOf(sign.toLowerCase());
  return (idx < 0 ? 0 : idx) * 30 + degree;
}

interface ChartAspect {
  planet1: string;
  planet2: string;
  type: AspectType;
}

const ASPECT_DEFS: { type: AspectType; angle: number; orb: number }[] = [
  { type: 'conjunction', angle: 0,   orb: 8 },
  { type: 'sextile',     angle: 60,  orb: 6 },
  { type: 'square',      angle: 90,  orb: 7 },
  { type: 'trine',       angle: 120, orb: 8 },
  { type: 'opposition',  angle: 180, orb: 8 },
];

function calcAspects(positions: PlanetPosition[]): ChartAspect[] {
  const result: ChartAspect[] = [];
  for (let i = 0; i < positions.length; i++) {
    for (let j = i + 1; j < positions.length; j++) {
      const l1 = toLongitude(positions[i].sign, positions[i].degree);
      const l2 = toLongitude(positions[j].sign, positions[j].degree);
      const diff = Math.abs(l1 - l2);
      const ang = diff > 180 ? 360 - diff : diff;
      for (const def of ASPECT_DEFS) {
        if (Math.abs(ang - def.angle) <= def.orb) {
          result.push({ planet1: positions[i].planet, planet2: positions[j].planet, type: def.type });
          break;
        }
      }
    }
  }
  return result;
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

const ASPECT_SYMBOLS: Record<AspectType, string> = {
  conjunction: '☌',
  sextile:     '⚹',
  square:      '□',
  trine:       '△',
  opposition:  '☍',
};

// ── Main screen ───────────────────────────────────────────────────────────────

/** Blurred placeholder for values hidden by the account lock (never contains the real value). */
function HiddenValue() {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }} accessible accessibilityLabel="Hidden until you save your chart">
      {[26, 16, 20].map((w, i) => <View key={i} style={{ width: w, height: 8, borderRadius: 4, backgroundColor: colors.mist }} />)}
      <LockIcon size={13} color={colors.fog} />
    </View>
  );
}

export default function ChartScreen() {
  const { user, isLoaded } = useUserStore();
  const [chart, setChart] = useState<NatalChart | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [shareOpen, setShareOpen] = useState(false);
  const { locked: accountLocked } = useAccountLock();
  const router = useRouter();
  const saveChart = () => { trackTap('chart', 'account_lock', 'save'); router.push('/account/upgrade?from=chart' as Href); };
  const [isRecalculating, setIsRecalculating] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const [chartMissing, setChartMissing] = useState(false); // doc doesn't exist vs load error
  const [showPaywall, setShowPaywall] = useState(false);
  const [showAllAspects, setShowAllAspects] = useState(false);

  const loadChart = useCallback(async () => {
    if (!user?.uid) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setTimedOut(false);
    setChartMissing(false);
    const cacheKey = `chart:${user.uid}`;
    const cachedChart = await cacheGet<NatalChart>(cacheKey);
    if (cachedChart) setChart(cachedChart);   // instant + offline

    const timeout = setTimeout(() => {
      setTimedOut(true);
      setIsLoading(false);
    }, 10_000);

    try {
      const data = await getNatalChart(user.uid);
      clearTimeout(timeout);

      if (data === null) {
        // Distinguish: doc missing vs bad format — both return null from getNatalChart
        // chartMissing = true triggers "Calculate my chart" button
        setChartMissing(true);
        setChart(null);
      } else {
        setChart(data);
        setChartMissing(false);
        cacheSet(cacheKey, data);
      }
    } catch {
      clearTimeout(timeout);
      if (!cachedChart) setChart(null);
    } finally {
      clearTimeout(timeout);
      setIsLoading(false);
    }
  }, [user?.uid]);

  useEffect(() => {
    if (!isLoaded) return;
    loadChart();
  }, [isLoaded, loadChart]);

  async function handleRecalculate() {
    if (!user?.uid || isRecalculating) return;
    if (!user.birthDate || !user.birthLat || !user.birthLon) return;

    setIsRecalculating(true);
    try {
      const calcChart = httpsCallable<
        { birthDate: string; birthTime?: string; birthLat: number; birthLon: number; birthTimezone?: string },
        { sunSign: string; moonSign: string; risingSign: string }
      >(functions, 'calculateChart');

      await calcChart({
        birthDate:     user.birthDate,
        birthTime:     user.birthTime,
        birthLat:      user.birthLat,
        birthLon:      user.birthLon,
        birthTimezone: user.birthTimezone,
      });

      await loadChart();
    } catch {
      setIsRecalculating(false);
    } finally {
      setIsRecalculating(false);
    }
  }

  // ── Loading / empty states ─────────────────────────────────────────────────

  if (!isLoaded || isLoading) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.linen, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={colors.twilight} size="large" />
        <Text style={{ fontFamily: 'Inter-Regular', fontSize: 13, color: colors.fog, marginTop: 12 }}>
          Loading your chart…
        </Text>
      </SafeAreaView>
    );
  }

  if (!chart) {
    const canCalculate = !!(user?.birthDate && user?.birthLat && user?.birthLon);
    const headlineText = timedOut
      ? 'Chart unavailable.'
      : chartMissing
        ? 'No chart found.'
        : 'Chart unavailable.';
    const bodyText = timedOut
      ? 'Loading took too long. Tap below to retry.'
      : chartMissing && canCalculate
        ? 'Your birth data is ready. Tap below to calculate your natal chart.'
        : chartMissing
          ? 'Complete your birth date and location in Settings to calculate your chart.'
          : 'Something went wrong loading your chart. Tap below to retry.';

    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.linen }}>
        <View style={{ flex: 1, paddingHorizontal: 32, paddingTop: 24 }}>
          <Text style={{ fontFamily: 'CormorantGaramond-Regular', fontSize: 28, color: colors.night, marginBottom: 24 }}>
            Your Chart
          </Text>
          <View style={{ backgroundColor: colors.cloud, borderRadius: 16, padding: 28, alignItems: 'center', gap: 16 }}>
            <View style={{ width: 100, height: 100, borderRadius: 50, borderWidth: 1.5, borderColor: colors.mist, alignItems: 'center', justifyContent: 'center' }}>
              <View style={{ width: 70, height: 70, borderRadius: 35, borderWidth: 1, borderColor: colors.mist, alignItems: 'center', justifyContent: 'center' }}>
                <View style={{ width: 40, height: 40, borderRadius: 20, borderWidth: 0.75, borderColor: colors.mist }} />
              </View>
            </View>
            <Text style={{ fontFamily: 'CormorantGaramond-Medium', fontSize: 22, color: colors.night, textAlign: 'center' }}>
              {headlineText}
            </Text>
            <Text style={{ fontFamily: 'Inter-Regular', fontSize: 14, color: colors.dusk, textAlign: 'center', lineHeight: 22 }}>
              {bodyText}
            </Text>

            {/* Primary action: Calculate (if doc missing + has birth data) or Retry */}
            {canCalculate ? (
              <Pressable
                onPress={chartMissing && !timedOut ? handleRecalculate : loadChart}
                disabled={isRecalculating}
                style={({ pressed }) => ({
                  backgroundColor: isRecalculating ? colors.mist : colors.night,
                  borderRadius: 100,
                  paddingVertical: 14,
                  paddingHorizontal: 32,
                  opacity: pressed ? 0.85 : 1,
                  marginTop: 4,
                })}
              >
                {isRecalculating ? (
                  <ActivityIndicator color={colors.linen} size="small" />
                ) : (
                  <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 15, color: colors.linen }}>
                    {chartMissing && !timedOut ? 'Calculate my chart →' : 'Retry'}
                  </Text>
                )}
              </Pressable>
            ) : (
              <Pressable
                onPress={loadChart}
                style={({ pressed }) => ({
                  backgroundColor: colors.night,
                  borderRadius: 100,
                  paddingVertical: 14,
                  paddingHorizontal: 32,
                  opacity: pressed ? 0.85 : 1,
                  marginTop: 4,
                })}
              >
                <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 15, color: colors.linen }}>
                  Retry
                </Text>
              </Pressable>
            )}
          </View>
        </View>
      </SafeAreaView>
    );
  }

  // ── Main chart view ────────────────────────────────────────────────────────

  const allPositions = chart.positions ?? [];
  const isPremium = user?.isPremium ?? false;

  // Free users see Sun, Moon + unlocked in PlanetCard; locked cards rendered below
  const freeVisiblePlanets = allPositions.filter(p => ['sun', 'moon'].includes(p.planet));
  const premiumOnlyPlanets = allPositions.filter(p => !['sun', 'moon'].includes(p.planet));

  // Big Three data
  const sunPos  = allPositions.find(p => p.planet === 'sun');
  const moonPos = allPositions.find(p => p.planet === 'moon');
  const sunSign  = sunPos?.sign  ?? chart.ascendant;
  const moonSign = moonPos?.sign ?? chart.ascendant;
  const bigThreeText = getBigThreeInterpretation(sunSign, moonSign, chart.ascendant);
  // Without a birth time the ascendant is a noon placeholder — never present it as fact
  const risingKnown = !!user?.birthTime;
  const risingLabel = accountLocked ? 'Rising hidden' : risingKnown ? `${capitalize(chart.ascendant)} Rising` : 'Rising unknown';

  // Aspects (premium content)
  const aspects = calcAspects(allPositions);
  const visibleAspects = showAllAspects ? aspects : aspects.slice(0, 4);

  // House cusps as longitude array (for ChartWheel)
  const houseLongitudesForWheel = chart.houses;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.linen }}>
      <ScrollView
        contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={{ marginTop: 8, flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' }}>
          <View>
            <Text style={{ fontFamily: 'CormorantGaramond-Regular', fontSize: 28, color: colors.night }}>
              Your Chart
            </Text>
            <Text style={{ fontFamily: 'Inter-Medium', fontSize: 12, color: colors.fog, letterSpacing: 1, textTransform: 'uppercase', marginTop: 4 }}>
              {risingLabel}
            </Text>
          </View>
          <Pressable
            onPress={() => { trackTap('chart', 'header', 'share_big_three'); setShareOpen(true); }}
            accessibilityRole="button"
            accessibilityLabel="Share your Big Three"
            style={({ pressed }) => ({ marginTop: 6, paddingVertical: 8, paddingHorizontal: 14, borderRadius: 100, backgroundColor: colors.cloud, opacity: pressed ? 0.7 : 1 })}
          >
            <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 13, color: colors.night }}>Share ↗</Text>
          </Pressable>
        </View>
        <ShareSheet
          visible={shareOpen}
          onClose={() => setShareOpen(false)}
          source="chart"
          card={{ kind: 'bigthree', sun: capitalize(sunSign), moon: accountLocked ? '' : capitalize(moonSign), rising: risingKnown && !accountLocked ? capitalize(chart.ascendant) : '' }}
        />

        {/* Chart Wheel */}
        <ChartWheel
          chart={chart}
          accountLocked={accountLocked}
          isPremium={isPremium}
          onUnlock={() => setShowPaywall(true)}
        />

        {/* Soul Season — free for everyone, shareable hook */}
        <View style={{ marginTop: 20 }}>
          <SoulSeasonCard user={user} />
        </View>

        {/* Sun / Moon / Rising Summary pill row */}
        <View style={{ backgroundColor: colors.cloud, borderRadius: 12, padding: 16, gap: 8 }}>
          {(['sun', 'moon'] as const).map(planet => {
            const pos = allPositions.find(p => p.planet === planet);
            if (!pos) return null;
            return (
              <View key={planet} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 11, color: colors.fog, letterSpacing: 2, textTransform: 'uppercase' }}>
                  {planet}
                </Text>
                {planet === 'moon' && accountLocked ? <HiddenValue /> : (
                  <Text style={{ fontFamily: 'CormorantGaramond-Medium', fontSize: 16, color: colors.night }}>
                    {capitalize(pos.sign)}
                  </Text>
                )}
              </View>
            );
          })}
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 11, color: colors.fog, letterSpacing: 2, textTransform: 'uppercase' }}>
              Rising
            </Text>
            {accountLocked ? <HiddenValue /> : (
              <Text style={{ fontFamily: 'CormorantGaramond-Medium', fontSize: 16, color: colors.night }}>
                {risingKnown ? capitalize(chart.ascendant) : 'Unknown'}
              </Text>
            )}
          </View>
          {accountLocked && (
            <Pressable onPress={saveChart} accessibilityRole="button" style={({ pressed }) => ({ marginTop: 6, alignSelf: 'flex-start', opacity: pressed ? 0.7 : 1 })}>
              <Text style={{ fontFamily: 'Inter-Medium', fontSize: 14, color: colors.twilight }}>Save your chart for free to see Moon and Rising →</Text>
            </Pressable>
          )}
        </View>

        {/* ── YOUR BIG THREE ── */}
        <SectionDivider label="Your Big Three" />
        <View style={{ backgroundColor: colors.cloud, borderRadius: 12, padding: 20, gap: 10 }}>
          <Text style={{ fontFamily: 'CormorantGaramond-Medium', fontSize: 20, color: colors.night, lineHeight: 26 }}>
            {capitalize(sunSign)} Sun · {accountLocked ? 'Moon hidden' : `${capitalize(moonSign)} Moon`} · {risingLabel}
          </Text>
          <Text style={{ fontFamily: 'Inter-Regular', fontSize: 15, color: colors.dusk, lineHeight: 24 }}>
            {accountLocked
              ? 'Your Big Three are your Sun, Moon and Rising together: who you are, what you need, how you meet the world. Two of them are waiting for you.'
              : bigThreeText}
          </Text>
          {accountLocked && (
            <Pressable onPress={saveChart} accessibilityRole="button"
              style={({ pressed }) => ({ alignSelf: 'flex-start', marginTop: 4, backgroundColor: colors.night, borderRadius: 100, paddingVertical: 11, paddingHorizontal: 20, opacity: pressed ? 0.85 : 1 })}>
              <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 14, color: colors.linen }}>Save & reveal my Big Three</Text>
            </Pressable>
          )}
        </View>

        {/* ── PLANETS ── */}
        <SectionDivider label="Planets" />

        {/* Rising sign — always shown */}
        <PlanetCard
          position={{ planet: 'sun', sign: chart.ascendant, degree: chart.ascendantDegree, retrograde: false }}
          isPremium={isPremium}
          displayName="Rising"
          alwaysUnlocked
          accountLocked={accountLocked}
          onSave={saveChart}
        />

        {/* Sun + Moon (free and premium) */}
        {freeVisiblePlanets.map((pos) => (
          <PlanetCard
            key={pos.planet}
            position={pos}
            isPremium={isPremium}
            onUnlock={() => setShowPaywall(true)}
            accountLocked={accountLocked && pos.planet === 'moon'}
            onSave={saveChart}
          />
        ))}

        {/* Premium planets: shown unlocked if premium, locked otherwise */}
        {premiumOnlyPlanets.map((pos) => (
          <PlanetCard
            key={pos.planet}
            position={pos}
            isPremium={isPremium}
            onUnlock={() => setShowPaywall(true)}
          />
        ))}

        {/* Gradient upgrade card for free users */}
        {!isPremium && (
          <Pressable
            onPress={() => setShowPaywall(true)}
            style={{ borderRadius: 16, overflow: 'hidden', marginTop: 4 }}
          >
            <LinearGradient
              colors={gradients.dawn}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={{ padding: 24, gap: 8, alignItems: 'center' }}
            >
              <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 11, color: 'rgba(255,255,255,0.75)', letterSpacing: 2, textTransform: 'uppercase' }}>
                Your Full Chart
              </Text>
              <Text style={{ fontFamily: 'CormorantGaramond-Medium', fontSize: 26, color: 'white', textAlign: 'center', lineHeight: 32 }}>
                10 planets · 12 houses · aspects
              </Text>
              <Text style={{ fontFamily: 'Inter-Regular', fontSize: 14, color: 'rgba(255,255,255,0.85)', textAlign: 'center', lineHeight: 22 }}>
                Complete personality map with detailed interpretations
              </Text>
              <View style={{ backgroundColor: 'white', borderRadius: 100, paddingVertical: 12, paddingHorizontal: 28, marginTop: 8 }}>
                <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 15, color: brand.night }}>
                  Unlock — Try 7 Days Free →
                </Text>
              </View>
            </LinearGradient>
          </Pressable>
        )}

        {/* ── YOUR ASPECTS ── */}
        <SectionDivider label="Your Aspects" />

        {isPremium ? (
          aspects.length > 0 ? (
            <View style={{ gap: 8 }}>
              {visibleAspects.map((asp, i) => {
                const desc = getAspectDescription(asp.planet1, asp.planet2, asp.type);
                const pillColor = desc.type === 'harmony' ? colors.sage : desc.type === 'challenge' ? colors.amber : colors.twilight;
                return (
                  <View
                    key={`${asp.planet1}_${asp.planet2}_${i}`}
                    style={{ backgroundColor: colors.cloud, borderRadius: 12, padding: 16, gap: 6 }}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <View style={{ backgroundColor: pillColor + '20', borderRadius: 100, paddingVertical: 3, paddingHorizontal: 10 }}>
                        <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 11, color: pillColor }}>
                          {ASPECT_SYMBOLS[asp.type]} {capitalize(asp.type)}
                        </Text>
                      </View>
                      <Text style={{ fontFamily: 'Inter-Medium', fontSize: 13, color: colors.night }}>
                        {capitalize(asp.planet1)} · {capitalize(asp.planet2)}
                      </Text>
                    </View>
                    <Text style={{ fontFamily: 'Inter-Regular', fontSize: 13, color: colors.dusk, lineHeight: 20 }}>
                      {desc.short}
                    </Text>
                  </View>
                );
              })}
              {aspects.length > 4 && (
                <Pressable
                  onPress={() => setShowAllAspects(s => !s)}
                  style={{ alignItems: 'center', paddingVertical: 10 }}
                >
                  <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 13, color: colors.twilight }}>
                    {showAllAspects ? 'Show less ▲' : `Show all ${aspects.length} aspects →`}
                  </Text>
                </Pressable>
              )}
            </View>
          ) : (
            <View style={{ backgroundColor: colors.cloud, borderRadius: 12, padding: 16 }}>
              <Text style={{ fontFamily: 'Inter-Regular', fontSize: 13, color: colors.fog }}>
                No major aspects calculated yet.
              </Text>
            </View>
          )
        ) : (
          /* Free user locked aspects */
          <Pressable
            onPress={() => setShowPaywall(true)}
            style={{
              backgroundColor: colors.cloud,
              borderRadius: 16,
              borderWidth: 1.5,
              borderStyle: 'dashed',
              borderColor: colors.mist,
              padding: 24,
              alignItems: 'center',
              gap: 10,
            }}
          >
            <LockIcon size={16} color={colors.fog} />
            <Text style={{ fontFamily: 'CormorantGaramond-Medium', fontSize: 18, color: colors.night, textAlign: 'center' }}>
              Planetary Aspects
            </Text>
            <Text style={{ fontFamily: 'Inter-Regular', fontSize: 14, color: colors.dusk, textAlign: 'center', lineHeight: 22 }}>
              See how your planets interact — trines, squares, conjunctions, and what they mean for you.
            </Text>
            <View style={{ backgroundColor: colors.sage, borderRadius: 100, paddingVertical: 12, paddingHorizontal: 24, marginTop: 4 }}>
              <Text style={{ fontFamily: 'Inter-Medium', fontSize: 14, color: 'white' }}>
                Unlock Premium →
              </Text>
            </View>
          </Pressable>
        )}

        {/* ── UNDERSTANDING YOUR CHART ── */}
        <ChartGuide />

      </ScrollView>

      <PaywallModal visible={showPaywall} onClose={() => setShowPaywall(false)} />
    </SafeAreaView>
  );
}

// ── ChartGuide: collapsible explainer ─────────────────────────────────────────

const CHART_GUIDE_VIEW_KEY = 'siderea_chart_guide_views';
const AUTO_EXPAND_THRESHOLD = 3;

const PLANET_LEGEND = [
  { symbol: '☉', name: 'Sun',     desc: 'Core identity, ego, vitality' },
  { symbol: '☽', name: 'Moon',    desc: 'Emotions, instincts, inner world' },
  { symbol: '↑',  name: 'Rising',  desc: 'Outward persona, first impressions' },
  { symbol: '☿', name: 'Mercury', desc: 'Mind, communication, perception' },
  { symbol: '♀', name: 'Venus',   desc: 'Love, beauty, what you value' },
  { symbol: '♂', name: 'Mars',    desc: 'Drive, desire, how you act' },
  { symbol: '♃', name: 'Jupiter', desc: 'Growth, luck, where you expand' },
  { symbol: '♄', name: 'Saturn',  desc: 'Discipline, limits, long-term lessons' },
];

function ChartGuide() {
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    async function checkViews() {
      try {
        const raw = await AsyncStorage.getItem(CHART_GUIDE_VIEW_KEY);
        const count = raw ? parseInt(raw, 10) : 0;
        const newCount = count + 1;
        await AsyncStorage.setItem(CHART_GUIDE_VIEW_KEY, String(newCount));
        if (newCount <= AUTO_EXPAND_THRESHOLD) {
          setExpanded(true);
        }
      } catch {
        setExpanded(true); // default open on AsyncStorage failure
      }
    }
    checkViews();
  }, []);

  return (
    <View>
      <Pressable
        onPress={() => setExpanded(e => !e)}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 4, marginBottom: expanded ? 10 : 0 }}
      >
        <View style={{ flex: 1, height: 1, backgroundColor: colors.mist }} />
        <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 10, color: colors.fog, letterSpacing: 2, textTransform: 'uppercase' }}>
          Understanding Your Chart
        </Text>
        <Text style={{ fontFamily: 'Inter-Regular', fontSize: 12, color: colors.fog }}>{expanded ? '▲' : '▼'}</Text>
        <View style={{ flex: 1, height: 1, backgroundColor: colors.mist }} />
      </Pressable>

      {expanded && (
        <View style={{ gap: 12 }}>
          <View style={{ backgroundColor: colors.cloud, borderRadius: 12, padding: 20, gap: 12 }}>
            <Text style={{ fontFamily: 'Inter-Regular', fontSize: 15, color: colors.dusk, lineHeight: 25 }}>
              Your birth chart is a snapshot of the sky at the exact moment you were born. Each planet represents a different part of your personality, and the sign it was in colors how that part of you expresses itself.
            </Text>
            <Text style={{ fontFamily: 'Inter-Regular', fontSize: 15, color: colors.dusk, lineHeight: 25 }}>
              The house each planet sits in shows where in your life that energy plays out — career, relationships, home, creativity, and more. No placement is "good" or "bad."
            </Text>
          </View>

          {/* Planet symbol legend */}
          <View style={{ backgroundColor: colors.cloud, borderRadius: 12, padding: 20, gap: 4 }}>
            <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 10, color: colors.fog, letterSpacing: 2, textTransform: 'uppercase', marginBottom: 10 }}>
              Planet Guide
            </Text>
            {PLANET_LEGEND.map(({ symbol, name, desc }) => (
              <View key={name} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12, paddingVertical: 6 }}>
                <Text style={{ fontSize: 18, color: name === 'Sun' ? colors.amber : colors.twilight, width: 24, textAlign: 'center' }}>
                  {symbol}
                </Text>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 13, color: colors.night }}>{name}</Text>
                  <Text style={{ fontFamily: 'Inter-Regular', fontSize: 12, color: colors.fog, lineHeight: 18 }}>{desc}</Text>
                </View>
              </View>
            ))}
          </View>
        </View>
      )}
    </View>
  );
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function SectionDivider({ label }: { label: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 4 }}>
      <View style={{ flex: 1, height: 1, backgroundColor: colors.mist }} />
      <Text style={{
        fontFamily: 'Inter-SemiBold',
        fontSize: 10,
        color: colors.fog,
        letterSpacing: 2,
        textTransform: 'uppercase',
      }}>
        {label}
      </Text>
      <View style={{ flex: 1, height: 1, backgroundColor: colors.mist }} />
    </View>
  );
}
