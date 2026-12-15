/**
 * One-shot script: set isPremium=true for dev user + trigger generateReading callable.
 * Run: node scripts/fix-user-and-generate.js
 */

const admin = require('/Users/chrish./siderea/functions/node_modules/firebase-admin');
const { initializeApp, getApps } = admin;
const getFirestore = () => admin.firestore();
const FieldValue = admin.firestore.FieldValue;

if (!admin.apps.length) {
  admin.initializeApp({ projectId: 'side-test-2d4c4' });
}

const db = admin.firestore();

const USER_ID = 'rzxN9znL4oNSxyA1nmhzBMm5Y0j1';

async function run() {
  const today = new Date().toISOString().split('T')[0];
  console.log(`Today: ${today}`);
  console.log(`User: ${USER_ID}`);

  // 1. Set isPremium = true
  console.log('\n[1] Setting isPremium=true...');
  await db.doc(`users/${USER_ID}`).set(
    { isPremium: true, updatedAt: FieldValue.serverTimestamp() },
    { merge: true },
  );
  console.log('    done.');

  // 2. Check if chart exists
  console.log('\n[2] Checking natal chart...');
  const chartSnap = await db.doc(`users/${USER_ID}/chart/natal`).get();
  if (!chartSnap.exists) {
    console.log('    WARNING: No natal chart found. personalReadings cron will skip this user.');
  } else {
    const data = chartSnap.data();
    console.log(`    Chart found. Positions: ${Array.isArray(data?.positions) ? data.positions.length : 'NOT ARRAY'}`);
    console.log(`    Ascendant: ${data?.ascendant}`);
  }

  // 3. Check transits for today
  console.log('\n[3] Checking transits for today...');
  const transitSnap = await db.doc(`users/${USER_ID}/transits/${today}`).get();
  console.log(`    Transits doc exists: ${transitSnap.exists}`);
  if (transitSnap.exists) {
    const t = transitSnap.data();
    console.log(`    Transit count: ${t?.transits?.length ?? 0}`);
  }

  // 4. Check if reading already exists today
  console.log('\n[4] Checking today\'s reading...');
  const readingSnap = await db.doc(`users/${USER_ID}/readings/${today}`).get();
  if (readingSnap.exists) {
    const r = readingSnap.data();
    console.log(`    Reading EXISTS. headline: "${r?.headline}"`);
    console.log(`    generatedAt: ${r?.generatedAt?.toDate?.() ?? r?.generatedAt}`);
  } else {
    console.log('    No reading for today.');
  }

  // 5. Run personalReadings logic inline using admin SDK
  console.log('\n[5] Generating reading directly via admin SDK...');
  const Anthropic = require('/Users/chrish./siderea/functions/node_modules/@anthropic-ai/sdk');

  // Get API key from environment or Firebase secrets
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    console.error('    ERROR: ANTHROPIC_API_KEY not set in environment.');
    console.log('    Set it: export ANTHROPIC_API_KEY=your_key_here');
    console.log('    Then re-run this script OR just wait for tomorrow\'s cron (now that isPremium=true is set).');
    return;
  }

  const chart = chartSnap.exists ? chartSnap.data() : null;
  if (!chart || !Array.isArray(chart.positions)) {
    console.error('    ERROR: Cannot generate reading without a valid chart.');
    return;
  }

  const transits = transitSnap.exists ? (transitSnap.data()?.transits ?? []) : [];
  const sun  = chart.positions.find(p => p.planet === 'sun');
  const moon = chart.positions.find(p => p.planet === 'moon');
  const asc  = chart.ascendant;

  const client = new Anthropic.default({ apiKey });

  const prompt = `Generate a personalized daily reading for ${today}.

NATAL CHART:
- Sun: ${sun?.sign} (${sun?.degree?.toFixed(1)}°) House ${sun?.house ?? '?'}
- Moon: ${moon?.sign} (${moon?.degree?.toFixed(1)}°) House ${moon?.house ?? '?'}
- Rising: ${asc}

ACTIVE TRANSITS (${transits.length}):
${transits.slice(0, 5).map(t => `- ${t.transitingPlanet} ${t.aspectType} natal ${t.natalPlanet} (orb ${t.orb?.toFixed(1)}°)`).join('\n') || '- No active transits'}

Respond with valid JSON only (no markdown fences):
{
  "headline": "max 10 words",
  "energy": "2-3 sentences overall tone",
  "focus": "2-3 sentences main theme",
  "relationships": "2-3 sentences, Venus/7th house",
  "career": "2-3 sentences, Saturn/10th house",
  "innerWorld": "2-3 sentences, Moon/12th house",
  "doThis": "1 sentence starting with Embrace",
  "avoidThis": "1 sentence starting with Release",
  "reflection": "journal prompt question",
  "intention": "max 8 words, poetic"
}`;

  const msg = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 1100,
    temperature: 0.7,
    system: 'You are Siderea\'s astrological guide — warm, wise, psychologically grounded. Second person. English.',
    messages: [{ role: 'user', content: prompt }],
  });

  const raw = msg.content[0].type === 'text' ? msg.content[0].text : '{}';
  const text = raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```\s*$/, '').trim();
  const content = JSON.parse(text);

  await db.doc(`users/${USER_ID}/readings/${today}`).set({
    ...content,
    userId: USER_ID,
    date: today,
    isPremium: true,
    generatedAt: FieldValue.serverTimestamp(),
  });

  console.log(`    Reading saved! headline: "${content.headline}"`);
  console.log('\nDone. Pull-to-refresh in the app to see your reading.');
}

run().catch(err => { console.error('Script failed:', err); process.exit(1); });
