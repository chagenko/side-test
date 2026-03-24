import type { ZodiacSign } from '../../../types';

export function buildGenericHoroscopePrompt(sign: ZodiacSign, date: string): string {
  return `Generate a sun-sign horoscope for ${capitalize(sign)} for ${date}.

This is a free-tier reading — warm and encouraging, but not personalized to an individual chart.
Focus on the collective energy for ${capitalize(sign)} today based on major planetary transits.

Respond with a JSON object matching this exact schema:
{
  "headline": "A single evocative sentence (max 12 words) that captures the day's energy",
  "energy": "2-3 sentences about the overall energetic quality of the day for this sign",
  "focus": "1-2 sentences on where to direct attention today",
  "doThis": "One concrete action, starting with 'Embrace'",
  "avoidThis": "One thing to be mindful of, starting with 'Release'",
  "reflection": "A contemplative question for journaling or inner work",
  "intention": "A short, poetic intention sentence (max 15 words)"
}`;
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
