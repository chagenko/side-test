import type { NatalChart, Transit } from '../../../types';

export function buildWeeklyReadingPrompt(
  chart: NatalChart,
  weekTransits: Transit[],
  weekStart: string,  // YYYY-MM-DD (Monday)
  weekEnd: string,    // YYYY-MM-DD (Sunday)
): string {
  const sun = chart.positions.find(p => p.planet === 'sun');
  const moon = chart.positions.find(p => p.planet === 'moon');
  const majorTransits = weekTransits.filter(t => t.significance === 'major').slice(0, 5);
  const minorTransits = weekTransits.filter(t => t.significance === 'minor').slice(0, 3);

  return `Generate a weekly deep-dive reading for ${weekStart} to ${weekEnd}.

NATAL CHART:
- Sun: ${sun?.sign} House ${sun?.house ?? '?'}
- Moon: ${moon?.sign} House ${moon?.house ?? '?'}
- Rising: ${chart.ascendant}

MAJOR TRANSITS THIS WEEK:
${majorTransits.map(t => `- ${capitalize(t.transitingPlanet)} ${t.aspectType} natal ${capitalize(t.natalPlanet)} (exact: ${t.exactDate})`).join('\n') || 'None'}

MINOR TRANSITS:
${minorTransits.map(t => `- ${capitalize(t.transitingPlanet)} ${t.aspectType} natal ${capitalize(t.natalPlanet)}`).join('\n') || 'None'}

Respond with a JSON object:
{
  "headline": "A evocative title for the week (max 10 words)",
  "overview": "3-4 sentences painting the energetic landscape of the week",
  "themes": ["Theme 1 (1 sentence)", "Theme 2 (1 sentence)", "Theme 3 (1 sentence)"],
  "dayByDay": {
    "monday": "1-2 sentences",
    "tuesday": "1-2 sentences",
    "wednesday": "1-2 sentences",
    "thursday": "1-2 sentences",
    "friday": "1-2 sentences",
    "saturday": "1-2 sentences",
    "sunday": "1-2 sentences"
  },
  "weeklyIntention": "A single intention to carry through the week (max 20 words)",
  "reflection": "A deeper journaling question for the weekend"
}`;
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
