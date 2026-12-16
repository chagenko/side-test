import { ScrollView, View, Text, TextInput, Pressable, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useEffect, useMemo, useState } from 'react';
import Svg, { Path, Line, Circle } from 'react-native-svg';
import { useUserStore } from '../../lib/store/user-store';
import { useJournalStore } from '../../lib/store/journal-store';
import { saveJournalEntry, deleteJournalEntry, getRecentCheckIns } from '../../lib/firebase/firestore';
import { PaywallModal } from '../../components/PaywallModal';
import { PremiumTeaserCard } from '../../components/PremiumTeaserCard';
import { MoodFaceIcon } from '../../components/icons/MoodFaceIcon';
import { StreakCard } from '../../components/StreakCard';
import { EntrySheet } from '../../components/journal/EntrySheet';
import { MoodMoonChart } from '../../components/journal/MoodMoonChart';
import { colors } from '../../constants/colors';
import { localDay } from '../../lib/date';
import { track } from '../../lib/analytics';
import { recordActivity } from '../../lib/guest-nudge';
import { getMoonPhase } from '../../lib/astro/moon-phase';
import { dailyPrompt, entryPreview, entryTitle, greeting, shortDate, type MoodPoint } from '../../lib/journal-display';
import type { DailyCheckIn, JournalEntry, MoodType } from '../../types';

/** Fine crescent with rays — the entry point to today's reflection. */
function MoonMark() {
  const c = colors.amber;
  return (
    <Svg width={150} height={64} viewBox="0 0 150 64" accessibilityElementsHidden>
      <Line x1={10} y1={34} x2={40} y2={34} stroke={c} strokeWidth={0.8} opacity={0.5} />
      <Line x1={110} y1={34} x2={140} y2={34} stroke={c} strokeWidth={0.8} opacity={0.5} />
      {Array.from({ length: 10 }, (_, i) => {
        const a = (-160 + i * 35.5) * Math.PI / 180;
        return <Line key={i} x1={75 + Math.cos(a) * 24} y1={32 + Math.sin(a) * 24} x2={75 + Math.cos(a) * 31} y2={32 + Math.sin(a) * 31} stroke={c} strokeWidth={1} opacity={0.55} strokeLinecap="round" />;
      })}
      <Path d="M79 15.5 A16.5 16.5 0 1 0 79 48.5 A21 21 0 0 1 79 15.5 Z" fill={c} opacity={0.85} />
      <Path d="M30 24 l1.6 4 4 1.6 -4 1.6 -1.6 4 -1.6 -4 -4 -1.6 4 -1.6 Z" fill={c} opacity={0.7} />
      <Circle cx={121} cy={30} r={1.6} fill={c} opacity={0.7} />
    </Svg>
  );
}

function Divider() {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 16 }} accessibilityElementsHidden>
      <View style={{ flex: 1, height: 1, backgroundColor: colors.mist }} />
      <Svg width={12} height={12} viewBox="-6 -6 12 12"><Path d="M0 -6 C0.6 -1 1 -0.6 6 0 C1 0.6 0.6 1 0 6 C-0.6 1 -1 0.6 -6 0 C-1 -0.6 -0.6 -1 0 -6Z" fill={colors.amber} /></Svg>
      <View style={{ flex: 1, height: 1, backgroundColor: colors.mist }} />
    </View>
  );
}

