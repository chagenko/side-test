import {
  ScrollView, View, Text, TextInput, Pressable,
  KeyboardAvoidingView, Platform, Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useState, useRef } from 'react';
import { useUserStore } from '../../lib/store/user-store';
import { useJournalStore } from '../../lib/store/journal-store';
import { saveJournalEntry } from '../../lib/firebase/firestore';
import { PaywallModal } from '../../components/PaywallModal';
import { CheckIcon } from '../../components/icons/CheckIcon';
import { LockIcon } from '../../components/icons/LockIcon';
import { SparkleIcon } from '../../components/icons/SparkleIcon';
import { FlameIcon } from '../../components/icons/FlameIcon';
import { colors } from '../../constants/colors';
import type { JournalEntry as JournalEntryType } from '../../types';

function formatDayHeader(dateStr: string): string {
  const d = new Date(dateStr + 'T12:00:00');
  return d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
}

function formatMonthHeader(dateStr: string): string {
  const d = new Date(dateStr + 'T12:00:00');
  return d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

function formatEntryTime(isoStr: string): string {
  const d = new Date(isoStr);
  return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
}

function getMonthKey(dateStr: string): string {
  return dateStr.slice(0, 7);
}

function calculateStreak(entries: JournalEntryType[]): number {
  if (entries.length === 0) return 0;
  const dates = new Set(entries.map(e => e.date));
  const today = new Date().toISOString().split('T')[0];
  let streak = 0;
  let current = new Date(today + 'T12:00:00');
  while (true) {
    const dateStr = current.toISOString().split('T')[0];
    if (dates.has(dateStr)) {
      streak++;
      current.setDate(current.getDate() - 1);
    } else {
      break;
    }
  }
  return streak;
}

interface MonthGroup {
  monthKey: string;
  days: { date: string; entries: JournalEntryType[] }[];
}

function groupByMonth(entries: JournalEntryType[]): MonthGroup[] {
  const dateMap = new Map<string, JournalEntryType[]>();
  for (const e of entries) {
    const list = dateMap.get(e.date) ?? [];
    list.push(e);
    dateMap.set(e.date, list);
  }

  const sortedDates = Array.from(dateMap.keys()).sort((a, b) => b.localeCompare(a));

  const monthMap = new Map<string, { date: string; entries: JournalEntryType[] }[]>();
  for (const date of sortedDates) {
    const monthKey = getMonthKey(date);
    const days = monthMap.get(monthKey) ?? [];
    days.push({ date, entries: dateMap.get(date)! });
    monthMap.set(monthKey, days);
  }

  return Array.from(monthMap.entries())
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([monthKey, days]) => ({ monthKey, days }));
}

function EntryCard({ entry }: { entry: JournalEntryType }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <Pressable
      onPress={() => setExpanded(e => !e)}
      style={{ backgroundColor: colors.linen, borderRadius: 10, padding: 14, gap: 6 }}
    >
      {/* Time label — with star badge if the entry has a prompt */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        {entry.prompt && (
          <SparkleIcon size={11} color={colors.twilight} />
        )}
        <Text style={{ fontFamily: 'Inter-Medium', fontSize: 11, color: entry.prompt ? colors.twilight : colors.fog }}>
          {formatEntryTime(entry.createdAt)}
        </Text>
      </View>

      {entry.prompt && (
        <Text style={{ fontFamily: 'CormorantGaramond-Italic', fontSize: 14, color: colors.fog, lineHeight: 20 }}>
          {entry.prompt}
        </Text>
      )}
      <Text
        style={{ fontFamily: 'Inter-Regular', fontSize: 15, color: colors.night, lineHeight: 24 }}
        numberOfLines={expanded ? undefined : 3}
      >
        {entry.content}
      </Text>
      {entry.content.length > 120 && (
        <Text style={{ fontFamily: 'Inter-Medium', fontSize: 12, color: colors.twilight }}>
          {expanded ? 'Show less' : 'Read more'}
        </Text>
      )}
    </Pressable>
  );
}

