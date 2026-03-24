/**
 * On-demand AI generation — used for transit explanations from the app.
 * Batch generation (readings, horoscopes) happens in Cloud Functions.
 */

import { callAI } from './client';
import { buildTransitExplainPrompt } from './prompts/transit-explain';
import { SYSTEM_PROMPT } from './prompts/system-prompt';
import { config } from '../../constants/config';
import type { Transit } from '../../types';

export interface TransitExplanation {
  title: string;
  explanation: string;
  affirmation: string;
}

export async function explainTransit(transit: Transit): Promise<TransitExplanation> {
  const prompt = buildTransitExplainPrompt(transit);

  const raw = await callAI({
    prompt,
    systemPrompt: SYSTEM_PROMPT,
    model: config.ai.models.transitExplain,
    temperature: config.ai.temperature.transitExplain,
    maxTokens: 600,
  });

  return JSON.parse(raw) as TransitExplanation;
}
