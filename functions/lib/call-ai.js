"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.callAI = void 0;
const models_1 = require("./models");
const admin = require("firebase-admin");
const https_1 = require("firebase-functions/v2/https");
const params_1 = require("firebase-functions/params");
const sdk_1 = require("@anthropic-ai/sdk");
if (!admin.apps.length)
    admin.initializeApp();
const anthropicKey = (0, params_1.defineSecret)('ANTHROPIC_API_KEY');
// Allowed models for on-demand calls from the app (transit explanations only)
const ALLOWED_MODELS = [models_1.MODEL_FAST];
const MAX_TOKENS = 800;
/**
 * Secure proxy for on-demand Claude API calls from the app.
 * Only authenticated users can call this. Only Haiku model is permitted.
 */
exports.callAI = (0, https_1.onCall)({ region: 'europe-west1', enforceAppCheck: false, secrets: [anthropicKey] }, async (request) => {
    const client = new sdk_1.default({ apiKey: anthropicKey.value() });
    // Auth check
    if (!request.auth) {
        throw new https_1.HttpsError('unauthenticated', 'Authentication required');
    }
    const { prompt, systemPrompt, model, temperature, maxTokens } = request.data;
    // Validation
    if (!prompt || !model) {
        throw new https_1.HttpsError('invalid-argument', 'prompt and model are required');
    }
    if (!ALLOWED_MODELS.includes(model)) {
        throw new https_1.HttpsError('permission-denied', `Model ${model} not permitted for on-demand calls`);
    }
    if (temperature < 0 || temperature > 1) {
        throw new https_1.HttpsError('invalid-argument', 'temperature must be between 0 and 1');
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
});
//# sourceMappingURL=call-ai.js.map