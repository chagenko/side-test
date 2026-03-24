// ─── User ────────────────────────────────────────────────────────────────────

export interface UserProfile {
  uid?: string;
  email?: string;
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
  focus: string;
  doThis: string;      // "Embrace …"
  avoidThis: string;   // "Release …"
  reflection: string;
  intention: string;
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

// ─── Onboarding ──────────────────────────────────────────────────────────────

export type UserIntent =
  | 'self-discovery' | 'relationships' | 'career'
  | 'mental-health' | 'spirituality' | 'curiosity';
