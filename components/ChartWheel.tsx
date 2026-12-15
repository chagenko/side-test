import { View, Text, Pressable } from 'react-native';
import Svg, {
  Circle, Line, Path, G, Text as SvgText,
} from 'react-native-svg';
import { colors } from '../constants/colors';
import type { NatalChart, PlanetPosition, AspectType } from '../types';

// ── Constants ────────────────────────────────────────────────────────────────

const SIGN_ORDER = [
  'aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo',
  'libra', 'scorpio', 'sagittarius', 'capricorn', 'aquarius', 'pisces',
];

const SIGN_SYMBOLS = ['♈', '♉', '♊', '♋', '♌', '♍', '♎', '♏', '♐', '♑', '♒', '♓'];

const PLANET_GLYPHS: Record<string, string> = {
  sun:     '☉',
  moon:    '☽',
  mercury: '☿',
  venus:   '♀',
  mars:    '♂',
  jupiter: '♃',
  saturn:  '♄',
  uranus:  '⛢',
  neptune: '♆',
  pluto:   '♇',
};

const PLANET_COLORS: Record<string, string> = {
  sun:  colors.amber,
};

function getPlanetColor(planet: string): string {
  return PLANET_COLORS[planet] ?? colors.twilight;
}

// ── Geometry ─────────────────────────────────────────────────────────────────

/**
 * Convert astrological longitude (0° = Aries, increases CCW) to an SVG point.
 * SVG 0° is right (3 o'clock). Astro 0° Aries is placed at left (9 o'clock).
 * Formula: svgAngle = 180 - longitude  (both in degrees, then → radians)
 */
function astroToSvg(longitude: number, radius: number, cx: number, cy: number) {
  const svgAngle = (180 - longitude) * (Math.PI / 180);
  return {
    x: cx + radius * Math.cos(svgAngle),
    y: cy + radius * Math.sin(svgAngle),
  };
}

function toAbsoluteLongitude(sign: string, degree: number): number {
  const idx = SIGN_ORDER.indexOf(sign.toLowerCase());
  return (idx < 0 ? 0 : idx) * 30 + degree;
}

/** Build an SVG arc path for a zodiac segment. */
function zodiacSegmentPath(
  startLon: number,
  endLon: number,
  innerR: number,
  outerR: number,
  cx: number,
  cy: number,
): string {
  const s1 = astroToSvg(startLon, outerR, cx, cy);
  const s2 = astroToSvg(endLon, outerR, cx, cy);
  const s3 = astroToSvg(endLon, innerR, cx, cy);
  const s4 = astroToSvg(startLon, innerR, cx, cy);

  // large-arc-flag: 0 since each segment is 30° < 180°
  // sweep-flag: 0 (counter-clockwise in astro coords maps to CCW in our SVG)
  return [
    `M ${s1.x} ${s1.y}`,
    `A ${outerR} ${outerR} 0 0 0 ${s2.x} ${s2.y}`,
    `L ${s3.x} ${s3.y}`,
    `A ${innerR} ${innerR} 0 0 1 ${s4.x} ${s4.y}`,
    'Z',
  ].join(' ');
}

// ── Aspect calculation ────────────────────────────────────────────────────────

interface CalculatedAspect {
  planet1: string;
  planet2: string;
  type: AspectType;
  lon1: number;
  lon2: number;
}

const ASPECT_DEFS: { type: AspectType; angle: number; orb: number }[] = [
  { type: 'sextile',    angle: 60,  orb: 6 },
  { type: 'square',     angle: 90,  orb: 7 },
  { type: 'trine',      angle: 120, orb: 8 },
  { type: 'opposition', angle: 180, orb: 8 },
  // conjunction excluded — visually clutters the center
];

function calculateAspects(positions: PlanetPosition[]): CalculatedAspect[] {
  const aspects: CalculatedAspect[] = [];
  for (let i = 0; i < positions.length; i++) {
    for (let j = i + 1; j < positions.length; j++) {
      const lon1 = toAbsoluteLongitude(positions[i].sign, positions[i].degree);
      const lon2 = toAbsoluteLongitude(positions[j].sign, positions[j].degree);
      const diff = Math.abs(lon1 - lon2);
      const angle = diff > 180 ? 360 - diff : diff;

      for (const def of ASPECT_DEFS) {
        if (Math.abs(angle - def.angle) <= def.orb) {
          aspects.push({
            planet1: positions[i].planet,
            planet2: positions[j].planet,
            type: def.type,
            lon1,
            lon2,
          });
          break;
        }
      }
    }
  }
  return aspects;
}

function aspectColor(type: AspectType): string {
  if (type === 'trine' || type === 'sextile') return colors.sage;
  if (type === 'square' || type === 'opposition') return colors.amber;
  return colors.twilight; // conjunction
}

