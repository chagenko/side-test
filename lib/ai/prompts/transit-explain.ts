import type { Transit } from '../../../types';

export function buildTransitExplainPrompt(transit: Transit): string {
  return `Explain this astrological transit in plain, warm language:

${capitalize(transit.transitingPlanet)} ${transit.aspectType} natal ${capitalize(transit.natalPlanet)}
- Orb: ${transit.orb}° (${transit.isApplying ? 'applying — building' : 'separating — releasing'})
- Significance: ${transit.significance}

Your explanation should:
- Use 2-3 short paragraphs
- Start by describing what both planets represent in plain terms
- Explain what this combination tends to activate in life experience
- End with one practical, grounding suggestion
- Avoid fear-based language; frame challenges as opportunities for awareness
- Keep astrology jargon minimal; explain any terms you use

Respond with a JSON object:
{
  "title": "A warm, plain-English title for this transit (max 8 words)",
  "explanation": "The full 2-3 paragraph explanation",
  "affirmation": "A single grounding affirmation or practical tip (1-2 sentences)"
}`;
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
