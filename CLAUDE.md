# SIDEREA — Claude Code Project Context
## Last Updated: March 2026

---

# WHAT IS SIDEREA?

Siderea is an AI-powered therapeutic astrology app for Millennials (28-42). Personalized daily readings, transit tracking, and journaling with AI prompts — automated via Claude API and Swiss Ephemeris.

**Name origin:** Latin "of the stars", from Galileo's "Sidereus Nuncius" (1610) — the first telescope-based scientific publication.

**Domains:** siderea.app (primary) + siderea.life (newsletter/outreach)

**Positioning:** "CHANI depth with AI scalability." Warm, psychologically grounded, not fortune-telling. Closest design/tone reference: The Pattern (warm, editorial, earthy) + CHANI (therapeutic depth, inclusive). NOT Co-Star (too cold/edgy) or Nebula (dark patterns, generic).

**Business model:** Subscription only, no ads, ever.
- Free: Sun-sign horoscope + basic chart (Sun/Moon/Rising) + 1 journal prompt/day
- Premium: €4.99/month or €39.99/year (save 33%). 7-day free trial.

---

# ABOUT THE FOUNDER

Chris Hagenkötter, solo founder based in Cologne, Germany.
- Background: Brand Partnerships & Influencer Marketing (Dove x Bridgerton, LEGO x Pokémon)
- Technical: React (advanced), Firebase, Claude API, Tailwind, Vite
- Mindset: Lean MVP, automation-first, AI as force multiplier, revenue-focused
- Language preference: German for communication, English for code/product

---

# TECH STACK

```
Frontend:     React Native (Expo, TypeScript, Expo Router)
Styling:      NativeWind (Tailwind for React Native)
State:        Zustand (local) + Firestore (persistent)
Backend:      Firebase (Auth, Firestore, Cloud Functions, Cloud Messaging)
AI:           Claude API (Sonnet for readings, Haiku for prompts)
Astro Engine: Swiss Ephemeris (npm `swisseph`, self-hosted, NASA-grade accuracy)
Payments:     RevenueCat (Apple/Google subscription abstraction)
Analytics:    PostHog (retention, conversion tracking)
Email:        Resend (transactional + newsletter)
Affiliate:    Custom promo-code system via RevenueCat attributes (V1)
```

---

# ARCHITECTURE PRINCIPLES

1. **Batch over Realtime:** Daily readings are pre-generated at night via Cloud Functions cron, NOT on-demand. Saves API costs, ensures instant load.
2. **Offline-first:** Cache today's reading + chart data locally. App works without network for cached content.
3. **Progressive disclosure:** Summary first, detail on tap. Don't overwhelm the user.
4. **Freemium with soft paywall:** Free users see THAT premium content exists but get enough free value to build the habit. No paywall in onboarding. Premium content is visible but locked.
5. **GDPR by design:** All user data under `/users/{userId}/`. Single `deleteUserData()` wipes everything. No tracking without consent. Claude API has zero data retention on API tier.

---

# PROJECT STRUCTURE

