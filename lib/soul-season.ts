/**
 * Soul Season — derived on the device from the server anchor (functions/src/soul-season.ts).
 * 8 phases of the progressed lunation cycle (D. Rudhyar), mapped symmetrically onto
 * 4 seasons × early/late. Full Moon = early autumn (harvest).
 */
export interface SoulSeasonAnchor {
  angle: number;
  ratePerYear: number;
  computedAt: string;
  approximate: boolean;
  version: 1;
}

export type Season = 'spring' | 'summer' | 'autumn' | 'winter';

export interface SoulPhase {
  key: string;
  astroName: string;     // Rudhyar's name, for level 2
  season: Season;
  half: 'early' | 'late';
  purpose: string;       // one line, level 1
  meaning: string;       // 3–4 easy sentences, "What does this mean?"
}

export const SOUL_PHASES: SoulPhase[] = [
  { key: 'new', astroName: 'new', season: 'spring', half: 'early',
    purpose: 'A time to plant something new.',
    meaning: "Something in your life is beginning, even if you can't see it yet. Like seeds under the soil, new ideas and wishes are forming. It's a good time to try things without needing to know where they lead. Be patient with yourself: roots grow before leaves do." },
  { key: 'crescent', astroName: 'crescent', season: 'spring', half: 'late',
    purpose: "A time to protect what's growing.",
    meaning: 'The new things you started now need care. Old habits or doubts may try to pull you back. Keep showing up for what matters to you, even in small steps. Every time you choose it again, it gets stronger.' },
  { key: 'first-quarter', astroName: 'first quarter', season: 'summer', half: 'early',
    purpose: 'A time to build and decide.',
    meaning: 'This is a season for action. You may feel ready to commit, take a stand or make a big decision. What you build now can carry you for years. Challenges are part of it: they show you what you really want.' },
  { key: 'gibbous', astroName: 'gibbous', season: 'summer', half: 'late',
    purpose: 'A time to refine and grow.',
    meaning: "Much is already in place, and now it's about making it better. You may want to learn, improve or ask for honest feedback. Small adjustments matter more than big changes. You are preparing for a moment when your work becomes visible." },
  { key: 'full', astroName: 'full', season: 'autumn', half: 'early',
    purpose: 'A time to harvest and be seen.',
    meaning: 'What you have worked on starts to show results. Relationships and how others see you can feel especially important now. You may see clearly what has worked and what has not. Enjoy the harvest, and notice what you want to keep.' },
  { key: 'disseminating', astroName: 'disseminating', season: 'autumn', half: 'late',
    purpose: "A time to share what you've harvested.",
    meaning: 'Over the past years you have gathered real experience. Now it wants to be passed on: through teaching, advising, creating or simply telling your story. You may notice that people come to you for advice more often. Sharing what you know is what gives this season its meaning.' },
  { key: 'last-quarter', astroName: 'last quarter', season: 'winter', half: 'early',
    purpose: 'A time to let go and reorient.',
    meaning: "Some roles, habits or beliefs no longer fit who you are becoming. This season asks you to look at them honestly. Letting go can feel uncomfortable, but it makes room. You don't need to know yet what comes next." },
  { key: 'balsamic', astroName: 'balsamic', season: 'winter', half: 'late',
    purpose: 'A time to rest and prepare.',
    meaning: 'A long cycle is coming to an end. You may feel quieter and more inward, and that is right for this time. Rest, reflect and finish what is still open. The next spring is already on its way.' },
];

export const SEASON_LABEL: Record<Season, string> = { spring: 'Spring', summer: 'Summer', autumn: 'Autumn', winter: 'Winter' };
const NEXT: Record<Season, Season> = { spring: 'summer', summer: 'autumn', autumn: 'winter', winter: 'spring' };
const YEAR_MS = 365.2422 * 86_400_000;

const SOUTHERN = ['Australia/', 'Pacific/Auckland', 'Pacific/Chatham', 'America/Argentina', 'America/Santiago', 'America/Sao_Paulo', 'America/Montevideo', 'America/Asuncion', 'Africa/Johannesburg', 'Africa/Maputo', 'Indian/Mauritius'];

