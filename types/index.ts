// ─── User ────────────────────────────────────────────────────────────────────

export interface UserProfile {
  uid?: string;
  email?: string;
  isGuest?: boolean;
  password?: string;          // Held in memory only during onboarding, never persisted
  displayName?: string;
  birthDate?: string;         // ISO date: YYYY-MM-DD
  birthTime?: string;         // HH:MM, or undefined if unknown
  birthTimezone?: string;     // IANA timezone e.g. "Europe/Berlin"
  birthLat?: number;
  birthLon?: number;
  birthCity?: string;
  birthCountry?: string;
  sunSign?: ZodiacSign;
  moonSign?: ZodiacSign;
  risingSign?: ZodiacSign;
  chartReady?: boolean;
  intents?: UserIntent[];
  createdAt?: string;         // ISO timestamp
  onboardingComplete?: boolean;
  isPremium?: boolean;
  subscriptionPlatform?: 'apple' | 'google';
  referralCode?: string;
  notificationsEnabled?: boolean;
  morningNotification?: boolean;
  eveningNotification?: boolean;
  transitAlerts?: boolean;
  pushToken?: string;
  premiumPromptShown?: boolean;
  askSidereaInterest?: boolean;
  askSidereaNotify?: boolean;
  timezone?: string;               // device IANA zone, used for local days
  streak?: import('../lib/streak').StreakState;   // server-owned
  healthDataConsent?: HealthDataConsent | null;
  soulSeason?: import('../lib/soul-season').SoulSeasonAnchor;   // server-owned
  privacyConsent?: PrivacyConsent;
  analyticsOptOut?: boolean;
  premiumPassUntil?: number;      // server-owned: ms epoch, 24 h Premium day after a 3-day rhythm
  premiumPassUsed?: boolean;      // server-owned
  premiumPassActive?: boolean;    // client-derived, never written
  paidPremium?: boolean;          // client-derived: the stored isPremium (subscription)
  pushPrefs?: PushPrefs;
  pushHour?: number;              // local hour for the daily push, default 8
  lastOpenedAt?: number;          // ms epoch, written on app foreground (push auto-pause)
  streakCurrent?: number;
  streakLongest?: number;
  streakLastEntryDate?: string;  // YYYY-MM-DD
}

export interface PushPrefs {
  daily?: boolean;      // morning reading
  rituals?: boolean;    // streak reminder, milestones
  sky?: boolean;        // new/full moon, major transits
  insights?: boolean;   // weekly, Soul Season, patterns
  account?: boolean;    // premium day, save-your-chart, trial
}

// ─── Astrology ───────────────────────────────────────────────────────────────

export type ZodiacSign =
  | 'aries' | 'taurus' | 'gemini' | 'cancer'
  | 'leo' | 'virgo' | 'libra' | 'scorpio'
  | 'sagittarius' | 'capricorn' | 'aquarius' | 'pisces';

export type Planet =
  | 'sun' | 'moon' | 'mercury' | 'venus' | 'mars'
  | 'jupiter' | 'saturn' | 'uranus' | 'neptune' | 'pluto';

export type House = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;

export type AspectType =
  | 'conjunction' | 'sextile' | 'square' | 'trine' | 'opposition';

export interface PlanetPosition {
  planet: Planet;
  sign: ZodiacSign;
  degree: number;
  house?: House;
  retrograde: boolean;
}

export interface Aspect {
  planet1: Planet;
  planet2: Planet;
  type: AspectType;
  orb: number;
  applying: boolean;
}

export interface HouseCusp {
  house: House;
  sign: ZodiacSign;
  degree: number;
}

export interface NatalChart {
  userId: string;
  positions: PlanetPosition[];
  aspects: Aspect[];
  ascendant: ZodiacSign;
  ascendantDegree: number;
  midheaven: ZodiacSign;
  midheavenDegree: number;
  houses: HouseCusp[];
  generatedAt: string;  // ISO timestamp
}

// ─── Moon ────────────────────────────────────────────────────────────────────

