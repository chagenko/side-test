/**
 * Soul Season anchor: the angle between progressed Moon and progressed Sun
 * (secondary progressions, 1 day after birth = 1 year of life) plus its yearly rate.
 * The app derives season, phase, dates and progress from this anchor (lib/soul-season.ts),
 * so no cron is needed: it extrapolates linearly and is refreshed whenever the chart is.
 */
export interface SoulSeasonAnchor {
  angle: number;          // 0–360°, progressed Moon minus progressed Sun
  ratePerYear: number;    // degrees per real year (≈ 11–14)
  computedAt: string;     // ISO
  approximate: boolean;   // true without birth time (±6° ≈ ±6 months)
  version: 1;
}

export type LonAt = (jdUt: number) => { sun: number; moon: number };

const YEAR = 365.2422;

function phaseAngle(l: { sun: number; moon: number }): number {
  return (((l.moon - l.sun) % 360) + 360) % 360;
}

export function soulAnchor(lonAt: LonAt, birthJd: number, nowMs: number, hasBirthTime: boolean): SoulSeasonAnchor {
  const nowJd = nowMs / 86_400_000 + 2_440_587.5;
  const progressedJd = birthJd + (nowJd - birthJd) / YEAR;   // 1 day per year
  const a = phaseAngle(lonAt(progressedJd));
  const b = phaseAngle(lonAt(progressedJd + 1));             // one progressed day = one real year
  const rate = (((b - a) % 360) + 360) % 360;
  return {
    angle: Math.round(a * 10) / 10,
    ratePerYear: Math.round(rate * 100) / 100,
    computedAt: new Date(nowMs).toISOString(),
    approximate: !hasBirthTime,
    version: 1,
  };
}