```
siderea/
├── app/                          # Expo Router screens
│   ├── (tabs)/                   # Tab navigation (4 tabs)
│   │   ├── today.tsx             # Daily reading, transits, journal prompt, intention
│   │   ├── chart.tsx             # Natal chart display, planet details
│   │   ├── journal.tsx           # Journal entries, prompts, history
│   │   └── settings.tsx          # Account, notifications, subscription, delete account
│   ├── onboarding/               # 9-screen onboarding flow
│   │   ├── welcome.tsx           # Screen 1: "Your stars. Your story."
│   │   ├── value-daily.tsx       # Screen 2: Daily guidance value prop
│   │   ├── value-patterns.tsx    # Screen 3: Self-understanding value prop
│   │   ├── birth-date.tsx        # Screen 4: Date picker
│   │   ├── birth-time.tsx        # Screen 5: Time picker + "I don't know" toggle
│   │   ├── birth-place.tsx       # Screen 6: Location search + map
│   │   ├── intent.tsx            # Screen 7: "What brings you here?" multi-select + ref code
│   │   ├── chart-reveal.tsx      # Screen 8: Animated chart + Sun/Moon/Rising summary
│   │   └── notifications.tsx     # Screen 9: Morning/evening notification opt-in
│   ├── _layout.tsx               # Root layout
│   └── index.tsx                 # Entry (routes to onboarding or tabs)
├── components/                   # Reusable UI components
│   ├── ReadingCard.tsx           # Daily reading display (shareable card layout)
│   ├── TransitPill.tsx           # Transit indicator with color-coded significance
│   ├── ChartWheel.tsx            # Natal chart visualization
│   ├── PlanetCard.tsx            # Planet-in-sign expandable card
│   ├── JournalEntry.tsx          # Journal input + prompt display
│   ├── PaywallModal.tsx          # Soft paywall overlay
│   └── IconSet/                  # Custom SVG zodiac, planet, aspect, moon phase icons
├── lib/                          # Business logic
│   ├── astro/                    # Swiss Ephemeris wrapper
│   │   ├── natal-chart.ts        # Calculate natal chart from birth data
│   │   ├── transits.ts           # Calculate daily transits vs natal chart
│   │   ├── moon-phase.ts         # Current moon phase calculation
│   │   └── types.ts              # Astro-specific TypeScript types
│   ├── ai/                       # Claude API integration
│   │   ├── client.ts             # API client setup
│   │   ├── prompts/              # Prompt templates
│   │   │   ├── system-prompt.ts  # Core Siderea persona
│   │   │   ├── daily-reading.ts  # Personalized daily reading
│   │   │   ├── generic-horoscope.ts # Sun-sign horoscope (free tier)
│   │   │   ├── journal-prompt.ts # Transit-based journal prompt
│   │   │   ├── weekly-reading.ts # Weekly deep dive
│   │   │   └── transit-explain.ts # On-tap transit explanation
│   │   └── generate.ts           # Reading generation logic
│   ├── firebase/                 # Firebase config, helpers
│   │   ├── config.ts
│   │   ├── auth.ts
│   │   ├── firestore.ts
│   │   └── messaging.ts
│   ├── payments/                 # RevenueCat integration
│   │   ├── revenuecat.ts
│   │   └── paywall.ts
│   └── store/                    # Zustand stores
│       ├── user-store.ts
│       ├── reading-store.ts
│       └── journal-store.ts
├── hooks/                        # Custom React hooks
├── types/                        # TypeScript types
├── constants/                    # Design tokens
│   ├── colors.ts
│   ├── typography.ts
│   ├── spacing.ts
│   └── config.ts
├── assets/                       # Fonts, icons
├── functions/                    # Firebase Cloud Functions
│   ├── src/
│   │   ├── daily-ephemeris.ts    # Cron 00:00: planetary positions
│   │   ├── generic-horoscopes.ts # Cron 00:15: 12 sun-sign horoscopes
│   │   ├── personal-readings.ts  # Cron 00:30: premium user readings
│   │   ├── notifications.ts      # Cron 07:00/tz: morning push
│   │   └── delete-user.ts        # GDPR: delete all user data
│   └── package.json
├── CLAUDE.md                     # This file
├── app.json
├── firestore.rules
├── tailwind.config.js
└── package.json
```

---

# DESIGN SYSTEM: "WARM CELESTIAL"

## Logo
Variant C: Crescent Moon mark + Cormorant Garamond wordmark. Small amber star-dot accent.

## Colors
```typescript
export const colors = {
  // Core
  night:     '#2D2A26',  // Primary text, headings, buttons
  dusk:      '#4A4540',  // Body text
  fog:       '#9B9389',  // Secondary text, captions
  mist:      '#D4CEC6',  // Borders, dividers
  cloud:     '#F0EDE8',  // Cards, input backgrounds
  linen:     '#FAF8F5',  // App background

  // Accents
  sage:      '#7C8B7E',  // Growth, positive, CTA, harmonious aspects
  amber:     '#C4956A',  // Warmth, attention, tense aspects, Sun icon
  twilight:  '#8B7E9B',  // Celestial, zodiac/planet icons
  mars:      '#B05B5B',  // Errors, destructive actions

  // Dark Mode
  deepNight: '#1A1816',  // Background
  ember:     '#252220',  // Cards
  moonlight: '#F5F2EE',  // Primary text
};
```

## Gradients
- **Dawn** (onboarding, chart reveal): `#8B7E9B → #C4956A`
- **Aurora** (premium badge): `#7C8B7E → #8B7E9B`
- **Night Sky** (share cards): `#2D2A26 → #4A4540 → #8B7E9B`

## Typography
- **Display:** Cormorant Garamond, 400, 36px, lh 1.2
- **Heading:** Cormorant Garamond, 500, 24px, lh 1.3
- **Body:** Inter, 400, 15px, lh 1.65
- **Caption:** Inter, 500, 12px, ls 0.5px
- **Label:** Inter, 600, 11px, ls 2px, uppercase
- **Intention:** Cormorant Garamond, Italic 400, 20px

## Spacing
Base: 4px. Scale: 4, 8, 12, 16, 24, 32, 48, 64.
Radius: 12px cards, 100px pills/buttons, 20px modals.