/** Meteorological season where the user is (southern hemisphere guessed from the timezone). */
export function outsideSeason(date: Date, timeZone?: string | null): Season {
  const m = date.getMonth(); // 0 = Jan
  const north: Season = m <= 1 || m === 11 ? 'winter' : m <= 4 ? 'spring' : m <= 7 ? 'summer' : 'autumn';
  const south = !!timeZone && SOUTHERN.some(p => timeZone.startsWith(p));
  return south ? NEXT[NEXT[north]] : north;
}

export interface SoulSeasonView {
  phase: SoulPhase;
  phaseNumber: number;          // 1–8
  angle: number;                // now, 0–360
  progress: number;             // 0–1 through the whole cycle (for the 4-segment bar)
  phaseStartYear: number;
  nextSeason: Season;
  nextSeasonYear: number;
  cycleStartYear: number;
  nextCycleYear: number;
  approximate: boolean;
  headline: string;             // "Autumn"
  subline: string;              // "Late autumn · since 2026 · winter begins around 2029/30"
  contrast: string;             // "Outside it's winter. Inside you, it's autumn."
  howCalculated: string[];      // level 2 paragraphs
}

function yearAt(ms: number): number {
  return new Date(ms).getFullYear();
}

function aroundYear(ms: number): string {
  const d = new Date(ms);
  const y = d.getFullYear();
  // Within ~3 months of a year boundary, show both years: "2029/30"
  if (d.getMonth() >= 9) return `${y}/${String((y + 1) % 100).padStart(2, '0')}`;
  if (d.getMonth() <= 2) return `${y - 1}/${String(y % 100).padStart(2, '0')}`;
  return String(y);
}

export function deriveSoulSeason(anchor: SoulSeasonAnchor, now: Date = new Date(), timeZone?: string | null): SoulSeasonView {
  const t0 = Date.parse(anchor.computedAt);
  const rate = anchor.ratePerYear > 1 ? anchor.ratePerYear : 12.2;
  const yearsSince = (now.getTime() - t0) / YEAR_MS;
  const angle = ((anchor.angle + rate * yearsSince) % 360 + 360) % 360;
  const idx = Math.floor(angle / 45) % 8;
  const phase = SOUL_PHASES[idx];
  const seasonIdx = Math.floor(angle / 90);
  const msPerDeg = YEAR_MS / rate;
  const phaseStart = now.getTime() - (angle - idx * 45) * msPerDeg;
  const nextSeasonStart = now.getTime() + ((seasonIdx + 1) * 90 - angle) * msPerDeg;
  const cycleStart = now.getTime() - angle * msPerDeg;
  const nextCycle = now.getTime() + (360 - angle) * msPerDeg;
  const nextSeason = NEXT[phase.season];
  const outside = outsideSeason(now, timeZone);
  const inner = SEASON_LABEL[phase.season].toLowerCase();

  return {
    phase,
    phaseNumber: idx + 1,
    angle,
    progress: angle / 360,
    phaseStartYear: yearAt(phaseStart),
    nextSeason,
    nextSeasonYear: yearAt(nextSeasonStart),
    cycleStartYear: yearAt(cycleStart),
    nextCycleYear: yearAt(nextCycle),
    approximate: anchor.approximate,
    headline: SEASON_LABEL[phase.season],
    subline: `${phase.half === 'early' ? 'Early' : 'Late'} ${inner} · since ${yearAt(phaseStart)} · ${SEASON_LABEL[nextSeason].toLowerCase()} begins around ${aroundYear(nextSeasonStart)}`,
    contrast: outside === phase.season
      ? `Outside and inside you, it's ${inner}.`
      : `Outside it's ${SEASON_LABEL[outside].toLowerCase()}. Inside you, it's ${inner}.`,
    howCalculated: [
      'Your Soul Season comes from secondary progressions, a classic astrological technique: each day after your birth stands for one year of your life.',
      `Your progressed Moon is ${Math.round(angle)}° ahead of your progressed Sun. That is the ${phase.astroName} phase (${idx * 45}°–${idx * 45 + 45}°), phase ${idx + 1} of 8 in the progressed lunation cycle described by astrologer Dane Rudhyar.`,
      `A full cycle takes about 29.5 years and each phase about 3.7 years. Two phases make one season. Your current cycle began around ${yearAt(cycleStart)}; the next one begins around ${yearAt(nextCycle)}.`,
      anchor.approximate
        ? 'Without a birth time the angle is accurate to about ±6°, so dates can shift by about half a year. Add your birth time in Settings for exact dates.'
        : 'With your birth time the dates are accurate to within a few weeks.',
    ],
  };
}