export type MoonPhase =
  | 'new' | 'waxingCrescent' | 'firstQuarter' | 'waxingGibbous'
  | 'full' | 'waningGibbous' | 'lastQuarter' | 'waningCrescent';

export interface MoonPhaseInfo {
  phase: MoonPhase;
  illumination: number;  // 0–1
  date: string;
}

// ─── Transits ────────────────────────────────────────────────────────────────

export interface Transit {
  transitingPlanet: Planet;
  natalPlanet: Planet;
  aspectType: AspectType;
  exactDate: string;
  orb: number;
  significance: 'major' | 'minor';
  isApplying: boolean;
}

// ─── Readings ────────────────────────────────────────────────────────────────

export interface ReadingContent {
  headline: string;
  energy: string;
  energyContext?:        string; // e.g. "Sun □ Saturn · House 10 · Purpose"
  focus: string;
  doThis: string;      // "Embrace …"
  avoidThis: string;   // "Release …"
  reflection: string;
  intention: string;
  // Premium life-area sections (optional — old cached readings without them still render)
  relationships?:        string;
  relationshipsContext?: string; // e.g. "Venus △ Jupiter · House 7 · Partnerships"
  career?:               string;
  careerContext?:        string; // e.g. "Mars ☌ Saturn · House 10 · Ambition"
  innerWorld?:           string;
  innerWorldContext?:    string; // e.g. "Moon in Pisces · House 12 · Depths"
}

export interface DailyReading extends ReadingContent {
  userId: string;
  date: string;        // YYYY-MM-DD
  isPremium: boolean;
  generatedAt: string;
}

export interface GenericHoroscope extends ReadingContent {
  sign: ZodiacSign;
  date: string;
  generatedAt: string;
}

export interface WeeklyReading {
  userId: string;
  weekStartDate: string;    // YYYY-MM-DD (Monday)
  dateRange: string;        // "March 24 – March 30, 2026"
  weekTitle: string;
  overview: string;
  firstHalf: string;
  secondHalf: string;
  keyTransit: string;
  challenge: string;
  opportunity: string;
  weeklyReflection: string;
  weeklyIntention: string;
  generatedAt: string;      // ISO timestamp
}

export interface UpcomingTransit {
  date: string;             // YYYY-MM-DD of projected exact date
  daysFromNow: number;
  transitPlanet: string;
  aspect: string;
  natalPlanet: string;
  house?: number;
  houseLabel?: string;
  significance: 'high' | 'medium' | 'low';
  summary: string;
  orb: number;
}

// ─── Journal ─────────────────────────────────────────────────────────────────

export interface JournalEntry {
  id: string;
  userId: string;
  date: string;         // YYYY-MM-DD
  content: string;
  prompt?: string;
  transitContext?: string;
  createdAt: string;
  updatedAt: string;
}

// ─── Check-ins & Streaks ─────────────────────────────────────────────────────

export type MoodType = 'calm' | 'happy' | 'neutral' | 'sad' | 'frustrated';

export type CheckInTag = 'sleep' | 'work' | 'relationships' | 'body' | 'creativity';

export interface DailyCheckIn {
  userId: string;
  date: string;        // LOCAL day YYYY-MM-DD (lib/date.ts → localDay)
  mood?: MoodType;
  energy?: number;     // 1–5
  tags?: CheckInTag[];
  note?: string;       // max 280 chars
  createdAt: string;
  updatedAt: string;
  // Server-owned (rituals trigger) — never written by the app
  valence?: number;    // 1–5 derived from mood
  transitIds?: string[];
  moonPhase?: string;
}

export interface PrivacyConsent {
  version: number;     // bump when the privacy text changes → users see the screen once more
  at: string;
  analytics: boolean;
  moodData: boolean;
}

export interface HealthDataConsent {
  version: number;     // bump when the consent text changes
  at: string;          // ISO timestamp
}

// ─── Onboarding ──────────────────────────────────────────────────────────────

export type UserIntent =
  | 'self-discovery' | 'relationships' | 'career'
  | 'mental-health' | 'spirituality' | 'curiosity';
