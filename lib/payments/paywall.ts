/**
 * Paywall logic — determines what free vs premium users can access.
 * Soft paywall: free users see that premium content exists, never hard-blocked.
 */

export type PremiumFeature =
  | 'personalizedReading'
  | 'fullChart'
  | 'unlimitedJournal'
  | 'weeklyDeepDive'
  | 'transitAlerts'
  | 'transitExplanation';

// Free tier limits
const FREE_JOURNAL_ENTRIES_PER_DAY = 1;

export function canAccess(feature: PremiumFeature, isPremium: boolean): boolean {
  if (isPremium) return true;

  switch (feature) {
    case 'personalizedReading':  return false;
    case 'fullChart':            return false;
    case 'unlimitedJournal':     return false;
    case 'weeklyDeepDive':       return false;
    case 'transitAlerts':        return false;
    case 'transitExplanation':   return false;
    default:                     return false;
  }
}

export function journalEntryCount(isPremium: boolean): number {
  return isPremium ? Infinity : FREE_JOURNAL_ENTRIES_PER_DAY;
}

export const paywallCopy: Record<PremiumFeature, { title: string; description: string }> = {
  personalizedReading: {
    title: 'Your Personal Reading',
    description: 'Get a reading tailored to your exact natal chart, not just your sun sign.',
  },
  fullChart: {
    title: 'Full Natal Chart',
    description: 'Explore all 10 planets, houses, and aspects in your chart.',
  },
  unlimitedJournal: {
    title: 'Unlimited Journaling',
    description: 'Write freely every day with transit-inspired prompts.',
  },
  weeklyDeepDive: {
    title: 'Weekly Deep Dive',
    description: 'A detailed reading for each week ahead, with day-by-day guidance.',
  },
  transitAlerts: {
    title: 'Transit Alerts',
    description: 'Get notified when a significant transit is approaching.',
  },
  transitExplanation: {
    title: 'Transit Explanations',
    description: 'Tap any transit to understand exactly what it means for you.',
  },
};
