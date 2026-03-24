/**
 * AI client — calls Claude via Firebase Cloud Functions (proxy).
 * The Anthropic API key lives server-side only; this file never exposes it.
 * On-demand features (transit explanations) call the `callAI` callable function.
 */

import { httpsCallable } from 'firebase/functions';
import { functions } from '../firebase/config';

interface CallAIRequest {
  prompt: string;
  systemPrompt: string;
  model: string;
  temperature: number;
  maxTokens?: number;
}

interface CallAIResponse {
  content: string;
}

const callAIFn = httpsCallable<CallAIRequest, CallAIResponse>(functions, 'callAI');

export async function callAI(request: CallAIRequest): Promise<string> {
  const result = await callAIFn(request);
  return result.data.content;
}
