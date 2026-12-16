/**
 * Natal chart wheel layout — pure geometry, no React. ChartWheel.tsx renders the
 * primitives with react-native-svg; tests/previews serialise the same primitives to SVG.
 *
 * Orientation (standard): Ascendant fixed at 9 o'clock, zodiac runs counter-clockwise,
 * houses 1–3 below the horizon on the left, MC towards the top.
 */

export interface WheelPalette {
  linen: string; cloud: string; mist: string; fog: string; dusk: string;
  night: string; twilight: string; amber: string; sage: string;
}

export interface WheelInput {
  positions: { planet: string; sign: string; degree: number }[];
  houses: { sign: string; degree: number }[];      // 12 cusps, house 1 first (may be empty)
  ascendant: { sign: string; degree: number };
  midheaven?: { sign: string; degree: number } | null;
  size: number;
  isPremium: boolean;
  palette: WheelPalette;
  /** Account lock (teased reveal): these planets show as empty placeholders. */
  hiddenPlanets?: string[];
  /** Account lock: no AC/MC axes or labels (the Rising sign must not be readable). */
  hideAngles?: boolean;
}

export type Prim =
  | { k: 'circle'; cx: number; cy: number; r: number; fill?: string; stroke?: string; sw?: number; opacity?: number }
  | { k: 'line'; x1: number; y1: number; x2: number; y2: number; stroke: string; sw: number; opacity?: number; dash?: string }
  | { k: 'poly'; d: string; fill: string; stroke?: string; sw?: number }
  | { k: 'glyph'; glyph: string; x: number; y: number; size: number; color: string; sw: number; opacity?: number }
  | { k: 'text'; x: number; y: number; text: string; size: number; color: string; weight: 400 | 500 | 600; font: 'sans' | 'serif' }
  | { k: 'hit'; id: string; x: number; y: number; r: number };

export const SIGN_ORDER = [
  'aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo',
  'libra', 'scorpio', 'sagittarius', 'capricorn', 'aquarius', 'pisces',
];

export const FREE_PLANETS = ['sun', 'moon'];

const ASPECTS: { type: string; angle: number; orb: number; harmonious: boolean; dash?: string }[] = [
  { type: 'sextile',    angle: 60,  orb: 5, harmonious: true, dash: '3 3' },
  { type: 'square',     angle: 90,  orb: 6, harmonious: false },
  { type: 'trine',      angle: 120, orb: 7, harmonious: true },
  { type: 'opposition', angle: 180, orb: 7, harmonious: false },
];

export function absLon(sign: string, degree: number): number {
  const i = SIGN_ORDER.indexOf(sign.toLowerCase());
  return (((i < 0 ? 0 : i) * 30 + degree) % 360 + 360) % 360;
}

/** Signed shortest angular distance a→b in degrees (-180..180]. */
function angDiff(a: number, b: number): number {
  let d = (b - a) % 360;
  if (d > 180) d -= 360;
  if (d <= -180) d += 360;
  return d;
}

/**
 * Spread glyphs so circles never overlap; returns display longitude per item (same order).
 * Works on an unwrapped line starting after the widest empty arc, so order is preserved.
 */
export function spreadLongitudes(lons: number[], minSepIn: number): number[] {
  const n = lons.length;
  if (n < 2) return [...lons];
  const minSep = Math.min(minSepIn, 360 / n);
  const order = lons.map((l, i) => ({ l: ((l % 360) + 360) % 360, i })).sort((a, b) => a.l - b.l);
  let start = 0, widest = -1;
  for (let k = 0; k < n; k++) {
    const gap = k === n - 1 ? order[0].l + 360 - order[k].l : order[k + 1].l - order[k].l;
    if (gap > widest) { widest = gap; start = (k + 1) % n; }
  }
  const seq = Array.from({ length: n }, (_, k) => order[(start + k) % n]);
  const base = seq[0].l;
  const lin = seq.map(o => (o.l < base ? o.l + 360 : o.l));
  const disp = [...lin];
  for (let iter = 0; iter < 500; iter++) {
    let moved = false;
    for (let k = 0; k < n - 1; k++) {
      const deficit = minSep - (disp[k + 1] - disp[k]);
      if (deficit > 0.01) { disp[k] -= deficit / 2; disp[k + 1] += deficit / 2; moved = true; }
    }
    if (!moved) break;
  }
  const out = new Array<number>(n);
  seq.forEach((o, k) => { out[o.i] = ((disp[k] % 360) + 360) % 360; });
  return out;
}