function aspectDash(type: AspectType): string | undefined {
  if (type === 'sextile') return '3,3';
  if (type === 'opposition') return '4,2';
  return undefined;
}

// ── Props ─────────────────────────────────────────────────────────────────────

interface ChartWheelProps {
  chart: NatalChart;
  isPremium: boolean;
  size?: number;
  onUnlock?: () => void;
}

// ── Component ─────────────────────────────────────────────────────────────────

export function ChartWheel({ chart, isPremium, size = 320, onUnlock }: ChartWheelProps) {
  const cx = size / 2;
  const cy = size / 2;

  // Ring radii
  const outerR   = size / 2 - 4;   // 146
  const zodiacR  = outerR - 30;     // 116 — inner edge of zodiac ring
  const houseR   = zodiacR - 40;    // 76  — inner edge of house ring
  const planetR  = houseR + 20;     // 96  — planet label placement
  const aspectR  = houseR - 8;      // 68  — aspect line endpoints

  const positions = chart.positions ?? [];

  // House cusps: HouseCusp[] → number[] (absolute longitudes)
  const houseLongitudes: number[] = chart.houses.map(h => {
    const signIdx = SIGN_ORDER.indexOf(h.sign.toLowerCase());
    return (signIdx < 0 ? 0 : signIdx) * 30 + h.degree;
  });

  // Ascendant longitude
  const ascLon = toAbsoluteLongitude(chart.ascendant, chart.ascendantDegree);

  // Aspects (premium only)
  const aspects = isPremium ? calculateAspects(positions) : [];

  // Crowding offset: track placed planet longitudes and offset if too close
  const placedAngles: { lon: number; rOffset: number }[] = [];
  function getPlanetRadius(lon: number): number {
    const MIN_DEG = 8;
    for (const placed of placedAngles) {
      const diff = Math.abs(lon - placed.lon);
      const ang = diff > 180 ? 360 - diff : diff;
      if (ang < MIN_DEG) {
        return planetR + (placed.rOffset > 0 ? -12 : 12);
      }
    }
    const rOffset = 0;
    placedAngles.push({ lon, rOffset });
    return planetR;
  }

  return (
    <View style={{
      alignItems: 'center',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.06,
      shadowRadius: 4,
      elevation: 2,
    }}>
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>

        {/* ── Zodiac outer ring ── */}
        {SIGN_ORDER.map((sign, i) => {
          const startLon = i * 30;
          const endLon   = startLon + 30;
          const fill     = i % 2 === 0 ? colors.cloud : colors.linen;
          return (
            <Path
              key={sign}
              d={zodiacSegmentPath(startLon, endLon, zodiacR, outerR, cx, cy)}
              fill={fill}
              stroke={colors.mist}
              strokeWidth={0.5}
            />
          );
        })}

        {/* Zodiac ring border circles */}
        <Circle cx={cx} cy={cy} r={outerR} stroke={colors.mist} strokeWidth={1} fill="none" />
        <Circle cx={cx} cy={cy} r={zodiacR} stroke={colors.mist} strokeWidth={0.75} fill="none" />

        {/* Sign symbols at midpoint of each segment */}
        {SIGN_ORDER.map((_, i) => {
          const midLon = i * 30 + 15;
          const symbolR = (outerR + zodiacR) / 2;
          const pt = astroToSvg(midLon, symbolR, cx, cy);
          return (
            <SvgText
              key={`sym_${i}`}
              x={pt.x}
              y={pt.y}
              fontSize={11}
              fill={colors.twilight}
              textAnchor="middle"
              alignmentBaseline="middle"
            >
              {SIGN_SYMBOLS[i]}
            </SvgText>
          );
        })}

        {/* ── House ring ── */}
        <Circle cx={cx} cy={cy} r={zodiacR} fill={colors.cloud + '88'} stroke="none" />
        <Circle cx={cx} cy={cy} r={houseR} fill={colors.linen} stroke={colors.mist} strokeWidth={0.75} />

        {/* House cusp lines */}
        {houseLongitudes.map((lon, i) => {
          const inner = astroToSvg(lon, houseR, cx, cy);
          const outer = astroToSvg(lon, zodiacR, cx, cy);
          return (
            <Line
              key={`cusp_${i}`}
              x1={inner.x} y1={inner.y}
              x2={outer.x} y2={outer.y}
              stroke={colors.mist}
              strokeWidth={0.5}
            />
          );
        })}

        {/* House numbers */}
        {houseLongitudes.map((lon, i) => {
          const nextLon = houseLongitudes[(i + 1) % 12] ?? lon + 30;
          let midLon = (lon + nextLon) / 2;
          // Handle wrap-around
          if (nextLon < lon) midLon = ((lon + nextLon + 360) / 2) % 360;
          const hNumR = (zodiacR + houseR) / 2;
          const pt = astroToSvg(midLon, hNumR, cx, cy);
          return (
            <SvgText
              key={`hnum_${i}`}
              x={pt.x}
              y={pt.y}
              fontSize={8}
              fill={colors.fog}
              textAnchor="middle"
              alignmentBaseline="middle"
            >
              {i + 1}
            </SvgText>
          );
        })}

        {/* ── Inner circle border (drawn after aspects so it clips cleanly) ── */}
        <Circle cx={cx} cy={cy} r={houseR} stroke={colors.mist} strokeWidth={0.75} fill="none" />

        {/* ── Aspect lines (premium only, drawn inside inner circle) ── */}
        {aspects.map((asp, i) => {
          const p1 = astroToSvg(asp.lon1, aspectR, cx, cy);
          const p2 = astroToSvg(asp.lon2, aspectR, cx, cy);
          const dash = aspectDash(asp.type);
          return (
            <Line
              key={`asp_${i}`}
              x1={p1.x} y1={p1.y}
              x2={p2.x} y2={p2.y}
              stroke={aspectColor(asp.type)}
              strokeWidth={1}
              opacity={0.5}
              strokeDasharray={dash}
            />
          );
        })}

        {/* ── Ascendant / Descendant axis line ── */}
        {(() => {
          const p1 = astroToSvg(ascLon, zodiacR, cx, cy);
          const p2 = astroToSvg(ascLon + 180, zodiacR, cx, cy);
          return (
            <Line
              x1={p1.x} y1={p1.y}
              x2={p2.x} y2={p2.y}
              stroke={colors.dusk}
              strokeWidth={1.5}
            />
          );
        })()}

        {/* ── Planet markers ── */}
        {positions.map((pos) => {
          const lon = toAbsoluteLongitude(pos.sign, pos.degree);
          const isFreeVisible = ['sun', 'moon'].includes(pos.planet);
          const showGlyph = isPremium || isFreeVisible;

          const r = getPlanetRadius(lon);
          const pt = astroToSvg(lon, r, cx, cy);
          const glyph = PLANET_GLYPHS[pos.planet] ?? '●';
          const planetColor = getPlanetColor(pos.planet);

          if (!showGlyph) {
            // Locked: show small dot
            return (
              <Circle
                key={pos.planet}
                cx={pt.x}
                cy={pt.y}
                r={3}
                fill={colors.fog}
                opacity={0.5}
              />
            );
          }

          return (
            <G key={pos.planet}>
              <Circle
                cx={pt.x}
                cy={pt.y}
                r={10}
                fill={planetColor + '20'}
                stroke={planetColor}
                strokeWidth={0.75}
              />
              <SvgText
                x={pt.x}
                y={pt.y}
                fontSize={10}
                fill={planetColor}
                textAnchor="middle"
                alignmentBaseline="middle"
              >
                {glyph}
              </SvgText>
            </G>
          );
        })}

        {/* ASC label */}
        {(() => {
          const pt = astroToSvg(ascLon, zodiacR - 10, cx, cy);
          return (
            <SvgText
              x={pt.x}
              y={pt.y}
              fontSize={8}
              fill={colors.sage}
              textAnchor="middle"
              alignmentBaseline="middle"
              fontWeight="600"
            >
              AC
            </SvgText>
          );
        })()}

        {/* MC/IC axis line + label */}
        {chart.midheaven && (() => {
          const mcLon = toAbsoluteLongitude(chart.midheaven, chart.midheavenDegree);
          const p1 = astroToSvg(mcLon, zodiacR, cx, cy);
          const p2 = astroToSvg(mcLon + 180, zodiacR, cx, cy);
          const labelPt = astroToSvg(mcLon, zodiacR - 10, cx, cy);
          return (
            <>
              <Line
                x1={p1.x} y1={p1.y}
                x2={p2.x} y2={p2.y}
                stroke={colors.dusk}
                strokeWidth={1}
              />
              <SvgText
                x={labelPt.x}
                y={labelPt.y}
                fontSize={8}
                fill={colors.sage}
                textAnchor="middle"
                alignmentBaseline="middle"
                fontWeight="600"
              >
                MC
              </SvgText>
            </>
          );
        })()}

      </Svg>

      {!isPremium && (
        <Pressable onPress={onUnlock} disabled={!onUnlock} style={{ marginTop: 8 }}>
          <Text style={{ fontFamily: 'Inter-Medium', fontSize: 12, color: colors.twilight }}>
            Showing Sun, Moon & Rising · Unlock full chart →
          </Text>
        </Pressable>
      )}
    </View>
  );
}
