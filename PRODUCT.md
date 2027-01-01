# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Members of twelve-step recovery fellowships (NA first), from a first day to decades clean. They use a phone, often a low-end Android, sometimes in a crisis at 2am, sometimes on a phone a partner, parent or parole officer may pick up. Their job: stay connected to people and meetings, keep their clean date, do step work, and reach a human fast when it is bad.

Also first-class:
- **Sponsors** reading a sponsee's step work through the `/sponsor` link and keeping private notes on it.
- **Home-group servants** (secretaries, treasurers) running a meeting. Only the share timer exists today; the rest is an idea in `docs/VISION.md`.

## Product Purpose
A private, offline-first recovery companion: clean time, step work, journal, meetings near you, contacts, and Talk (their own people and regional help lines, one tap away), plus an end-to-end encrypted sponsor link. It succeeds when the member reaches a person or a meeting, not when they spend more time in the app.

## Positioning
A pipe between members, not a mirror of their data: no account, no ads, no tracking, everything on the phone unless the member shares it. Every reward is meant to come from another member or from the member's own story. A neighbouring wellness app could not truthfully claim that.

## Operating Context
- Rooms and rituals: meetings, keytags, sponsors, notebooks, "just for today", clean dates.
- Crisis use at night, one-handed, shaking, with little battery and patchy signal.
- Shared or checked phones: nothing on screen may out the member to someone looking over their shoulder.
- Offline first. BMLT is the source of meeting data and is cached on the device.

## Capabilities and Constraints
- Stack: React 19, TypeScript, Vite, Tailwind, Radix UI, Zustand, wouter, framer-motion, Capacitor (iOS and Android wrapper plus a PWA). `pnpm`; there is no `test` script, the checks are `pnpm check:fast` (types, lint, self-checks, build), `pnpm check:browser` (every browser suite on that build) and `pnpm check:full` (both). See `README.md`.
- Screens, from the routes in `src/App.tsx`:
  - In the bar: Home, Meetings, Garden, More.
  - From More: Steps, Journal, Contacts, Sponsor link, In the room, Share timer (a tab of Meetings), Today's reflection, Worksheets, Resources, Writing Helper (`/ai-sponsor`), Mood analytics, Achievements, Avatar, Settings, and, hidden in discreet mode, Plan for a hard day and Share your days (a plain picture of days clean, also in the keytag sheet).
  - Reached another way: Coming back (after a later clean date, after an evening check-in that says they used, or from Resources), Usage insights (from Settings) and `/emergency`, which is Talk on a page of its own.
  - Before the app is set up: Landing while the saved record opens, Onboarding, and a guest version of Meetings.
  - For someone who is not the member: `/sponsor` reads shared step answers, `/leave` records a voice message.
- Opens over a screen, with no address of its own: Talk and Ride it out (both in the bar; Ride is also on Home), Piece by piece (from More) and Hear from your people (from More, hidden in discreet mode).
- Confirmed decision: Achievements, Mood analytics and the Writing Helper sit in More, Usage insights in Settings, and there is no streak or points wording in the UI. Features keep working; nothing is deleted. Points and streaks are still recorded in code.
- Owner's decision, 25 December 2026: the bar is Home, Meetings, Garden, More and Talk. Steps and Journal lead More. The garden grows from clean time and what the member does, and never shrinks, scolds or counts a miss.
- Owner's requests, 27 December 2026, now built: Ride it out (a marble to steer in a hard moment, added to the bar beside Talk), Piece by piece (a shape puzzle), backgrounds that unlock with clean time and are kept for good, Coming back, and Plan for a hard day. The games have no score, timer or game over.
- Privacy rules from `.github/copilot-instructions.md`: no analytics, ads or tracking without explicit opt-in; journal, contacts and sponsor data are highly sensitive; never present AI as medical care or a substitute for meetings, a sponsor or emergency services.
- Content rule: original wording only (no copied fellowship literature; the step questions do not meet this yet, see Evidence on Hand), first names only, no fellowship logos, never affiliated and always says so.
- Budget: small, fast on cheap Android, works offline.
- Undecided: whether the points system is retired in code (streak tracking already is); whether the step questions need rewriting (slice 09 in `docs/overhaul/BRIEF.md`); which fellowships beyond NA; languages beyond English.

## Brand Commitments
- Name: Recovery Companion.
- The app mark (`assets/icon.svg`): a path of steps rising to a ring of sun, jade gradient on #0a0e1b. Preserve the mark.
- Voice (from `docs/VISION.md`): warm, plain, people-first; no emoji, no exclamation marks, no streak or points language.
- The look as built is described in `design.md`. The owner has not signed off a final direction (slice 04 in `docs/overhaul/BRIEF.md`).

## Evidence on Hand
- `docs/VISION.md` (product vision), `docs/overhaul/PROGRESS.md` (what is live), `docs/RUNBOOK.md` (release and recovery), `docs/FOUNDATION.md` (code notes), `docs/mvp/sponsor-link.*.md` (old design notes).
- Content in `public/content/`: questions for the twelve steps, two worksheets, achievements. Do not call the step questions original: at least two in Step One closely match copies of the NA Step Working Guide and the rest are unchecked.
- A published design-system artifact from an early session (Night/Day, jade and dawn, Instrument Serif): an input, not a decision.
- Absent: real member quotes, store metrics, real keytag art. None may be invented.

## Product Principles
1. People before metrics: the app points the member at a person, a meeting or their own story.
2. Calm at 2am: crisis paths are one tap, legible in the dark, never delayed or hidden.
3. Private by default: first names, on-device data, nothing on screen that outs someone.
4. Light on a cheap phone: offline, small, smooth.
5. Original words, no affiliation: never copy literature or borrow a fellowship's marks.

## Accessibility & Inclusion
- Touch targets of at least 44px; crisis actions larger.
- Text contrast of at least 4.5:1 in every theme; success and danger never told apart by hue alone.
- Honour `prefers-reduced-motion`; the app already disables animation under it.
- Safe for shared phones; works one-handed.
