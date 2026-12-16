import { View, Text, Pressable, TextInput } from 'react-native';
import { useState, useEffect, useRef } from 'react';
import { colors } from '../constants/colors';
import { MoodFaceIcon } from './icons/MoodFaceIcon';
import { CheckIcon } from './icons/CheckIcon';
import { HealthConsentSheet } from './HealthConsentSheet';
import { saveCheckIn, getCheckIn } from '../lib/firebase/firestore';
import { useUserStore } from '../lib/store/user-store';
import { localDay } from '../lib/date';
import { track } from '../lib/analytics';
import type { MoodType, DailyCheckIn, CheckInTag } from '../types';

const MOODS: { type: MoodType; label: string }[] = [
  { type: 'happy',      label: 'Happy' },
  { type: 'calm',       label: 'Calm' },
  { type: 'neutral',    label: 'Neutral' },
  { type: 'sad',        label: 'Sad' },
  { type: 'frustrated', label: 'Frustrated' },
];

const TAGS: { type: CheckInTag; label: string }[] = [
  { type: 'sleep',         label: 'Sleep' },
  { type: 'work',          label: 'Work' },
  { type: 'relationships', label: 'Relationships' },
  { type: 'body',          label: 'Body' },
  { type: 'creativity',    label: 'Creativity' },
];

const NOTE_MAX = 280;

interface Props {
  userId: string;
}

/**
 * Two taps (mood + energy) save the check-in. Tags and a one-line note are optional.
 * Editable all day (local day). Streak + server enrichment happen in the rituals trigger.
 */
