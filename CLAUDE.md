# SIDEREA — Claude Code Project Context
## Last Updated: March 24, 2026

---

# WHAT IS SIDEREA?

Siderea is an AI-powered therapeutic astrology app for Millennials (28-42). Personalized daily readings split across life areas, transit tracking, journaling with AI prompts, mood/energy tracking, and streak-based gamification — automated via Claude API and Swiss Ephemeris.

**Name origin:** Latin "of the stars", from Galileo's "Sidereus Nuncius" (1610).

**Domains:** siderea.app (primary) + siderea.life (newsletter/outreach)

**Positioning:** "CHANI depth with AI scalability." Warm, psychologically grounded, not fortune-telling. The Pattern is the closest tone/design reference. CHANI is the depth benchmark. Co-Star is the shareability reference. Nebula is the anti-model (dark patterns).

**Business model:** Subscription only, no ads, ever.
- Free: Sun-sign horoscope + basic chart (Sun/Moon/Rising) + 1 journal prompt/day + mood check-in
- Premium: €4.99/month or €39.99/year (save 33%). 7-day free trial.

---

# CRITICAL DESIGN RULES

These rules apply to EVERY piece of UI in the app. No exceptions.

## 1. NEVER use standard system emojis
No 🔒 no 😊 no 🔥 no ✨ no ⭐ — NEVER. Standard emojis break the premium feel and visual identity.

Instead, ALWAYS use:
- **Custom SVG icons** from our icon set (zodiac, planets, aspects, moon phases)
- **Custom minimal line icons** for UI elements (lock, fire/flame, star, chevron, check, bell, heart, etc.)
- **Typographic symbols** where appropriate (·, —, →, ✦, △, □, ☍)
- All custom icons: 2px stroke, rounded caps, rendered in our color palette

