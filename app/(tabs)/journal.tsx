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
  // Returns "YYYY-MM" for grouping
  return dateStr.slice(0, 7);
}

interface MonthGroup {
  monthKey: string;
  days: { date: string; entries: JournalEntryType[] }[];
}

function groupByMonth(entries: JournalEntryType[]): MonthGroup[] {
  // Group by date first
  const dateMap = new Map<string, JournalEntryType[]>();
  for (const e of entries) {
    const list = dateMap.get(e.date) ?? [];
    list.push(e);
    dateMap.set(e.date, list);
  }

  // Sort dates descending
  const sortedDates = Array.from(dateMap.keys()).sort((a, b) => b.localeCompare(a));

  // Group dates by month
  const monthMap = new Map<string, { date: string; entries: JournalEntryType[] }[]>();
  for (const date of sortedDates) {
    const monthKey = getMonthKey(date);
    const days = monthMap.get(monthKey) ?? [];
    days.push({ date, entries: dateMap.get(date)! });
    monthMap.set(monthKey, days);
  }

  // Sort months descending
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
      <Text style={{ fontFamily: 'Inter-Medium', fontSize: 11, color: colors.fog }}>
        {formatEntryTime(entry.createdAt)}
      </Text>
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
  const savedOpacity = useRef(new Animated.Value(0)).current;

  const today = new Date().toISOString().split('T')[0];
  const todayEntries = entries.filter(e => e.date === today);
  const atFreeLimit = !user?.isPremium && todayEntries.length >= 1;
  const monthGroups = groupByMonth(entries);

  async function handleSave() {
    if (!user?.uid || !text.trim() || atFreeLimit || isSaving) return;
    setIsSaving(true);
    setSaveError(false);

    const entry: JournalEntryType = {
      id: `${today}_${Date.now()}`,
      userId: user.uid,
      date: today,
      content: text.trim(),
      ...(activePrompt ? { prompt: activePrompt } : {}),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    // Optimistic update — add immediately, remove on failure
    addEntry(entry);
    setText('');

    try {
      await saveJournalEntry(user.uid, entry);

      // "Saved ✓" animation
      Animated.sequence([
        Animated.timing(savedOpacity, { toValue: 1, duration: 200, useNativeDriver: true }),
        Animated.delay(1200),
        Animated.timing(savedOpacity, { toValue: 0, duration: 400, useNativeDriver: true }),
      ]).start();

    } catch {
      // Revert optimistic update and restore text
      removeEntry(entry.id);
      setText(entry.content);
      setSaveError(true);
      setTimeout(() => setSaveError(false), 3000);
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
          <View style={{ marginTop: 8 }}>
            <Text style={{ fontFamily: 'CormorantGaramond-Regular', fontSize: 28, color: colors.night }}>
              Journal
            </Text>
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

          {/* Write area */}
          {atFreeLimit ? (
            <Pressable
              onPress={() => setShowPaywall(true)}
              style={{ backgroundColor: colors.cloud, borderRadius: 12, padding: 24, alignItems: 'center', gap: 8 }}
            >
              <Text style={{ fontFamily: 'CormorantGaramond-Medium', fontSize: 20, color: colors.night }}>
                Unlimited Journaling
              </Text>
              <Text style={{ fontFamily: 'Inter-Regular', fontSize: 14, color: colors.dusk, textAlign: 'center', lineHeight: 22 }}>
                You've used today's free entry. Go Premium to write freely every day.
              </Text>
              <View style={{ backgroundColor: colors.twilight, borderRadius: 100, paddingVertical: 10, paddingHorizontal: 24, marginTop: 4 }}>
                <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 14, color: 'white' }}>Upgrade to Premium</Text>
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
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 12 }}>
                <Animated.Text style={{ fontFamily: 'Inter-Medium', fontSize: 13, color: colors.sage, opacity: savedOpacity }}>
                  Saved ✓
                </Animated.Text>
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
                  {/* Month header */}
                  <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 13, color: colors.night }}>
                    {formatMonthHeader(days[0].date)}
                  </Text>

                  {days.map(({ date, entries: dayEntries }) => (
                    <View key={date} style={{ gap: 8 }}>
                      {/* Day header */}
                      <Text style={{ fontFamily: 'Inter-Medium', fontSize: 11, color: colors.fog, letterSpacing: 0.5 }}>
                        {formatDayHeader(date)}
                      </Text>
                      {/* Entry cards */}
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
        </ScrollView>
      </KeyboardAvoidingView>

      <PaywallModal visible={showPaywall} onClose={() => setShowPaywall(false)} />
    </SafeAreaView>
  );
}
