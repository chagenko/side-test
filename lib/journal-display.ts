/** Pure display helpers for the Journal page (unit-tested in tests/journal.test.mjs). */

export function greeting(hour: number): string {
  if (hour < 5) return 'Good night.';
  if (hour < 12) return 'Good morning.';
  if (hour < 18) return 'Good afternoon.';
  return 'Good evening.';
}

const PROMPTS = [
  'What is asking for your attention today?',
  'What are you ready to let go of?',
  'Where did you feel most like yourself this week?',
  'What would you do today if no one was watching?',
  'Which conversation is waiting to happen?',
  'What gave you energy today, and what took it?',
  'What are you quietly proud of?',
  'What do you need more of right now?',
  'Which small promise to yourself did you keep?',
  'What feeling keeps coming back lately?',
  'What would make tomorrow feel lighter?',
  'Who or what are you grateful for today?',
  'What are you avoiding, and why?',
  'What did today teach you about yourself?',
  'Where are you holding on too tightly?',
  'What does rest look like for you this week?',
  'What is beginning in your life right now?',
  'What would your younger self want you to know?',
  'What boundary would protect your energy?',
  'What surprised you today?',
  'Which part of you needs patience right now?',
  'What are you building, slowly?',
  'What does your body want to tell you today?',
  'What made you laugh recently?',
  'What decision are you circling around?',
  'Where do you want to be gentler with yourself?',
  'What is one thing you can simplify?',
  'What are you curious about lately?',
  'What would it look like to trust the timing?',
  'What do you want to remember about today?',
];

/** Same question all day, a new one tomorrow. */
export function dailyPrompt(localDay: string): string {
  const [y, m, d] = localDay.split('-').map(Number);
  const dayOfYear = Math.floor((Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 0)) / 86_400_000);
  return PROMPTS[(dayOfYear + y) % PROMPTS.length];
}

/** Short title: the first sentence, cut on a word boundary. */
export function entryTitle(content: string, max = 40): string {
  const first = content.trim().split(/\n/)[0].split(/(?<=[.!?])\s/)[0].replace(/[.!?]+$/, '').trim();
  if (first.length <= max) return first || 'Untitled';
  const cut = first.slice(0, max);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(' '), 20)).trim()}…`;
}

/** One- to two-line preview: what follows the title (or the prompt for one-liners). */
export function entryPreview(content: string, prompt?: string): string {
  const text = content.trim().replace(/\s+/g, ' ');
  const first = text.split(/(?<=[.!?])\s/)[0];
  const rest = text.slice(first.length).trim();
  if (rest) return rest;
  return prompt ? `Reflecting on: ${prompt}` : '';
}

export function shortDate(localDay: string): { month: string; day: string } {
  const d = new Date(`${localDay}T12:00:00`);
  return { month: d.toLocaleDateString('en-US', { month: 'short' }).toUpperCase(), day: String(d.getDate()) };
}

export interface MoodPoint { date: string; valence: number; phase: string }

/** Honest comparison: only when both groups have ≥ 3 check-ins. */
export function moonMoodInsight(points: MoodPoint[]): string | null {
  const near = (p: MoodPoint, phases: string[]) => phases.includes(p.phase);
  const full = points.filter(p => near(p, ['full', 'waxingGibbous', 'waningGibbous']));
  const dark = points.filter(p => near(p, ['new', 'waxingCrescent', 'waningCrescent']));
  if (full.length < 3 || dark.length < 3) return null;
  const avg = (a: MoodPoint[]) => a.reduce((s, p) => s + p.valence, 0) / a.length;
  const f = avg(full), n = avg(dark);
  if (Math.abs(f - n) < 0.3) return `Your mood stays steady across the moon's cycle (${points.length} check-ins).`;
  return f > n
    ? `Around the full moon your mood averaged ${f.toFixed(1)}, around the new moon ${n.toFixed(1)} (${points.length} check-ins).`
    : `Around the new moon your mood averaged ${n.toFixed(1)}, around the full moon ${f.toFixed(1)} (${points.length} check-ins).`;
}
