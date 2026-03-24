import type { Transit } from '../../../types';

export function buildJournalPromptPrompt(transits: Transit[], date: string): string {
  const topTransit = transits[0];

  const transitContext = topTransit
    ? `Today's most significant transit: ${capitalize(topTransit.transitingPlanet)} ${topTransit.aspectType} natal ${capitalize(topTransit.natalPlanet)}.`
    : 'No major transits today — a quieter, introspective energy.';

  return `Generate a single journaling prompt for ${date}.

${transitContext}

The prompt should:
- Be open-ended and introspective
- Connect the astrological energy to everyday human experience
- Be accessible to someone who knows little about astrology
- Invite genuine self-reflection, not just astrological analysis
- Be 1-2 sentences maximum

Respond with a JSON object:
{
  "prompt": "The journaling question or invitation",
  "transitContext": "A brief, plain-English description of the astrological energy (1 sentence, no jargon)"
}`;
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