export default function JournalScreen() {
  const { user } = useUserStore();
  const { entries, activePrompt, addEntry, removeEntry } = useJournalStore();
  const [text, setText] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const [showPaywall, setShowPaywall] = useState(false);

  // "Saved ✓" lives outside the write area so it survives the paywall flip
  const savedOpacity = useRef(new Animated.Value(0)).current;

  const today = new Date().toISOString().split('T')[0];
  const todayEntries = entries.filter(e => e.date === today);
  const atFreeLimit = !user?.isPremium && todayEntries.length >= 1;
  const monthGroups = groupByMonth(entries);
  const streak = calculateStreak(entries);

  async function handleSave() {
    console.log('[Journal] handleSave called');
    console.log('[Journal] user:', user?.uid, 'isPremium:', user?.isPremium);
    console.log('[Journal] text length:', text.trim().length, 'atFreeLimit:', atFreeLimit, 'isSaving:', isSaving);

    if (!user?.uid) {
      console.log('[Journal] bailed — no user uid');
      return;
    }
    if (!text.trim()) {
      console.log('[Journal] bailed — empty text');
      return;
    }
    if (atFreeLimit) {
      console.log('[Journal] bailed — free limit reached');
      return;
    }
    if (isSaving) {
      console.log('[Journal] bailed — already saving');
      return;
    }

    setIsSaving(true);
    setSaveError(false);

    const uid = user.uid as string;
    const entry: JournalEntryType = {
      id: `${today}_${Date.now()}`,
      userId: uid,
      date: today,
      content: text.trim(),
      ...(activePrompt ? { prompt: activePrompt } : {}),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    console.log('[Journal] saving entry:', entry.id);

    // Optimistic update
    addEntry(entry);
    setText('');

    // Show "Saved ✓" immediately — before the write completes
    Animated.sequence([
      Animated.timing(savedOpacity, { toValue: 1, duration: 200, useNativeDriver: true }),
      Animated.delay(1500),
      Animated.timing(savedOpacity, { toValue: 0, duration: 400, useNativeDriver: true }),
    ]).start();

    try {
      await saveJournalEntry(uid, entry);
      console.log('[Journal] Firestore write succeeded');
    } catch (err) {
      console.error('[Journal] Firestore write failed:', err);
      // Revert optimistic update
      removeEntry(entry.id);
      setText(entry.content);
      setSaveError(true);
      // Stop the saved animation
      savedOpacity.stopAnimation();
      savedOpacity.setValue(0);
      setTimeout(() => setSaveError(false), 4000);
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.linen }}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={{ padding: 16, gap: 16 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Header */}
          <View style={{ marginTop: 8, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
            <Text style={{ fontFamily: 'CormorantGaramond-Regular', fontSize: 28, color: colors.night }}>
              Journal
            </Text>
            {streak > 0 && (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingBottom: 4 }}>
                <FlameIcon size={16} color={colors.amber} />
                <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 13, color: colors.amber }}>
                  {streak}
                </Text>
                <Text style={{ fontFamily: 'Inter-Regular', fontSize: 12, color: colors.fog }}>
                  {streak === 1 ? 'day' : 'days'}
                </Text>
              </View>
            )}
          </View>

          {/* Today's Prompt */}
          {activePrompt && (
            <View style={{ backgroundColor: colors.cloud, borderRadius: 12, padding: 16, gap: 4 }}>
              <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 10, color: colors.fog, letterSpacing: 2, textTransform: 'uppercase', marginBottom: 4 }}>
                Today's Prompt
              </Text>
              <Text style={{ fontFamily: 'CormorantGaramond-Italic', fontSize: 20, color: colors.night, lineHeight: 28 }}>
                {activePrompt}
              </Text>
            </View>
          )}

          {/* "Saved ✓" toast — rendered outside write area so it survives atFreeLimit flip */}
          <Animated.View
            pointerEvents="none"
            style={{ opacity: savedOpacity, alignItems: 'flex-end', marginTop: -8 }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
              <Text style={{ fontFamily: 'Inter-Medium', fontSize: 13, color: colors.sage }}>Saved</Text>
              <CheckIcon size={13} color={colors.sage} />
            </View>
          </Animated.View>

          {/* Write area */}
          {atFreeLimit ? (
            <Pressable
              onPress={() => setShowPaywall(true)}
              style={{ backgroundColor: colors.cloud, borderRadius: 12, padding: 24, alignItems: 'center', gap: 8 }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <CheckIcon size={13} color={colors.sage} />
                <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 13, color: colors.sage }}>
                  You've journaled today!
                </Text>
              </View>
              <Text style={{ fontFamily: 'CormorantGaramond-Medium', fontSize: 20, color: colors.night, textAlign: 'center' }}>
                Premium members get:
              </Text>
              <View style={{ alignSelf: 'stretch', gap: 6, marginVertical: 4 }}>
                {[
                  'Unlimited daily prompts',
                  'Prompts based on YOUR transits',
                  'AI reflections on your entries',
                ].map(feature => (
                  <View key={feature} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <Text style={{ fontFamily: 'Inter-Regular', fontSize: 13, color: colors.twilight }}>·</Text>
                    <Text style={{ fontFamily: 'Inter-Regular', fontSize: 13, color: colors.dusk }}>{feature}</Text>
                  </View>
                ))}
              </View>
              <View style={{ backgroundColor: colors.sage, borderRadius: 100, paddingVertical: 12, paddingHorizontal: 24, marginTop: 4 }}>
                <Text style={{ fontFamily: 'Inter-Medium', fontSize: 14, color: 'white' }}>Unlock Premium →</Text>
              </View>
            </Pressable>
          ) : (
            <View style={{ backgroundColor: colors.cloud, borderRadius: 12, padding: 16, gap: 12 }}>
              <TextInput
                value={text}
                onChangeText={t => { setText(t); setSaveError(false); }}
                multiline
                placeholder={activePrompt ? 'Reflect on the prompt above…' : 'What\'s on your mind today…'}
                placeholderTextColor={colors.fog}
                style={{
                  fontFamily: 'Inter-Regular',
                  fontSize: 15,
                  color: colors.night,
                  lineHeight: 25,
                  minHeight: 200,
                  textAlignVertical: 'top',
                }}
              />
              {saveError && (
                <Text style={{ fontFamily: 'Inter-Regular', fontSize: 13, color: colors.mars }}>
                  Couldn't save. Check your connection and try again.
                </Text>
              )}
              <View style={{ flexDirection: 'row', justifyContent: 'flex-end' }}>
                <Pressable
                  onPress={handleSave}
                  disabled={!text.trim() || isSaving}
                  style={({ pressed }) => ({
                    backgroundColor: !text.trim() || isSaving ? colors.mist : colors.night,
                    borderRadius: 100,
                    paddingVertical: 10,
                    paddingHorizontal: 24,
                    opacity: pressed ? 0.85 : 1,
                  })}
                >
                  <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 14, color: !text.trim() || isSaving ? colors.fog : colors.linen }}>
                    {isSaving ? 'Saving…' : 'Save Entry'}
                  </Text>
                </Pressable>
              </View>
            </View>
          )}

          {/* Past entries grouped by month then day */}
          {monthGroups.length > 0 && (
            <View style={{ gap: 24, marginTop: 8 }}>
              <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 10, color: colors.fog, letterSpacing: 2, textTransform: 'uppercase' }}>
                Past Entries
              </Text>
              {monthGroups.map(({ monthKey, days }) => (
                <View key={monthKey} style={{ gap: 16 }}>
                  <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 13, color: colors.night }}>
                    {formatMonthHeader(days[0].date)}
                  </Text>

                  {days.map(({ date, entries: dayEntries }) => (
                    <View key={date} style={{ gap: 8 }}>
                      <Text style={{ fontFamily: 'Inter-Medium', fontSize: 11, color: colors.fog, letterSpacing: 0.5 }}>
                        {formatDayHeader(date)}
                      </Text>
                      <View style={{ backgroundColor: colors.cloud, borderRadius: 12, padding: 4, gap: 2 }}>
                        {dayEntries.map((entry, i) => (
                          <View key={entry.id}>
                            <EntryCard entry={entry} />
                            {i < dayEntries.length - 1 && (
                              <View style={{ height: 1, backgroundColor: colors.mist, marginHorizontal: 10 }} />
                            )}
                          </View>
                        ))}
                      </View>
                    </View>
                  ))}
                </View>
              ))}
            </View>
          )}
          {/* Your Patterns — premium teaser */}
          {!user?.isPremium ? (
            <Pressable
              onPress={() => setShowPaywall(true)}
              style={{ backgroundColor: colors.cloud, borderRadius: 16, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.mist, padding: 24, alignItems: 'center', gap: 10, marginTop: 8 }}
            >
              <LockIcon size={16} color={colors.fog} />
              <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 10, color: colors.fog, letterSpacing: 2, textTransform: 'uppercase' }}>
                Your Patterns
              </Text>
              <Text style={{ fontFamily: 'CormorantGaramond-Medium', fontSize: 20, color: colors.night, textAlign: 'center' }}>
                How are your moods aligned with the stars?
              </Text>
              <Text style={{ fontFamily: 'Inter-Regular', fontSize: 14, color: colors.dusk, textAlign: 'center', lineHeight: 22 }}>
                Premium members get mood tracking correlated with their transits — see what cosmic weather affects you most.
              </Text>
              <View style={{ backgroundColor: colors.sage, borderRadius: 100, paddingVertical: 12, paddingHorizontal: 24, marginTop: 4 }}>
                <Text style={{ fontFamily: 'Inter-Medium', fontSize: 14, color: 'white' }}>
                  Unlock Premium →
                </Text>
              </View>
            </Pressable>
          ) : streak >= 3 ? (
            <View style={{ backgroundColor: colors.cloud, borderRadius: 12, padding: 20, gap: 8, marginTop: 8 }}>
              <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 10, color: colors.fog, letterSpacing: 2, textTransform: 'uppercase' }}>
                Your Patterns
              </Text>
              <Text style={{ fontFamily: 'CormorantGaramond-Medium', fontSize: 20, color: colors.night }}>
                {streak} day streak
              </Text>
              <Text style={{ fontFamily: 'Inter-Regular', fontSize: 14, color: colors.dusk, lineHeight: 22 }}>
                You're building a consistent practice. Keep going — patterns become clearer the longer you journal.
              </Text>
              {streak >= 7 && (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 }}>
                  <FlameIcon size={14} color={colors.amber} />
                  <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 13, color: colors.amber }}>
                    {streak >= 30 ? '30-day milestone!' : streak >= 14 ? '2-week milestone!' : '1-week milestone!'}
                  </Text>
                </View>
              )}
            </View>
          ) : null}

        </ScrollView>
      </KeyboardAvoidingView>

      <PaywallModal visible={showPaywall} onClose={() => setShowPaywall(false)} />
    </SafeAreaView>
  );
}
