# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Members of twelve-step recovery fellowships (NA first), from a first day to decades clean. They use a phone, often a low-end Android, sometimes in a crisis at 2am, sometimes on a phone a partner, parent or parole officer may pick up. Their job: stay connected to people and meetings, keep their clean date, do step work, and reach a human fast when it is bad.

Also first-class, confirmed this session:
- **Sponsors** reading a sponsee's step work through the `/sponsor` link and keeping private notes on it.
- **Home-group servants** (secretaries, treasurers) running a meeting. Planned in `docs/VISION.md`, not built yet.

## Product Purpose
A private, offline-first recovery companion: clean time, step work, journal, meetings near you, contacts and a safety plan with SOS, plus an end-to-end encrypted sponsor link. It succeeds when the member reaches a person or a meeting, not when they spend more time in the app.

## Positioning
A pipe between members, not a mirror of their data: no account, no ads, no tracking, everything on the phone unless the member shares it. Every reward is meant to come from another member or from the member's own story. A neighbouring wellness app could not truthfully claim that.

## Operating Context
- Rooms and rituals: meetings, keytags, sponsors, notebooks, "just for today", clean dates.
- Crisis use at night, one-handed, shaking, with little battery and patchy signal.
- Shared or checked phones: nothing on screen may out the member to someone looking over their shoulder.
- Offline first. BMLT is the source of meeting data and is cached on the device.

## Capabilities and Constraints
- Stack: React 19, TypeScript, Vite, Tailwind, Radix UI, Zustand, wouter, framer-motion, Capacitor (iOS and Android wrapper plus a PWA). `pnpm`; `pnpm lint` and `pnpm build` must pass. No test script exists.
- Existing screens: Home, Steps, Journal, Meetings, Emergency, Contacts, Resources, Worksheets, Settings, More, Analytics, Usage Insights, Achievements, AI Sponsor, Sponsor connection, Sponsor view, Onboarding, Landing.
- Confirmed decision (this session): Achievements, Insights and AI Sponsor are demoted out of the main navigation into More, and streak and points wording leaves the UI. Features keep working; nothing is deleted.
- Owner's decision, 25 December 2026: the bar is Home, Meetings, Garden, More and Talk. Steps and Journal lead More. The garden is the one playful thing: it grows from clean time and what the member does, and never shrinks, scolds or counts a miss.
- Privacy rules from `.github/copilot-instructions.md`: no analytics, ads or tracking without explicit opt-in; journal, contacts and sponsor data are highly sensitive; never present AI as medical care or a substitute for meetings, a sponsor or emergency services.
- Content: original wording only (no copied fellowship literature), first names only, no fellowship logos, never affiliated and always says so.
- Budget: small, fast on cheap Android, works offline.
- Undecided: whether the points and streak systems are retired in code; which fellowships beyond NA; languages beyond English.

## Brand Commitments
- Name: Recovery Companion.
- The app mark (`assets/icon.svg`): a path of steps rising to a ring of sun, jade gradient on #0a0e1b. Preserve the mark.
- Voice (from `docs/VISION.md`): warm, plain, people-first; no emoji, no exclamation marks, no streak or points language.
- Visual direction is not pinned: the user chose to roll fresh directions.

## Evidence on Hand
- `docs/VISION.md` (product vision), `docs/FOUNDATION.md`, `HANDOFF.md`, `docs/mvp/sponsor-link.*.md`.
- Original content in `public/content/` (twelve steps, worksheets, mindfulness, achievements).
- A published design-system artifact from this session (Night/Day, jade and dawn, Instrument Serif): an input, not a decision.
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
