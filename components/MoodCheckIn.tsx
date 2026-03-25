import { View, Text, Pressable } from 'react-native';
import { useState, useEffect } from 'react';
import { colors } from '../constants/colors';
import { MoodFaceIcon } from './icons/MoodFaceIcon';
import { CheckIcon } from './icons/CheckIcon';
import { saveCheckIn, getCheckIn } from '../lib/firebase/firestore';
import type { MoodType, DailyCheckIn } from '../types';

const MOODS: { type: MoodType; label: string }[] = [
  { type: 'happy',      label: 'Happy' },
  { type: 'calm',       label: 'Calm' },
  { type: 'neutral',    label: 'Neutral' },
  { type: 'sad',        label: 'Sad' },
  { type: 'frustrated', label: 'Frustrated' },
];

interface Props {
  userId: string;
}

export function MoodCheckIn({ userId }: Props) {
  const today = new Date().toISOString().split('T')[0];
  const [mood, setMood] = useState<MoodType | undefined>();
  const [energy, setEnergy] = useState<number | undefined>();
  const [saved, setSaved] = useState(false);
  const [minimized, setMinimized] = useState(false);

  // Load today's existing check-in
  useEffect(() => {
    getCheckIn(userId, today).then(existing => {
      if (existing) {
        if (existing.mood) setMood(existing.mood);
        if (existing.energy) setEnergy(existing.energy);
        if (existing.mood && existing.energy) {
          setSaved(true);
          setMinimized(true);
        }
      }
    }).catch(() => null);
  }, [userId, today]);

  async function handleSave(newMood: MoodType | undefined, newEnergy: number | undefined) {
    if (!newMood || !newEnergy) return;
    if (saved) return;

    setSaved(true);
    setMinimized(true);

    const checkIn: DailyCheckIn = {
      userId,
      date: today,
      mood: newMood,
      energy: newEnergy,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await saveCheckIn(userId, checkIn).catch(() => null);
  }

  function handleMoodSelect(m: MoodType) {
    if (saved) return;
    setMood(m);
    handleSave(m, energy);
  }

  function handleEnergySelect(e: number) {
    if (saved) return;
    setEnergy(e);
    handleSave(mood, e);
  }

  if (minimized && saved) {
    return (
      <Pressable
        onPress={() => setMinimized(false)}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8 }}
      >
        <CheckIcon size={13} color={colors.sage} />
        <Text style={{ fontFamily: 'Inter-Medium', fontSize: 13, color: colors.sage }}>
          Check-in saved
        </Text>
        {mood && <MoodFaceIcon mood={mood} size={20} active />}
        {energy !== undefined && (
          <Text style={{ fontFamily: 'Inter-Regular', fontSize: 12, color: colors.fog, marginLeft: 2 }}>
            · Energy {energy}/5
          </Text>
        )}
      </Pressable>
    );
  }

  return (
    <View style={{ backgroundColor: colors.cloud, borderRadius: 12, padding: 16, gap: 14 }}>
      <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 10, color: colors.fog, letterSpacing: 2, textTransform: 'uppercase' }}>
        Daily Check-In
      </Text>

      {/* Mood selection */}
      <View style={{ gap: 8 }}>
        <Text style={{ fontFamily: 'Inter-Medium', fontSize: 13, color: colors.night }}>
          How are you feeling?
        </Text>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          {MOODS.map(({ type, label }) => (
            <Pressable
              key={type}
              onPress={() => handleMoodSelect(type)}
              disabled={saved}
              style={{ alignItems: 'center', gap: 4 }}
            >
              <MoodFaceIcon mood={type} size={36} active={mood === type} />
              <Text style={{
                fontFamily: 'Inter-Regular',
                fontSize: 10,
                color: mood === type ? colors.night : colors.fog,
              }}>
                {label}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      {/* Energy selection */}
      <View style={{ gap: 8 }}>
        <Text style={{ fontFamily: 'Inter-Medium', fontSize: 13, color: colors.night }}>
          Energy level
        </Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {[1, 2, 3, 4, 5].map(level => (
            <Pressable
              key={level}
              onPress={() => handleEnergySelect(level)}
              disabled={saved}
              style={{
                flex: 1,
                height: 8,
                borderRadius: 4,
                backgroundColor: energy !== undefined && level <= energy ? colors.sage : colors.mist,
              }}
            />
          ))}
        </View>
        <Text style={{ fontFamily: 'Inter-Regular', fontSize: 11, color: colors.fog, textAlign: 'right' }}>
          {energy !== undefined ? `${energy}/5` : 'tap to set'}
        </Text>
      </View>
    </View>
  );
}