export function MoodCheckIn({ userId }: Props) {
  const { user } = useUserStore();
  const [day, setDay] = useState(localDay());
  const [mood, setMood] = useState<MoodType | undefined>();
  const [energy, setEnergy] = useState<number | undefined>();
  const [tags, setTags] = useState<CheckInTag[]>([]);
  const [note, setNote] = useState('');
  const [savedOnce, setSavedOnce] = useState(false);
  const [editing, setEditing] = useState(true);
  const [showDetails, setShowDetails] = useState(false);
  const [showConsent, setShowConsent] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const createdAt = useRef<string | null>(null);
  const hasConsent = !!user?.healthDataConsent;

  // New local day while the app is open → fresh check-in
  useEffect(() => {
    const id = setInterval(() => {
      const d = localDay();
      if (d !== day) setDay(d);
    }, 60_000);
    return () => clearInterval(id);
  }, [day]);

  useEffect(() => {
    setMood(undefined); setEnergy(undefined); setTags([]); setNote('');
    setSavedOnce(false); setEditing(true); createdAt.current = null;
    getCheckIn(userId, day).then(existing => {
      if (!existing) return;
      setMood(existing.mood);
      setEnergy(existing.energy);
      setTags(existing.tags ?? []);
      setNote(existing.note ?? '');
      createdAt.current = existing.createdAt;
      if (existing.mood && existing.energy) { setSavedOnce(true); setEditing(false); }
    }).catch(() => null);
  }, [userId, day]);

  async function persist(next: { mood?: MoodType; energy?: number; tags?: CheckInTag[]; note?: string }, consentJustGiven = false) {
    const m = next.mood ?? mood;
    const e = next.energy ?? energy;
    if (!m || !e) return;
    if (!hasConsent && !consentJustGiven) { setShowConsent(true); return; }
    const now = new Date().toISOString();
    const isEdit = savedOnce;
    createdAt.current = createdAt.current ?? now;
    const checkIn: DailyCheckIn = {
      userId,
      date: day,
      mood: m,
      energy: e,
      tags: next.tags ?? tags,
      note: (next.note ?? note).trim().slice(0, NOTE_MAX) || undefined,
      createdAt: createdAt.current,
      updatedAt: now,
    };
    try {
      await saveCheckIn(userId, checkIn);
      setSaveFailed(false);
      if (!isEdit) setEditing(false);
      setSavedOnce(true);
      track('checkin_saved', { edited: isEdit, tags: checkIn.tags?.length ?? 0, hasNote: !!checkIn.note });
    } catch {
      setSaveFailed(true);
    }
  }

  function pickMood(m: MoodType) { setMood(m); persist({ mood: m }); }
  function pickEnergy(e: number) { setEnergy(e); persist({ energy: e }); }
  function toggleTag(t: CheckInTag) {
    const next = tags.includes(t) ? tags.filter(x => x !== t) : [...tags, t];
    setTags(next);
    if (savedOnce) persist({ tags: next });
  }

  const consentSheet = (
    <HealthConsentSheet
      visible={showConsent}
      userId={userId}
      onClose={() => setShowConsent(false)}
      onGranted={() => { setShowConsent(false); persist({}, true); }}
    />
  );

  if (savedOnce && !editing) {
    const label = MOODS.find(x => x.type === mood)?.label ?? '';
    return (
      <>
        <Pressable
          onPress={() => setEditing(true)}
          accessibilityRole="button"
          accessibilityLabel={`Check-in saved: ${label}, energy ${energy} of 5. Tap to edit.`}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 10 }}
        >
          <CheckIcon size={14} color={colors.sage} />
          {mood && <MoodFaceIcon mood={mood} size={22} active />}
          <Text style={{ fontFamily: 'Inter-Medium', fontSize: 14, color: colors.night }}>{label}</Text>
          <Text style={{ fontFamily: 'Inter-Regular', fontSize: 14, color: colors.dusk }}>· Energy {energy}/5</Text>
          <Text style={{ fontFamily: 'Inter-Medium', fontSize: 13, color: colors.twilight, marginLeft: 'auto' }}>Edit</Text>
        </Pressable>
        {consentSheet}
      </>
    );
  }

  return (
    <View style={{ backgroundColor: colors.cloud, borderRadius: 16, padding: 20, gap: 16 }}>
      <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 11, color: colors.fog, letterSpacing: 2, textTransform: 'uppercase' }}>
        Daily Check-In
      </Text>

      <View style={{ gap: 10 }}>
        <Text style={{ fontFamily: 'Inter-Medium', fontSize: 15, color: colors.night }}>How are you feeling?</Text>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          {MOODS.map(({ type, label }) => (
            <Pressable
              key={type}
              onPress={() => pickMood(type)}
              accessibilityRole="button"
              accessibilityState={{ selected: mood === type }}
              accessibilityLabel={label}
              hitSlop={6}
              style={{ alignItems: 'center', gap: 6, minWidth: 48 }}
            >
              <MoodFaceIcon mood={type} size={38} active={mood === type} />
              <Text style={{ fontFamily: 'Inter-Regular', fontSize: 11, color: mood === type ? colors.night : colors.fog }}>{label}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      <View style={{ gap: 10 }}>
        <Text style={{ fontFamily: 'Inter-Medium', fontSize: 15, color: colors.night }}>Energy</Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {[1, 2, 3, 4, 5].map(level => (
            <Pressable
              key={level}
              onPress={() => pickEnergy(level)}
              accessibilityRole="button"
              accessibilityLabel={`Energy ${level} of 5`}
              accessibilityState={{ selected: energy === level }}
              style={{ flex: 1, height: 44, justifyContent: 'center' }}
            >
              <View style={{ height: 8, borderRadius: 4, backgroundColor: energy !== undefined && level <= energy ? colors.sage : colors.mist }} />
            </Pressable>
          ))}
        </View>
        <Text style={{ fontFamily: 'Inter-Regular', fontSize: 12, color: colors.fog, textAlign: 'right' }}>
          {energy !== undefined ? `${energy}/5` : 'Low → High'}
        </Text>
      </View>

      {!showDetails ? (
        <Pressable onPress={() => setShowDetails(true)} accessibilityRole="button">
          <Text style={{ fontFamily: 'Inter-Medium', fontSize: 14, color: colors.twilight }}>+ Add what shaped your day</Text>
        </Pressable>
      ) : (
        <View style={{ gap: 12 }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {TAGS.map(({ type, label }) => {
              const on = tags.includes(type);
              return (
                <Pressable
                  key={type}
                  onPress={() => toggleTag(type)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  style={{ paddingVertical: 8, paddingHorizontal: 14, borderRadius: 100, borderWidth: 1.5, borderColor: on ? colors.sage : colors.mist, backgroundColor: on ? colors.sage + '1A' : 'transparent' }}
                >
                  <Text style={{ fontFamily: 'Inter-Medium', fontSize: 13, color: on ? colors.night : colors.dusk }}>{label}</Text>
                </Pressable>
              );
            })}
          </View>
          <TextInput
            value={note}
            onChangeText={t => setNote(t.slice(0, NOTE_MAX))}
            onEndEditing={() => savedOnce && persist({ note })}
            placeholder="One line about today (optional)"
            placeholderTextColor={colors.fog}
            maxLength={NOTE_MAX}
            style={{ backgroundColor: colors.linen, borderRadius: 12, padding: 14, fontFamily: 'Inter-Regular', fontSize: 15, color: colors.night, borderWidth: 1, borderColor: colors.mist }}
          />
          {savedOnce && (
            <Pressable onPress={() => { persist({ note }); setEditing(false); }} accessibilityRole="button" style={{ alignSelf: 'flex-end' }}>
              <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 14, color: colors.sage }}>Done</Text>
            </Pressable>
          )}
        </View>
      )}

      {saveFailed && (
        <Text style={{ fontFamily: 'Inter-Regular', fontSize: 13, color: colors.mars }}>
          Not saved yet — check your connection. We will try again on your next tap.
        </Text>
      )}
      {consentSheet}
    </View>
  );
}