For specific replacements:
- Lock icon: Custom padlock SVG in fog (#9B9389), not 🔒
- Streak fire: Custom flame SVG in amber (#C4956A), not 🔥
- Success check: Custom checkmark SVG in sage (#7C8B7E), not ✓ or ✅
- Mood indicators: Custom minimal face illustrations in our palette, not emoji faces
- Star/sparkle: Custom four-point star SVG (✦) in amber, not ⭐ or ✨
- Navigation arrows: Custom chevron SVGs, not → emoji

## 2. Every UI element must use Siderea's color palette
No system blues, no default greys, no unthemed elements. Every color must come from our tokens:
- night (#2D2A26), dusk (#4A4540), fog (#9B9389), mist (#D4CEC6), cloud (#F0EDE8), linen (#FAF8F5)
- sage (#7C8B7E), amber (#C4956A), twilight (#8B7E9B), mars (#B05B5B)
- Gradients: Dawn (twilight → amber), Aurora (sage → twilight), Night Sky (night → dusk → twilight)

## 3. Typography hierarchy is strict
- Display/Hero text: Cormorant Garamond Regular 36px
- Headings: Cormorant Garamond Medium 24px
- Reading text/Intentions: Cormorant Garamond Italic 20px
- Body: Inter Regular 15px, line-height 1.65
- Caption: Inter Medium 12px, letter-spacing 0.5px
- Label/Section headers: Inter SemiBold 11px, letter-spacing 2px, uppercase
- No other font sizes or weights. Stay within this system.

## 4. Component consistency
- Cards: 16px border radius, cloud background, subtle shadow (0 1px 4px rgba(0,0,0,0.06))
- Locked cards: cloud background, 1.5px dashed mist border, 16px radius, custom lock SVG in fog, sage CTA pill
- Pills: 100px border radius, white background, subtle shadow, Inter Medium 13px
- Buttons (primary): sage background, white text, 100px radius, 12px 24px padding
- Buttons (secondary): transparent, sage text, sage border
- Spacing: 4px base. Use 8, 12, 16, 24, 32, 48 consistently. No arbitrary values.

## 5. Visual quality bar
Every screen should feel like it belongs in a premium wellness magazine. If a component looks like a wireframe, a placeholder, or a default system element, it's not done. Compare against The Pattern's warmth and CHANI's editorial quality.

---

# ABOUT THE FOUNDER

Chris Hagenkötter, solo founder based in Cologne, Germany.
- Background: Brand Partnerships & Influencer Marketing (Dove x Bridgerton, LEGO x Pokémon)
- Technical: React (advanced), Firebase, Claude API, Tailwind, Vite
- Mindset: Lean MVP, automation-first, revenue-focused
- Language: German for communication, English for code/product

---

# TECH STACK

```
Frontend:     React Native (Expo, TypeScript, Expo Router)
Styling:      NativeWind (Tailwind for React Native)
State:        Zustand (local) + Firestore (persistent)
Backend:      Firebase (Auth, Firestore, Cloud Functions, Cloud Messaging)
              Project: side-test-2d4c4 (test), region: europe-west3 (Frankfurt)
              Functions region: europe-west1
AI:           Claude API (Sonnet for readings, Haiku for prompts)
Astro Engine: Swiss Ephemeris (npm swisseph, server-side only)
Payments:     RevenueCat (Apple/Google subscription abstraction)
Analytics:    PostHog (retention, conversion tracking)
Email:        Resend (transactional + newsletter)
Affiliate:    Custom promo-code system via RevenueCat attributes (V1)
```

---

# ARCHITECTURE PRINCIPLES

1. **Batch over Realtime:** Daily readings pre-generated via Cloud Functions cron, NOT on-demand. Pull-to-refresh triggers on-demand as fallback.
2. **Offline-first:** Cache today's reading + chart data locally.
3. **Progressive disclosure:** Summary first, detail on tap.
4. **Freemium with visible value gap:** Free users see THAT premium content exists (blurred/locked cards take up space). The value gap must be visible on EVERY screen, EVERY time the app opens.
5. **GDPR by design:** All user data under /users/{userId}/. Single deleteUserData() wipes everything.
6. **No standard emojis:** See Critical Design Rules above.

---

# CURRENT BUILD STATUS

## What's Built & Functional

**Infrastructure — 100%**
- Firebase: Auth (email/password + anonymous), Firestore (Frankfurt), Cloud Functions (9 deployed)
- Cloud Functions: dailyEphemeris, genericHoroscopes, userTransits, personalReadings, morningNotifications, calculateChart, generateReading, generateWeeklyReading, callAI, deleteUser
- Firestore security rules deployed
- Swiss Ephemeris on backend only

**Onboarding — 100%**
- 9 screens: Welcome → Value props → Birth data → Intent + ref code → Chart reveal → Notifications
- Smart auth: auto-detects login vs register, guest mode, forgot password

**Today Tab — ~85%**
- Daily reading with 3 life-area sections (Relationships, Career, Inner World)
- Free: overall energy visible, life areas as locked cards (blurred with custom lock icon + sage CTA)
- Moon phase with illumination %
- Active transit pills (need interactivity fix)
- Journal prompt shortcut
- Pull-to-refresh triggers generateReading
- "Upcoming Transits" section (premium locked for free)
- "Weekly Deep Dive" teaser (premium locked for free)
- "Ask Siderea" coming soon teaser
- Missing: Mood/energy check-in, streak counter, transit pill tap behavior

**Chart Tab — ~85%**
- Natal chart wheel (SVG, needs visual upgrade)
- Planet cards with expandable interpretations
- House labels (human-readable: "House 6 · Daily Life & Health")
- Locked planet cards for free users with teasers
- Paywall triggers wired
- Missing: Chart wheel visual quality, "Understanding Your Chart" collapsible, "Your Big Three" section, Aspects section

**Journal Tab — ~80%**
- Write area with prompt display
- Optimistic save with Firestore write
- Monthly grouping, newest first
- Free tier limit (1/day) with paywall teaser
- Missing: Streak counter, mood/energy tracking, streak milestone celebrations

**Settings Tab — 100%**
- Upgrade card (free users), notification toggles, sign out, delete account (GDPR)

**Payments — 50%**
- RevenueCat SDK integrated, PaywallModal built, 4 touchpoints wired
- Blocked: RC products not configured in App Store Connect yet

**Weekly Deep Dive — Built, not tested**
- Cloud Function (Sunday 22:00 UTC cron + callable)
- Full screen with all sections
- Teaser on Today tab

---

# WHAT'S BEING BUILT NOW

1. Visual consistency (all locked cards to one standard, no emojis)
2. Transit pills interactivity (tap → explanation modal or paywall)
3. Chart wheel SVG redesign (proper zodiac symbols, house cusps, planet markers, aspect lines)
4. "Understanding Your Chart" collapsible educational section
5. Journal streak counter + milestone celebrations
6. Daily mood/energy check-in (custom icons, not emoji)
7. Mood & transit correlation charts (Premium V1.5 teaser now)

---

# FIRESTORE DATA MODEL

```
users/{userId}                         → Profile, subscription, settings, streak data
users/{userId}/chart/natal             → Natal chart (planets, houses, aspects)
users/{userId}/readings/{date}         → Daily readings (with relationships/career/innerWorld fields)
users/{userId}/readings/week_{date}    → Weekly deep dive readings
users/{userId}/journal/{entryId}       → Journal entries
users/{userId}/transits/{date}         → Daily personal transits
users/{userId}/transits/upcoming       → 14-day transit forecast
users/{userId}/checkins/{date}         → Daily mood/energy check-ins
horoscopes/{date}_{sign}               → Generic sun-sign horoscopes (free, shared)
ephemeris/{date}                       → Daily planetary positions (shared)
```

---

# DESIGN SYSTEM: "WARM CELESTIAL"

## Logo
Variant C: Crescent Moon mark + Cormorant Garamond wordmark. Small amber star-dot accent.

## Colors
```typescript
export const colors = {
  night:     '#2D2A26',  // Primary text, headings
  dusk:      '#4A4540',  // Body text
  fog:       '#9B9389',  // Secondary text, captions, locked icons
  mist:      '#D4CEC6',  // Borders, dividers
  cloud:     '#F0EDE8',  // Cards, input backgrounds
  linen:     '#FAF8F5',  // App background
  sage:      '#7C8B7E',  // Primary accent, CTAs, harmonious aspects
  amber:     '#C4956A',  // Warmth, attention, tense aspects, Sun icon, streak flame
  twilight:  '#8B7E9B',  // Celestial, zodiac/planet icons
  mars:      '#B05B5B',  // Errors, destructive actions
  deepNight: '#1A1816',  // Dark mode background
  ember:     '#252220',  // Dark mode cards
  moonlight: '#F5F2EE',  // Dark mode primary text
};
```

## Gradients
- Dawn (onboarding, premium highlight): twilight → amber
- Aurora (premium badge): sage → twilight  
- Night Sky (share cards): night → dusk → twilight

## Icons
Custom line icons. 2px stroke at 48px, rounded caps/joins. NEVER standard emojis.
- Zodiac (12): twilight
- Planets (10): twilight, Sun in amber
- Aspects (5): sage (harmonious), amber (tense), fog (neutral)
- Moon phases (8): twilight
- UI icons (lock, flame, check, bell, chevron, star, etc.): fog or contextual color
- Mood faces (5): custom minimal illustrations in our palette, NOT emoji
- Sizes: 16px (inline), 20px (pill), 32px (list), 48px (card), 72px (hero)

---

# CLAUDE API PROMPTS

## Daily Reading (Premium) — Output Format
```json
{
  "headline": "Max 10 words",
  "energy": "2-3 sentences overall tone",
  "focus": "2-3 sentences main theme",
  "relationships": "2-3 sentences, Venus/7th house based",
  "career": "2-3 sentences, Saturn/10th house based",
  "innerWorld": "2-3 sentences, Moon/12th house based",
  "doThis": "1 sentence — Embrace",
  "avoidThis": "1 sentence — Release",
  "reflection": "Journal prompt question",
  "intention": "Max 8 words, poetic"
}
```

## Weekly Deep Dive (Premium) — Output Format
```json
{
  "weekTitle": "3-5 word thematic title",
  "dateRange": "March 24 – March 30, 2026",
  "overview": "3-4 sentences",
  "firstHalf": "3-4 sentences Mon-Wed",
  "secondHalf": "3-4 sentences Thu-Sun",
  "keyTransit": "2-3 sentences most important transit",
  "challenge": "1-2 sentences",
  "opportunity": "1-2 sentences",
  "weeklyReflection": "Journal question for the week",
  "weeklyIntention": "Max 10 words"
}
```

## Model Selection
- Personalized daily readings: Sonnet (temp 0.7, max_tokens 1100)
- Generic horoscopes: Haiku (temp 0.6)
- Journal prompts: Haiku (temp 0.8)
- Weekly deep dive: Sonnet (temp 0.7)
- Transit explanations: Haiku (temp 0.5)

## Cost: ~€0.57/user/month (88% margin at €4.99)

---

# PREMIUM vs FREE — What's Visible Where

| Feature | Free (visible) | Premium |
|---|---|---|
| Daily Reading: Overall Energy | Full text (generic sun-sign) | Full text (personalized) |
| Daily Reading: Relationships | Locked card (blurred, visible) | Full text |
| Daily Reading: Career | Locked card (blurred, visible) | Full text |
| Daily Reading: Inner World | Locked card (blurred, visible) | Full text |
| Embrace / Release | Generic | Personalized |
| Transit Pills | Names visible, not tappable | Tappable with AI explanation |
| Upcoming Transits | "X transits approaching" locked | Full timeline with details |
| Weekly Deep Dive | Title + 1 sentence teaser | Full 500-word reading |
| Natal Chart | Sun, Moon, Rising (3 planets) | All 10 planets + houses + aspects |
| Chart Interpretations | Big Three only | All planets with house context |
| Journal | 1 prompt/day | Unlimited, transit-based |
| Mood/Energy Check-In | Free (builds data) | Free (builds data) |
| Mood & Transit Patterns | Locked teaser | Charts + AI insights (V1.5) |
| Push Notifications | Morning reading | Morning + Evening + Transit Alerts |
| Ask Siderea (Chat) | Coming Soon teaser | V1.5 |

---

# PAYWALL DESIGN

Soft paywall, no gates, no dark patterns. But the value gap must be VISIBLE.

**The locked card standard (applies everywhere):**
- Background: cloud (#F0EDE8)
- Border: 1.5px dashed, mist (#D4CEC6)
- Border radius: 16px, padding: 24px
- Lock icon: Custom padlock SVG, 16px, fog (#9B9389)
- Description: Inter Regular 14px, dusk, centered
- CTA: Sage pill button "Unlock Premium →"
- Every locked card opens PaywallModal on tap

---

# GAMIFICATION

## Journal Streaks
- Custom flame icon (amber SVG, NOT emoji) + count in Journal tab header
- Stored: streak.current, streak.longest, streak.lastEntryDate in user profile
- Milestones at 3, 7, 14, 30 days with custom celebration UI (not emoji)

## Daily Check-In
- 5 mood states: custom minimal face illustrations (calm, happy, neutral, sad, frustrated)
- Energy: 1-5 custom dot indicators that fill with amber on tap
- Stored: users/{userId}/checkins/{date}
- After selection: minimizes to single line showing choices

## Mood & Transit Correlation (Premium V1.5)
- Line chart: mood/energy over 30 days with transit dates overlaid
- AI insight: "You tend to feel more energized during Mars transits to your Sun"

---

# AFFILIATE / CREATOR SYSTEM

Ref code field in onboarding (Screen 7) + Settings.
Code stored as RevenueCat attribute: creator_ref.
Bounty: €3/monthly, €12/annual conversion.
Ambassador (earned): €5/€18 bounty + €100/mo base + milestone bonuses.

---

# CLOUD FUNCTIONS SCHEDULE

1. 00:00 UTC: dailyEphemeris — planetary positions
2. 00:15 UTC: genericHoroscopes — 12 sun-sign horoscopes (Haiku)
3. 00:20 UTC: userTransits — personal transits + 14-day forecast
4. 00:30 UTC: personalReadings — premium user readings (Sonnet)
5. 07:00/tz: morningNotifications — FCM push with reading teaser
6. Sunday 22:00 UTC: generateWeeklyReading — weekly deep dive (Sonnet)
7. On-demand: calculateChart, generateReading, callAI, deleteUser

---

# REMAINING WORK TO LAUNCH

**Must-have:**
- EAS build config (eas.json) — 1h
- RevenueCat products in App Store Connect — 2h
- projectId fix in messaging.ts — 5 min
- PostHog events (screen views + purchase funnel) — 2h
- App Store assets (icon, screenshots) — 4-6h
- Privacy policy + terms live at siderea.app — 2h
- TestFlight internal build — 1h

**Nice-to-have:**
- Share cards for readings — 3h
- Transit alert push notifications — 4h
- Ask Siderea AI chat (V1.5) — 6h

---

# CODING RULES

- TypeScript strict, no `any`
- Functional components + hooks only
- All Firebase through lib/firebase/
- All Claude API through lib/ai/
- All astro through lib/astro/
- Expo Router file-based routing
- NativeWind for styling
- Error boundaries on every screen
- English UI text in constants
- NEVER use standard emojis in any UI component
- ALWAYS use custom SVG icons from our icon set or create new ones in our style
- Every color must come from our palette — no system defaults
- Every new component must match the Warm Celestial design system before it's considered done

---

*This file is read by Claude Code on every session start. Keep it updated.*
