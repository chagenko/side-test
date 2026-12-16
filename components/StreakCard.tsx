import { View, Text } from 'react-native';
import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { colors } from '../constants/colors';
import { MoonIcon } from './icons/MoonIcon';
import { displayStreak, MILESTONES } from '../lib/streak';
import { localDay } from '../lib/date';
import { track } from '../lib/analytics';
import type { UserProfile } from '../types';

const SEEN_KEY = 'siderea_milestone_seen';

/**
 * Calm streak display: no red, no "lost". A milestone (lunar rhythm) is celebrated once.
 * `compact` = single line (Journal header), otherwise a card (Today).
 */
export function StreakCard({ user, compact = false }: { user: UserProfile | null; compact?: boolean }) {
  const today = localDay();
  const d = displayStreak(user?.streak, today, user?.isPremium === true);
  const [celebrate, setCelebrate] = useState<string | null>(null);

  const ms = user?.streak?.lastMilestone ?? null;
  const msDay = user?.streak?.lastMilestoneDay ?? null;
  useEffect(() => {
    if (!ms || msDay !== today) return;
    const key = `${ms}_${msDay}`;
    AsyncStorage.getItem(SEEN_KEY).then(seen => {
      if (seen === key) return;
      const label = MILESTONES.find(m => m.days === ms)?.label ?? `${ms} days`;
      setCelebrate(label);
      track('streak_milestone', { days: ms });
      AsyncStorage.setItem(SEEN_KEY, key).catch(() => null);
    }).catch(() => null);
  }, [ms, msDay, today]);

  if (compact) {
    if (d.current === 0) return null;
    return (
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }} accessibilityLabel={`${d.current} day rhythm`}>
        <MoonIcon size={16} color={colors.amber} />
        <Text style={{ fontFamily: 'Inter-SemiBold', fontSize: 14, color: colors.night }}>{d.current}</Text>
        <Text style={{ fontFamily: 'Inter-Regular', fontSize: 13, color: colors.fog }}>{d.current === 1 ? 'day' : 'days'}</Text>
      </View>
    );
  }

  let line: string;
  if (d.current === 0) {
    line = d.longest > 0 ? `Your rhythm begins anew. Longest so far: ${d.longest} days.` : 'Check in or journal today to start your rhythm.';
  } else if (d.doneToday) {
    line = 'Today is part of your rhythm.';
  } else if (d.coveredByFreeze) {
    line = 'A pause day keeps your rhythm. Check in today to continue.';
  } else {
    line = 'Check in or journal today to keep your rhythm.';
  }

  return (
    <View style={{ backgroundColor: colors.cloud, borderRadius: 16, padding: 18, gap: 6 }}>
      {celebrate && (
        <Text style={{ fontFamily: 'CormorantGaramond-Medium', fontSize: 22, color: colors.amber }} accessibilityLiveRegion="polite">
          {celebrate}
        </Text>
      )}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <MoonIcon size={22} color={d.current > 0 ? colors.amber : colors.fog} />
        <Text style={{ fontFamily: 'CormorantGaramond-Medium', fontSize: 24, color: colors.night }}>
          {d.current} {d.current === 1 ? 'day' : 'days'}
        </Text>
        {d.longest > d.current && (
          <Text style={{ fontFamily: 'Inter-Regular', fontSize: 12, color: colors.fog, marginLeft: 'auto' }}>Longest {d.longest}</Text>
        )}
      </View>
      <Text style={{ fontFamily: 'Inter-Regular', fontSize: 14, color: colors.dusk, lineHeight: 21 }}>{line}</Text>
    </View>
  );
}