## Icons
Custom line icons. 2px stroke at 48px, rounded caps.
- Zodiac (12): Twilight. Planets (10): Twilight, Sun in Amber.
- Aspects (5): Sage=harmonious, Amber=tense, Fog=neutral.
- Moon phases (8): Twilight.
- Sizes: 20/32/48/72px.

## Principles
1. Warm, not cold
2. Celestial, not mystical
3. Breathable, not busy

---

# FIRESTORE DATA MODEL

```
users/{userId}                    → Profile, subscription, settings
users/{userId}/chart/natal        → Natal chart (cached)
users/{userId}/readings/{date}    → Personalized daily readings
users/{userId}/journal/{entryId}  → Journal entries
users/{userId}/transits/{date}    → Personal daily transits
horoscopes/{date}_{sign}          → Generic horoscopes (free, shared)
ephemeris/{date}                  → Planetary positions (shared)
```

Security: user-scoped (`auth.uid == userId`). Shared collections read-only for clients.

---

# CLAUDE API PROMPTS

## System Prompt Core
Warm, wise friend. Western astrology + Jungian psychology. Concrete, actionable. No fear-mongering. Explains astrology simply. Second person. English.

## Reading Output Format (JSON)
headline, energy, focus, doThis ("Embrace"), avoidThis ("Release"), reflection, intention

## Model Selection
- Personalized readings: Sonnet (temp 0.7)
- Generic horoscopes: Haiku (temp 0.6)
- Journal prompts: Haiku (temp 0.8)
- Weekly deep dive: Sonnet (temp 0.7)
- Transit explanations: Haiku (temp 0.5)

## Cost: ~€0.57/user/month (88% margin at €4.99)

---

# ONBOARDING (9 Screens, no paywall)

1. Welcome → 2. Value: Daily clarity → 3. Value: Patterns → 4. Birth date →
5. Birth time (+ unknown toggle) → 6. Birth place (+ map) →
7. Intent multi-select + ref code → 8. Chart reveal animation → 9. Notifications

---

# NAVIGATION (4 Tabs)

TODAY (default) | CHART | JOURNAL | SETTINGS

---

# NOTIFICATIONS

- Morning 8:00: "Your daily reading is ready" + headline
- Evening 20:00 (opt-in): "Evening reflection: [prompt]"
- Transit alerts (event-based, premium)

---

# PAYWALL

Soft, no gates. 7-day trial. €4.99/mo, €39.99/yr. Annual prominent.
Touchpoints: locked premium readings, full chart, unlimited journal, weekly deep dive, transit alerts.

---

# AFFILIATE SYSTEM (V1)

Ref code in onboarding → RevenueCat attribute `creator_ref`.
Bounty: €3/monthly conversion, €12/annual conversion.
Ambassador (earned): €5/€18 bounty + €100/mo base + milestone bonuses.

---

# CLOUD FUNCTIONS

1. 00:00 UTC: Ephemeris calculation
2. 00:15 UTC: 12 generic horoscopes (Haiku)
3. 00:30 UTC: Premium personalized readings (Sonnet, batched)
4. 07:00/tz: Morning push notifications

---

# COST AT 2,000 USERS: ~€45-70/mo infra vs ~€9,980/mo revenue

---

# CODING RULES

- TypeScript strict, no `any`
- Functional components + hooks only
- All Firebase through `lib/firebase/`
- All Claude API through `lib/ai/`
- All astro through `lib/astro/`
- Expo Router file-based routing
- NativeWind for styling
- Error boundaries on every screen
- English UI text in constants (future i18n ready)

---

# ENVIRONMENT VARIABLES (.env, not committed)

```
FIREBASE_API_KEY=
FIREBASE_AUTH_DOMAIN=
FIREBASE_PROJECT_ID=
FIREBASE_STORAGE_BUCKET=
FIREBASE_MESSAGING_SENDER_ID=
FIREBASE_APP_ID=
ANTHROPIC_API_KEY=
REVENUECAT_APPLE_KEY=
REVENUECAT_GOOGLE_KEY=
POSTHOG_API_KEY=
```

---

# CURRENT PHASE: SPRINT 1

1. Project setup + folder structure + dependencies
2. Onboarding flow (9 screens)
3. Swiss Ephemeris natal chart calculation
4. Daily reading screen + Claude API
5. Basic chart display (Sun, Moon, Rising)
6. Transit calculation + display

---

# COMPETITIVE CONTEXT

- **CHANI** ($600k/mo): Depth benchmark. We match quality via AI.
- **Co-Star** (30M users): Shareability benchmark. We steal format, add depth.
- **The Pattern**: Tone benchmark. We add transparent astro education.
- **Nebula** ($700k/mo): Anti-benchmark. Everything we avoid.
