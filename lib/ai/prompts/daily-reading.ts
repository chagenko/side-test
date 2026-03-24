import type { NatalChart, Transit } from '../../../types';

export function buildDailyReadingPrompt(
  chart: NatalChart,
  transits: Transit[],
  date: string,
): string {
  const topTransits = transits.slice(0, 5);
  const sun = chart.positions.find(p => p.planet === 'sun');
  const moon = chart.positions.find(p => p.planet === 'moon');
  const rising = chart.ascendant;

  return `Generate a personalized daily reading for ${date}.

NATAL CHART:
- Sun: ${sun?.sign} (${sun?.degree.toFixed(1)}°) House ${sun?.house ?? '?'}
- Moon: ${moon?.sign} (${moon?.degree.toFixed(1)}°) House ${moon?.house ?? '?'}
- Rising: ${rising}
- Ascendant degree: ${chart.ascendantDegree.toFixed(1)}°

ACTIVE TRANSITS TODAY:
${topTransits.map(t => `- ${capitalize(t.transitingPlanet)} ${t.aspectType} natal ${capitalize(t.natalPlanet)} (orb: ${t.orb}°, ${t.significance})`).join('\n')}

Respond with a JSON object matching this exact schema:
{
  "headline": "A single evocative sentence (max 12 words) that captures the day's energy",
  "energy": "2-3 sentences about the overall energetic quality of the day",
  "focus": "1-2 sentences on where to direct attention and intention today",
  "doThis": "One concrete action, starting with 'Embrace' (e.g., 'Embrace a difficult conversation you've been postponing')",
  "avoidThis": "One thing to be mindful of, starting with 'Release' (e.g., 'Release the need to control outcomes')",
  "reflection": "A contemplative question for journaling or inner work",
  "intention": "A short, poetic intention sentence to carry through the day (max 15 words)"
}`;
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
