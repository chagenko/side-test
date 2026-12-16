# Siderea — AI user tests (sandbox)

Run against **https://siderea-staging.web.app** only. Never production.
Personas from `scripts/seed-sandbox.mjs` (password `Sandbox-2026!`). New-user scenarios create
`agent-<date>-<n>@test.siderea.app` accounts.

## Agent prompt (paste into Claude in Chrome / a Playwright agent, one scenario per run)

> You are {persona}. Open https://siderea-staging.web.app on a phone-sized window (390×844).
> Goal: {goal}. Behave like this person would: read what is on screen, don't guess hidden URLs,
> don't use developer tools. Think aloud briefly at every screen.
> Stop after 15 minutes or when the goal is reached or impossible.
> Report in this exact format:
> 1. Reached goal: yes / partly / no
> 2. Steps taken (screen → action), with the time you spent on each screen
> 3. Every moment of confusion, hesitation or doubt, quoting the text that caused it
> 4. Anything that looked broken, slow (> 3 s), cut off, overlapping or off-brand
> 5. What you understood about: your Soul Season, your chart, premium vs free
> 6. Would you come back tomorrow? Why / why not? (1–5)

## Scenarios

| # | Persona | Goal | Pass criteria |
|---|---------|------|---------------|
| A1 | New user "Mara", 29, curious, no birth time, uses phone | Sign up and see your first reading | Done in < 4 min; no "wrong password" dead end; privacy screen understood; reading is not placeholder text |
| A2 | New user who only accepts required data | Sign up with "Only required" and use the app | Never asked about data again; check-in shows the Settings hint, no modal |
| A3 | "Mara" after sign-up | Explain your Soul Season in one sentence | Correct season + meaning in own words; no "I'm old" misreading |
| A4 | "Jonas" (premium, skeptic) | Find out why today feels the way it does | Opens a transit explanation; explanation < 4 s; finds it specific, not generic |
| A5 | "Leyla" (missed 2 days) | Keep your rhythm | Understands the pause day; streak continues after check-in; no shame wording |
| A6 | New user, free | Decide whether premium is worth it | Paywall reachable from ≥ 2 places; price and trial clear; "Simulate purchase" unlocks content within 10 s |
| A7 | Guest | Try without account, then keep your data | Guest gets chart + reading; upgrade keeps chart, journal, check-ins |
| A8 | "Ava" (Sydney) | Read your Soul Season | Contrast line uses southern season (December = summer) |
| A9 | Any persona, offline | Open the app without network (DevTools offline is allowed here) | Reading and chart still visible; clear offline message, no blank screens |
| A10 | "Tom" | Delete your account | Account and all data gone; cannot sign in afterwards |

## Scoring (per run, write into the test log)

- Task success rate (yes = 1, partly = 0.5)
- Time to first reading (A1), time to understand Soul Season (A3)
- Confusion points per scenario (target ≤ 1)
- Return intent 1–5 (target ≥ 4)

Log results in `tests/agents/LOG.md`: date, scenario, model/agent, outcome, top issue.