function TimelineCard({ entry, mood, onPress }: { entry: JournalEntry; mood?: MoodType; onPress: () => void }) {
  const { month, day } = shortDate(entry.date);
  const title = entryTitle(entry.content);
  const preview = entryPreview(entry.content, entry.prompt);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${month} ${day}: ${title}`}
      style={({ pressed }) => ({ flexDirection: 'row', gap: 14, alignItems: 'center', backgroundColor: colors.linen, borderRadius: 16, borderWidth: 1, borderColor: colors.mist, padding: 16, opacity: pressed ? 0.85 : 1 })}
    >
      <View style={{ width: 40, alignItems: 'center' }}>
        <Text style={{ fontFamily: 'Inter-Medium', fontSize: 11, color: colors.dusk, letterSpacing: 1 }}>{month}</Text>
        <Text style={{ fontFamily: 'CormorantGaramond-Medium', fontSize: 26, color: colors.night, lineHeight: 30 }}>{day}</Text>
      </View>
      <View style={{ flex: 1, gap: 3 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Text numberOfLines={1} style={{ flex: 1, fontFamily: 'CormorantGaramond-Italic', fontSize: 19, color: colors.night }}>{title}</Text>
          {mood && <MoodFaceIcon mood={mood} size={22} active />}
        </View>
        {!!preview && <Text numberOfLines={2} style={{ fontFamily: 'Inter-Regular', fontSize: 13, lineHeight: 19, color: colors.dusk }}>{preview}</Text>}
      </View>
      <Svg width={10} height={16} viewBox="0 0 10 16" accessibilityElementsHidden><Path d="M2 2l6 6-6 6" stroke={colors.fog} strokeWidth={1.6} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>
    </Pressable>
  );
}

function SkeletonCard() {
  return <View style={{ height: 82, borderRadius: 16, backgroundColor: colors.cloud, opacity: 0.7 }} />;
}

export default function JournalScreen() {
  const { user } = useUserStore();
  const { entries, activePrompt, addEntry, removeEntry, isLoading } = useJournalStore();
  const [text, setText] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [justSaved, setJustSaved] = useState(false);
  const [showPaywall, setShowPaywall] = useState(false);
  const [openEntry, setOpenEntry] = useState<JournalEntry | null>(null);
  const [checkins, setCheckins] = useState<DailyCheckIn[]>([]);

  const today = localDay();
  const isPremium = user?.isPremium === true;
  const prompt = activePrompt ?? dailyPrompt(today);
  const atFreeLimit = !isPremium && entries.some(e => e.date === today);
  const sorted = useMemo(() => [...entries].sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [entries]);
  const moodByDay = useMemo(() => new Map(checkins.filter(c => c.mood).map(c => [c.date, c.mood as MoodType])), [checkins]);
  const moodPoints: MoodPoint[] = useMemo(() => checkins
    .filter(c => typeof c.valence === 'number' || c.mood)
    .map(c => ({
      date: c.date,
      valence: c.valence ?? ({ happy: 5, calm: 4, neutral: 3, sad: 2, frustrated: 1 } as Record<string, number>)[c.mood as string] ?? 3,
      phase: getMoonPhase(new Date(`${c.date}T12:00:00`)).phase,
    })), [checkins]);

  useEffect(() => {
    if (!user?.uid || !user.healthDataConsent) return;
    getRecentCheckIns(user.uid, 30).then(setCheckins).catch(() => setCheckins([]));
  }, [user?.uid, user?.healthDataConsent]);

  const now = new Date();
  const dateLabel = now.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).toUpperCase();

  async function handleSave() {
    if (!user?.uid || !text.trim() || atFreeLimit || isSaving) return;
    setIsSaving(true);
    setSaveError(null);
    const entry: JournalEntry = {
      id: `${today}_${Date.now()}`,
      userId: user.uid,
      date: today,
      content: text.trim(),
      ...(prompt ? { prompt } : {}),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    addEntry(entry);                 // appears at the top of the timeline immediately
    const draft = text;
    setText('');
    try {
      await saveJournalEntry(user.uid, entry);
      track('journal_saved', { withPrompt: !!entry.prompt, length: entry.content.length });
      recordActivity('journal');
      setJustSaved(true);
      setTimeout(() => setJustSaved(false), 2000);
    } catch {
      removeEntry(entry.id);
      setText(draft);                // never lose what the user wrote
      setSaveError("Couldn't save your entry. Your text is still here — check your connection and try again.");
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete(id: string) {
    const e = entries.find(x => x.id === id);
    setOpenEntry(null);
    removeEntry(id);
    if (!user?.uid) return;
    try { await deleteJournalEntry(user.uid, id); } catch { if (e) addEntry(e); }
  }

  const patterns = isPremium
    ? <MoodMoonChart points={moodPoints} />
    : (
      <PremiumTeaserCard
        label="Your patterns"
        title="Your moods, written in the stars"
        body="Discover how your moods move with your transits."
        chip="Mood × Moon · 30 days"
        preview="curve"
        onPress={() => { track('paywall_viewed', { from: 'journal_patterns' }); setShowPaywall(true); }}
      />
    );

  const recent = sorted.slice(0, 3);
  const older = sorted.slice(3);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.linen }} edges={['top']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40, gap: 14 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          {/* Header */}
          <View style={{ marginTop: 12, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
            <Text style={{ fontFamily: 'CormorantGaramond-Regular', fontSize: 36, color: colors.night }}>Journal</Text>
            <View style={{ paddingBottom: 6 }}><StreakCard user={user} compact /></View>
          </View>

          <View style={{ gap: 4 }}>
            <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 11, color: colors.dusk, letterSpacing: 2 }}>TODAY · {dateLabel}</Text>
            <Text style={{ fontFamily: 'CormorantGaramond-Italic', fontSize: 30, color: colors.night }}>{greeting(now.getHours())}</Text>
            <Text style={{ fontFamily: 'Inter-Regular', fontSize: 15, lineHeight: 22, color: colors.dusk }}>A moment to reflect, realign, and record what's unfolding.</Text>
          </View>

          {/* Reflection */}
          <View style={{ alignItems: 'center', marginTop: 6 }}>
            <MoonMark />
            <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 11, color: colors.amber, letterSpacing: 2.5, marginTop: 6 }}>TODAY'S REFLECTION</Text>
            <Text style={{ fontFamily: 'CormorantGaramond-Italic', fontSize: 25, lineHeight: 31, color: colors.night, textAlign: 'center', marginTop: 8, paddingHorizontal: 12 }}>{prompt}</Text>
            <View style={{ alignSelf: 'stretch', paddingHorizontal: 50 }}><Divider /></View>
          </View>

          {/* Write */}
          {atFreeLimit ? (
            <Pressable onPress={() => setShowPaywall(true)} accessibilityRole="button" style={{ backgroundColor: colors.cloud, borderRadius: 18, padding: 20, gap: 6 }}>
              <Text style={{ fontFamily: 'CormorantGaramond-Medium', fontSize: 20, color: colors.night }}>Today's page is written.</Text>
              <Text style={{ fontFamily: 'Inter-Regular', fontSize: 14, lineHeight: 21, color: colors.dusk }}>Come back tomorrow for a new reflection, or write as often as you like with Premium.</Text>
              <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 14, color: colors.sage, marginTop: 4 }}>Unlimited journaling →</Text>
            </Pressable>
          ) : (
            <View style={{ backgroundColor: colors.cloud, borderRadius: 18, padding: 16, minHeight: 150 }}>
              <TextInput
                value={text}
                onChangeText={t => { setText(t); if (saveError) setSaveError(null); }}
                placeholder="Write your thoughts, feelings, or insights…"
                placeholderTextColor={colors.fog}
                multiline
                textAlignVertical="top"
                accessibilityLabel="Journal entry"
                style={{ minHeight: 90, fontFamily: 'Inter-Regular', fontSize: 16, lineHeight: 24, color: colors.night, ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : {}) }}
              />
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 12, marginTop: 8 }}>
                {justSaved && <Text style={{ fontFamily: 'Inter-Medium', fontSize: 13, color: colors.sage }}>Saved</Text>}
                <Pressable
                  onPress={handleSave}
                  disabled={!text.trim() || isSaving}
                  accessibilityRole="button"
                  accessibilityState={{ disabled: !text.trim() || isSaving }}
                  style={({ pressed }) => ({ backgroundColor: text.trim() ? colors.sage : colors.mist, borderRadius: 100, paddingVertical: 12, paddingHorizontal: 22, opacity: pressed ? 0.85 : 1 })}
                >
                  <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 15, color: text.trim() ? 'white' : colors.fog }}>{isSaving ? 'Saving…' : 'Save Entry'}</Text>
                </Pressable>
              </View>
            </View>
          )}
          {saveError && <Text style={{ fontFamily: 'Inter-Regular', fontSize: 13, lineHeight: 19, color: colors.mars }}>{saveError}</Text>}

          {/* Timeline */}
          <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 11, color: colors.dusk, letterSpacing: 2.5, marginTop: 16 }}>YOUR JOURNAL TIMELINE</Text>
          {isLoading && entries.length === 0 ? (
            <><SkeletonCard /><SkeletonCard /></>
          ) : sorted.length === 0 ? (
            <View style={{ backgroundColor: colors.cloud, borderRadius: 16, padding: 20, gap: 6 }}>
              <Text style={{ fontFamily: 'CormorantGaramond-Medium', fontSize: 20, color: colors.night }}>Your first page is waiting.</Text>
              <Text style={{ fontFamily: 'Inter-Regular', fontSize: 14, lineHeight: 21, color: colors.dusk }}>A few honest lines are enough. Over time, your entries become a map of how you move through your life.</Text>
            </View>
          ) : (
            recent.map(e => <TimelineCard key={e.id} entry={e} mood={moodByDay.get(e.date)} onPress={() => setOpenEntry(e)} />)
          )}

          {/* Patterns: after the most recent entries */}
          <View style={{ marginTop: 6 }}>{patterns}</View>

          {older.map(e => <TimelineCard key={e.id} entry={e} mood={moodByDay.get(e.date)} onPress={() => setOpenEntry(e)} />)}
        </ScrollView>
      </KeyboardAvoidingView>

      <EntrySheet entry={openEntry} mood={openEntry ? moodByDay.get(openEntry.date) : undefined} onClose={() => setOpenEntry(null)} onDelete={handleDelete} />
      <PaywallModal visible={showPaywall} onClose={() => setShowPaywall(false)} />
    </SafeAreaView>
  );
}
