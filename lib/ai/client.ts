/**
 * AI client — calls Claude via Firebase Cloud Functions (proxy).
 * The Anthropic API key lives server-side only; this file never exposes it.
 * On-demand features call dedicated callables (explainTransit) — never a free-form prompt proxy.
 */

import { httpsCallable } from 'firebase/functions';
import { functions } from '../firebase/config';

import type { Transit } from '../../types';

interface ExplainTransitResponse {
  content: string;
  cached: boolean;
}

const explainTransitFn = httpsCallable<
  Pick<Transit, 'transitingPlanet' | 'natalPlanet' | 'aspectType' | 'orb' | 'isApplying' | 'significance'>,
  ExplainTransitResponse
>(functions, 'explainTransit');

/** Server builds the prompt; the client only sends structured transit data. */
export async function explainTransit(transit: Transit): Promise<string> {
  const result = await explainTransitFn({
    transitingPlanet: transit.transitingPlanet,
    natalPlanet:      transit.natalPlanet,
    aspectType:       transit.aspectType,
    orb:              transit.orb,
    isApplying:       transit.isApplying,
    significance:     transit.significance,
  });
  return result.data.content;
}

/** @deprecated The open callAI proxy was removed. Kept so old imports fail loudly. */
export async function callAI(_request?: unknown): Promise<string> {
  throw new Error('callAI was removed — use a dedicated server function');
}