export function layoutWheel(input: WheelInput): Prim[] {
  const { size, isPremium, palette: c } = input;
  const cx = size / 2, cy = size / 2;
  const R = size / 2 - 2;
  const rSignOuter = R, rSignInner = R * 0.84;
  const rTickInner = R * 0.80;
  const rGlyph = R * 0.69;
  const rDegree = R * 0.575;
  const rHouseOuter = R * 0.52, rHouseNum = R * 0.46, rAspect = R * 0.40;
  const gr = Math.max(10, R * 0.058);                 // planet circle radius
  const glyphSize = gr * 1.35;
  const asc = absLon(input.ascendant.sign, input.ascendant.degree);

  const pt = (lon: number, r: number) => {
    const phi = Math.PI + ((lon - asc) * Math.PI) / 180;
    return { x: cx + r * Math.cos(phi), y: cy - r * Math.sin(phi) };
  };
  const ring = (lon0: number, lon1: number, r: number, steps: number) =>
    Array.from({ length: steps + 1 }, (_, i) => pt(lon0 + ((lon1 - lon0) * i) / steps, r));
  const f = (n: number) => Math.round(n * 100) / 100;

  const p: Prim[] = [];

  // ── Zodiac band ─────────────────────────────────────────────────────────
  p.push({ k: 'circle', cx, cy, r: rSignOuter, fill: c.cloud, stroke: c.mist, sw: 1 });
  p.push({ k: 'circle', cx, cy, r: rSignInner, fill: c.linen, stroke: c.mist, sw: 0.75 });
  for (let i = 0; i < 12; i++) {
    const a = pt(i * 30, rSignInner), b = pt(i * 30, rSignOuter);
    p.push({ k: 'line', x1: f(a.x), y1: f(a.y), x2: f(b.x), y2: f(b.y), stroke: c.mist, sw: 0.75 });
    const g = pt(i * 30 + 15, (rSignInner + rSignOuter) / 2);
    p.push({ k: 'glyph', glyph: `sign:${SIGN_ORDER[i]}`, x: f(g.x), y: f(g.y), size: Math.max(12, R * 0.085), color: c.twilight, sw: 1.6 });
  }

  // ── Degree scale (5° and 10° ticks) ─────────────────────────────────────
  for (let d = 0; d < 360; d += 5) {
    if (d % 30 === 0) continue;
    const len = d % 10 === 0 ? R * 0.035 : R * 0.018;
    const a = pt(d, rSignInner), b = pt(d, rSignInner - len);
    p.push({ k: 'line', x1: f(a.x), y1: f(a.y), x2: f(b.x), y2: f(b.y), stroke: c.mist, sw: 0.75 });
  }
  p.push({ k: 'circle', cx, cy, r: rTickInner, stroke: c.mist, sw: 0.5, opacity: 0.6 });

  // ── Houses ──────────────────────────────────────────────────────────────
  p.push({ k: 'circle', cx, cy, r: rHouseOuter, stroke: c.mist, sw: 0.75 });
  p.push({ k: 'circle', cx, cy, r: rAspect, stroke: c.mist, sw: 0.75 });
  const cusps = input.houses.length === 12
    ? input.houses.map(h => absLon(h.sign, h.degree))
    : Array.from({ length: 12 }, (_, i) => (asc + i * 30) % 360);   // equal houses fallback
  cusps.forEach((lon, i) => {
    if (i % 3 === 0) return;                                       // angles drawn as axes below
    const a = pt(lon, rAspect), b = pt(lon, rTickInner);
    p.push({ k: 'line', x1: f(a.x), y1: f(a.y), x2: f(b.x), y2: f(b.y), stroke: c.mist, sw: 0.6 });
  });
  cusps.forEach((lon, i) => {
    const next = cusps[(i + 1) % 12];
    const mid = lon + (((next - lon) % 360) + 360) % 360 / 2;
    const q = pt(mid, rHouseNum);
    p.push({ k: 'text', x: f(q.x), y: f(q.y), text: String(i + 1), size: 11, color: c.fog, weight: 500, font: 'sans' });
  });

  // ── Axes (stop at the aspect field, centre stays free) ──────────────────
  const mc = input.midheaven ? absLon(input.midheaven.sign, input.midheaven.degree) : cusps[9];
  if (!input.hideAngles) {
    for (const [lon, w] of [[asc, 1.4], [asc + 180, 0.9], [mc, 1.4], [mc + 180, 0.9]] as [number, number][]) {
      const a = pt(lon, rAspect), b = pt(lon, rSignInner);
      p.push({ k: 'line', x1: f(a.x), y1: f(a.y), x2: f(b.x), y2: f(b.y), stroke: c.dusk, sw: w });
    }
    const acL = pt(asc, rAspect - 13), mcL = pt(mc, rAspect - 11);
    p.push({ k: 'text', x: f(acL.x + 3), y: f(acL.y), text: 'AC', size: 11, color: c.sage, weight: 600, font: 'sans' });
    p.push({ k: 'text', x: f(mcL.x), y: f(mcL.y), text: 'MC', size: 11, color: c.sage, weight: 600, font: 'sans' });
  }

  // ── Aspects (premium) ───────────────────────────────────────────────────
  const planets = input.positions.map(pos => ({ ...pos, lon: absLon(pos.sign, pos.degree) }));
  if (isPremium) {
    for (let i = 0; i < planets.length; i++) {
      for (let j = i + 1; j < planets.length; j++) {
        const sep = Math.abs(angDiff(planets[i].lon, planets[j].lon));
        const asp = ASPECTS.find(a => Math.abs(sep - a.angle) <= a.orb);
        if (!asp) continue;
        const a = pt(planets[i].lon, rAspect), b = pt(planets[j].lon, rAspect);
        p.push({ k: 'line', x1: f(a.x), y1: f(a.y), x2: f(b.x), y2: f(b.y), stroke: asp.harmonious ? c.sage : c.amber, sw: 1, opacity: 0.6, dash: asp.dash });
      }
    }
  }

  // ── Planets ─────────────────────────────────────────────────────────────
  const minSep = (2 * Math.asin(Math.min(1, (gr + 2.5) / rGlyph)) * 180) / Math.PI;
  const disp = spreadLongitudes(planets.map(x => x.lon), minSep);
  planets.forEach((pl, i) => {
    const visible = (isPremium || FREE_PLANETS.includes(pl.planet)) && !(input.hiddenPlanets ?? []).includes(pl.planet);
    const color = pl.planet === 'sun' ? c.amber : c.twilight;
    const exact = pt(pl.lon, rTickInner);
    const at = pt(disp[i], rGlyph);
    if (!visible) {
      p.push({ k: 'circle', cx: f(at.x), cy: f(at.y), r: gr * 0.8, fill: c.linen, stroke: c.mist, sw: 1, opacity: 0.7 });
      return;
    }
    p.push({ k: 'circle', cx: f(exact.x), cy: f(exact.y), r: 1.8, fill: color });
    if (Math.abs(angDiff(pl.lon, disp[i])) > 0.8) {
      const edge = pt(disp[i], rGlyph + gr);
      p.push({ k: 'line', x1: f(exact.x), y1: f(exact.y), x2: f(edge.x), y2: f(edge.y), stroke: color, sw: 0.6, opacity: 0.7 });
    }
    p.push({ k: 'circle', cx: f(at.x), cy: f(at.y), r: gr, fill: c.linen, stroke: color, sw: 1 });
    p.push({ k: 'glyph', glyph: `planet:${pl.planet}`, x: f(at.x), y: f(at.y), size: glyphSize, color, sw: 1.7 });
    const dl = pt(disp[i], rDegree);
    p.push({ k: 'text', x: f(dl.x), y: f(dl.y), text: `${Math.floor(pl.degree)}°`, size: 11, color: c.fog, weight: 400, font: 'sans' });
    p.push({ k: 'hit', id: pl.planet, x: f(at.x), y: f(at.y), r: gr + 6 });
  });

  // ── Free tier centre ────────────────────────────────────────────────────
  if (!isPremium) {
    p.push({ k: 'glyph', glyph: 'lock', x: cx, y: cy - 12, size: 18, color: c.fog, sw: 1.6 });
    p.push({ k: 'text', x: cx, y: cy + 10, text: 'Unlock your', size: 12, color: c.twilight, weight: 500, font: 'sans' });
    p.push({ k: 'text', x: cx, y: cy + 26, text: 'full chart', size: 12, color: c.twilight, weight: 500, font: 'sans' });
    p.push({ k: 'hit', id: 'unlock', x: cx, y: cy, r: rAspect * 0.8 });
  }

  return p;
}
