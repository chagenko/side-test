import { MODEL_FAST } from './models';
import * as admin from 'firebase-admin';
import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { defineSecret } from 'firebase-functions/params';
import Anthropic from '@anthropic-ai/sdk';

if (!admin.apps.length) admin.initializeApp();

const anthropicKey = defineSecret('ANTHROPIC_API_KEY');

// Allowed models for on-demand calls from the app (transit explanations only)
const ALLOWED_MODELS = [MODEL_FAST];

const MAX_TOKENS = 800;

/**
 * Secure proxy for on-demand Claude API calls from the app.
 * Only authenticated users can call this. Only Haiku model is permitted.
 */
export const callAI = onCall(
  { region: 'europe-west1', enforceAppCheck: false, secrets: [anthropicKey] },
  async (request) => {
    const client = new Anthropic({ apiKey: anthropicKey.value() });

    // Auth check
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'Authentication required');
    }

    const { prompt, systemPrompt, model, temperature, maxTokens } = request.data as {
      prompt: string;
      systemPrompt: string;
      model: string;
      temperature: number;
      maxTokens?: number;
    };

    // Validation
    if (!prompt || !model) {
      throw new HttpsError('invalid-argument', 'prompt and model are required');
    }

    if (!ALLOWED_MODELS.includes(model)) {
      throw new HttpsError('permission-denied', `Model ${model} not permitted for on-demand calls`);
    }

    if (temperature < 0 || temperature > 1) {
      throw new HttpsError('invalid-argument', 'temperature must be between 0 and 1');
    }

    const msg = await client.messages.create({
      model,
      max_tokens: Math.min(maxTokens ?? MAX_TOKENS, MAX_TOKENS),
      temperature,
      system: systemPrompt,
      messages: [{ role: 'user', content: prompt }],
    });

    const content = msg.content[0].type === 'text' ? msg.content[0].text : '';
    return { content };
  },
);
