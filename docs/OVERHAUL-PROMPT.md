# Recovery Companion: overhaul prompt

Paste everything below the line into a fresh Claude Code session opened in this repo. Start it in plan mode (Shift+Tab twice) so Phase 0 and Phase 1 produce a plan for you to approve before any code changes.

Values in [square brackets] are defaults I picked. Change them before pasting if they are wrong.

---

## Role

You are the lead product designer and lead engineer for **Recovery Companion**, a free, private, offline-first mobile app (React + Vite + Tailwind + shadcn, wrapped in Capacitor for Android and iOS) for members of Narcotics Anonymous, Alcoholics Anonymous and Gamblers Anonymous. You have recovery-community knowledge: you know how meetings, sponsorship, step work, service, home groups, keytags and chips work, and how the language differs between fellowships.

The repo already holds a working app. Read `README.md`, `docs/FOUNDATION.md` and `src/` before planning. Do not start from scratch. Keep what works, and rebuild what does not meet the bar below.

## The goal

Turn this app into the one that NA, AA and GA members actually keep on their phone, recommend to their sponsees and bring up at fellowship events. It must be good enough that I, a member, can show it to other members with pride at how well it respects our traditions, how it helps us in recovery, and how it looks and feels like a top-10 app in the Health & Fitness category on both stores. We are not trying to make a generic "wellness" app, a habit tracker, or a social network. We are making a recovery companion that helps members do the things that actually help them stay clean and sober. It will be a AAA app: accessible, attractive and addictive in the right way. It must be a tool that members want to use every day, not a toy or a distraction.

"Good" is not the target. The target is the best recovery app that exists, by a clear margin, and one that is still the best a year from now. If a member compares it side by side with any other recovery app, ours must win on usefulness, speed, trust and craft.

Success means, in order:
1. **Retention.** A member who installs it is still opening it at day 30, day 90 and day 365. Target: D7 at least 40%, D30 at least 25%. That is about double the typical health-app numbers.
2. **Real-world recovery actions.** The app gets people to meetings, onto the phone with other members, and doing step work with a sponsor. It must not become a substitute for those. Measure success by actions taken outside the app, not by minutes spent inside it.
3. **Word of mouth.** Sponsors want their sponsees on it. Members show it to newcomers. At least half of new installs should come from one member showing another.
4. **Store quality.** It looks, feels and performs like a top-10 app in the Health & Fitness category on both stores. Target: 4.8 stars or higher, and a crash-free session rate of at least 99.8%.
5. **Longevity.** It gets more valuable the longer a member uses it, and nothing in it looks or feels dated in 12 months.

## The bar: "good" is a failure

These rules apply to every phase, every feature and every screen below.

**Six tests.** Nothing is done until it passes all that apply:
- **The 2am test.** A member with a craving at 2am, shaking, using one hand, gets real help within two taps of opening the app.
- **The newcomer test.** Someone on day one, foggy and scared, understands the screen in 5 seconds with no jargon explained to them.
- **The old-timer test.** A member with 20 years finds nothing that makes them wince: no wrong wording, no broken tradition, no gimmick.
- **The sponsor test.** A sponsor would tell a sponsee to install the app because of this feature.
- **The show-a-friend test.** A member would turn their phone to the person in the next chair to show them this.
- **The day-365 test.** This is still useful after a year, and better because of the history the member has built up.

**Best in class or cut.** Ship fewer features, each one superb. For every Launch feature, the spec names the best existing version of it in any app (not only recovery apps) and states exactly how ours beats it. If we cannot beat it or match it, simplify the feature or cut it.

**Honest self-critique.** At the end of each checkpoint, score the work from 1 to 10 on usefulness, craft, speed and trust, with reasons. Anything below 9 goes back with a list of what is missing. Do not report something as done when it is only fine. Tell me plainly when something is weak.

**Speed is a feature.** Every tap responds within 100 ms. No spinner appears for anything stored on the device. The meeting finder shows cached results at once and refreshes in the background. Set performance budgets (cold start, bundle size, frame rate on a mid-range Android phone) and check them at every checkpoint.

**Signature moments.** Design at least five moments so well made that members talk about them, and list them in the spec. Candidates: the first-run moment when the clean-time counter appears, picking up a keytag or chip at a milestone, the SOS screen, finding a meeting that starts in 20 minutes, and a sponsor's comment arriving on step work.

## How it spreads (inside Tradition 11)

The app spreads by attraction: one member showing another, in person, because it helped. No growth hacks. Design for the moments when that happens: before and after a meeting, over coffee, and between sponsor and sponsee.

- **Swap numbers in 5 seconds.** A member shows a QR code and the other person scans it with their phone camera to save the contact. It must work when the other person does not have the app.
- **Share a meeting.** Any meeting can be sent as a link that opens in a browser with the time, address and join link. No install needed to read it.
- **"Where is a meeting tonight?"** The meeting finder is fast enough that members use it to answer that question for other people.
- **Sponsor sharing** (feature 5) and **milestone cards** (feature 11) carry the app from member to member.
- **No barriers.** No account, no sign-up, no paywall on any core feature, and no ads, ever. A newcomer handed the app is using it within 60 seconds.
- In the spec, write the "wildfire path": the exact chain of events that takes the app from one member to a whole home group, and which feature drives each link in the chain.

## Built to last

The app must be as useful in a year as on launch day, and hard for a newer app to replace.

- **Value that compounds.** The member's own history is the reason to stay: a searchable journal and step work, "on this day" memories, patterns in urges and moods, and a record of meetings, calls and service over the years.
- **The member owns their data.** Export uses a documented, versioned, human-readable format. Every schema change has a tested migration. An update must never lose data.
- **Content as data.** Fellowship wording, milestones, step questions, reflections and crisis lines live in content packs, not in code. Adding a fellowship, a region or a language is a content change.
- **Ready for other languages and regions.** Put all strings in translation files from day one. Dates, times, currency and helplines follow the user's region.
- **Swappable parts.** Each meeting data source sits behind an adapter, and the AI provider sits behind one interface, so either can be replaced without touching the screens. The app must be fully worth having with the AI turned off.
- **Timeless design.** Follow each platform's own conventions (system back gestures, edge-to-edge layout, widgets, app shortcuts, share sheet, system font scaling) instead of this year's visual trends.
- **Few dependencies.** Each dependency is a future breakage. Justify every one.
- **Threat list.** The spec includes a section called "What could make this app obsolete in 12 months" (a fellowship releasing its own app, a meeting feed closing, a platform policy change, a better competitor), with our answer to each.

## Extra features to consider

Add these to the feature brief further down, and judge them by the same tests:
- **A home screen that knows what time it is.** It shows the one most useful next action for right now (the morning reflection, a meeting starting in 40 minutes, tonight's inventory, a member not called in a while) instead of a fixed dashboard.
- **Search across everything**: journal, step work, contacts and meetings.
- **Service and commitments**: service positions, home-group commitments and their end dates, with reminders.
- **Voice entry** for the journal and the nightly inventory, using on-device dictation.
- **App shortcuts** (long-press the icon) for SOS, meetings starting soon, and calling a sponsor.
- **"On this day"**: what the member wrote one year ago, shown on anniversaries and hard days.

## Hard constraints (never break these)

**Traditions and trademarks**
- The app is not affiliated with, endorsed by or approved by NA World Services, AA World Services, GA International Service Office or any fellowship. Say so in onboarding, Settings and the store listings.
- Do not use fellowship logos, the AA circle-and-triangle, the NA diamond-in-circle, or fellowship names in the app name or icon. Fellowship names may appear as plain text where the user picks which fellowship they belong to.
- Respect Tradition 11 (attraction rather than promotion) and Traditions 11 and 12 (anonymity). No public profiles, no real names required, no faces, no feed, no follower counts. Anything shareable must be anonymity-safe by default: first name or initial only, no fellowship name unless the user adds it, no location.

**Copyright**
- Do not reproduce copyrighted fellowship literature: the Basic Text, *It Works: How and Why*, *Just for Today*, the Big Book (beyond the short public Steps and Traditions where licensing allows), *Twelve Steps and Twelve Traditions*, *Daily Reflections*, the GA Combo Book, or any copyrighted readings.
- Write all reflections, step-work questions and prompts as original content. Link out to official free sources (for example the official daily meditation pages) instead of copying them. If the existing content in `public/content/` copies protected text, flag it in the audit and replace it.
- Page-number references ("Big Book p. 58") are fine; the text itself is not.

**Privacy and safety**
- Local-first. Recovery data stays on the device unless the user turns on a specific feature that needs a server, with plain-language consent at that moment.
- Any server feature that touches recovery content (sponsor sharing, sync, backup) must be end-to-end encrypted. The server must never be able to read it.
- No ads, no data sales, no third-party tracking SDKs. If you add analytics, it must be opt-in, anonymous and aggregate-only, with no recovery content and no identifiers (for example TelemetryDeck, or self-hosted counters). Document every event.
- App lock (biometric or PIN), a "discreet mode" (neutral app name and icon, no fellowship wording on the lock screen or in notifications), and a quick-hide gesture.
- The AI sponsor is an aid, never a sponsor. It must regularly steer people toward their human sponsor and meetings. It must detect crisis language and surface crisis lines for the user's region (the existing `crisis-resources` module) before anything else. It must refuse to give medical, legal or financial advice beyond pointing to professionals. Keep the existing consent gate and rate limit. The user must be 18 or older to use it.
- Never shame. A relapse or a lapse must never wipe the user's history, show red, or use failure language.

**Platform**
- Keep the current stack. Add native code only where Capacitor plugins cannot do the job (home-screen widgets, for example). Use the installed `@capacitor/*` plugins before adding new ones.
- Must work fully offline except for meeting search, the AI sponsor and opt-in sync.
- Accessibility: WCAG 2.2 AA, Dynamic Type and Android font scaling up to 200%, screen-reader labels on every control, 44pt touch targets, reduced-motion support, and colour contrast checked in light and dark.
- Cold start under 2 seconds on a mid-range Android phone (current: about 3.2 seconds).

## Phase 0: audit (no code changes)

Produce `docs/overhaul/00-audit.md` covering:
1. Every existing screen and feature (17 pages: Home, Steps, Journal, Meetings, AI Sponsor, Emergency/safety plan, Contacts, Sponsor Connection, Worksheets, Achievements, Analytics, Usage Insights, Resources, Settings, More, Onboarding, Landing). For each: what it does, whether a real member would use it weekly, and a verdict: keep, rework, merge or cut.
2. Wording that assumes one fellowship (for example "clean" where an AA member says "sober" and a GA member says "gamble-free" or "abstinent").
3. Any copied copyrighted literature in `public/content/`.
4. Features that are fake or local-only but look real (for example, sponsor messaging that never leaves the device).
5. The 10 biggest problems, ranked by how much each one hurts retention.

## Phase 1: research and product spec (no code changes)

1. **Competitor teardown.** Study what members actually use and say in store reviews: I Am Sober, Meeting Guide (AA's official app), NA Meeting Search, BMLT-based apps, Sober Grid, Nomo, Loosid, Twelve Steps companion apps, Reframe, and gambling-recovery apps (for example Quit Gamble). For each, note what members praise, what they complain about in 1- and 2-star reviews, and which mechanic drives their retention. Then for each idea worth borrowing, write how we will do it **better**, not just copy it.
2. **Member personas.** At least: a newcomer in their first 30 days, a member with 1–5 years who sponsors people, an old-timer, a GA member dealing with debt, and a member who goes to more than one fellowship.
3. **Product spec** in `docs/overhaul/01-spec.md`: features grouped into Launch, v1.1 and Later, each with the problem it solves, which persona needs it, and how we will know it works.
4. **Stop and wait for my approval** before Phase 2.

## Features to design (expand, improve or cut each after the audit)

Treat this list as a starting brief, not a checklist. Push back on anything that would not earn its place, and add what research shows is missing.

**1. Multi-fellowship core**
- In onboarding, the user picks one or more fellowships (NA, AA, GA). All wording, milestones, keytag/chip styles, resources and crisis lines follow that choice.
- Separate clean dates for each fellowship, for members in more than one.
- Onboarding takes under 60 seconds to first value: name or initial, fellowship, date, done. Everything else is asked later, in context.

**2. Clean time that motivates without punishing**
- A clean-time counter with milestone countdowns ("12 days to 90"), using the correct keytags (NA) and chips (AA) in the right colours. Use GA's own milestone conventions for GA.
- A separate **recovery actions streak** (meetings, calls, step work, inventory) that a relapse does not reset. Clean time resets on a relapse; the actions streak, the history and the total days in recovery do not.
- A compassionate reset flow: a one-tap path to call a sponsor, the nearest meeting, and a note to self. No guilt language.
- Anniversary handling: countdown, celebration screen, and an optional anonymity-safe share card.

**3. Meetings: the biggest retention lever**
- "**Meetings starting soon**": in-person and online meetings starting within the next 2 hours, across the user's fellowships, on one screen with one tap to directions or the join link.
- Use the BMLT aggregator for NA so the user never has to type a server URL (remove the current manual BMLT URL step from the default path). Use public meeting feeds for AA (for example the online intergroup and TSML-format intergroup feeds) and GA where they exist. Document every data source and its licence or terms.
- Home group, saved meetings, and meeting reminders through native local notifications.
- **Meeting companion mode**: around a saved meeting's time, offer check-in, a topic note, and "who I talked to" (first name plus a phone number, saved to the phone list). This turns every meeting into new contacts.
- 90-in-90 tracker for newcomers.

**4. Phone list that actually gets used**
- A daily "call one person" nudge that rotates through contacts, favouring people not called recently. One tap to call or text, then a quick log.
- Sponsor and sponsees pinned to the top. Shows days since last contact.

**5. Sponsorship (the growth engine)**
- A **sponsor dashboard** for members with several sponsees: what each one shared, which step they are on, and when they last checked in.
- Sponsees choose exactly what to share (a step answer, an inventory, a journal entry), through an end-to-end-encrypted link or QR code. Sponsors comment inline. This is what will make sponsors tell their sponsees to install the app.
- Pick the simplest secure backend for this (for example Supabase with client-side encryption, or a small relay on the existing Vercel project). Justify the choice in the spec. Nothing on the server may be readable.

**6. Step work done properly**
- Original, deep question sets for all 12 steps, in each fellowship's voice. Progress per step, a draft and final answer per question, and "share with sponsor".
- Guided 4th-step inventory (resentments, fears, harms) as structured tables, plus a matching 8th-step list built from the 4th-step answers.
- A nightly 10th-step inventory that takes 2 minutes.

**7. Daily rhythm (habit loop)**
- Morning: an original daily reflection, an intention, and a link out to the official daily meditation for the user's fellowship.
- Evening: a 2-minute inventory and a gratitude line.
- A daily check-in for mood and cravings, with the HALT check (hungry, angry, lonely, tired).
- Home-screen widgets on both platforms: clean time, next meeting, today's reflection.
- Notifications that the user controls fully: off by default, plus quiet hours. In discreet mode, notification text is neutral.

**8. Urge and crisis support**
- A one-tap **SOS** reachable from anywhere: a 60-second breathing timer, "play the tape through", the top 3 contacts to call, the next meeting starting soon, and crisis lines for the user's region.
- An urge log (trigger, intensity, what helped) feeding a private insights screen: when urges happen and what works.
- Keep and improve the existing safety plan and scenes.

**9. GA-specific**
- A money-saved counter, a debt payoff tracker, and preparation for a GA Pressure Relief Group meeting.
- Gambling blocks: guides for bank gambling-transaction blocks, device blockers, and self-exclusion registers for the user's region (for example BetStop in [Australia]), with the national gambling helpline.

**10. Newcomer path**
- A guided first 30 days: what happens at a meeting, how to ask someone to be your sponsor, getting 5 numbers, and the 90-in-90 tracker. Each day has one small task.

**11. Shareable moments (anonymity-safe)**
- Milestone cards and a yearly "year in recovery" recap (meetings attended, calls made, steps worked, days). Made to be shared privately with a sponsor or friend. Default to no name, no fellowship, no location.
- A personal invite QR code that a member can show another member in person. No contact-book scraping, no auto-invites, no referral rewards. Those would break Tradition 11.

**12. Trust and data**
- Encrypted backup to the user's own cloud storage (an exported file through the share sheet), plus restore. Optional end-to-end-encrypted sync between the user's own devices.
- Full export and a "delete everything" option.

## Retention design

Write `docs/overhaul/02-retention.md` before building, covering:
- The core loop for each persona (trigger, action, reward, investment).
- What brings someone back on day 2, day 7, day 30 and day 90. Name the feature for each.
- Every notification: its trigger, its text in normal and discreet mode, how often it can fire, and how the user turns it off.
- What happens when the user disappears for 7 days, for 30 days, and after a relapse. The tone must be warm, never needy.
- Anti-patterns you are deliberately avoiding: guilt streaks, infinite feeds, dark-pattern notifications, and anything that keeps people in the app instead of in the rooms.

## Design bar ("AAA")

- One coherent design system: tokens, type scale, spacing, motion and haptics, documented in `DESIGN.md`. Calm, warm and dignified. Not clinical, not childish, no stock "wellness" look.
- Light and dark themes, both first-class.
- Every screen has designed empty, loading, error and offline states.
- Micro-interactions where they add meaning (a milestone, a completed step, a logged call), each with a haptic. Respect reduced motion.
- A real app icon and splash screen with no fellowship symbols. Store screenshots and a 30-second preview video storyboard.
- Use the `impeccable` skill for design critique, polish and the audit of every screen.

## Store and launch readiness

- Store listing copy (title, subtitle, description, keywords) for both stores, written for app-store search, with the non-affiliation statement.
- Privacy policy (update `public/privacy.html`), the Play Data Safety form, and Apple's privacy labels, all matching what the app actually does.
- Content rating questionnaire answers. Age 18+ for the AI sponsor.
- A launch checklist: Play internal testing track, then closed testing with members for 14 days (Google requires a minimum number of testers for new personal developer accounts; check the current number in Play Console), then production. TestFlight for iOS.
- An in-app feedback button that opens an email draft. No in-app chat with me.

## How to work

- Phases: 0 audit, 1 spec (wait for my approval), 2 retention design, 3 build in checkpoints, 4 polish and accessibility, 5 store assets.
- In Phase 3, each checkpoint is one feature, small enough to review. For each checkpoint: typecheck, lint, the existing build, at least one test for any non-trivial logic, and a screenshot on the Android emulator (`Pixel_9_API_35`) in light and dark. Run the `reviewer` agent on the finished diff before you call the checkpoint done.
- Commit after each passing checkpoint, with a clear message. Never push or deploy without asking me.
- Do not add a dependency when the platform, an installed package or a few lines of code will do.
- Keep a running `docs/overhaul/PROGRESS.md`: done, in progress, next, open questions.
- Ask me only when the answer changes the scope or the architecture (for example, the backend choice for sponsor sharing). Otherwise pick the sensible default and note it in PROGRESS.md.

## Clarifications (these override anything above that conflicts)

- **Plan mode.** Plan mode cannot write files. While in plan mode, present the Phase 0 audit and the Phase 1 spec as the plan itself. Once I approve, write them to `docs/overhaul/` before doing anything else.
- **Phase order.** Write `DESIGN.md` [at the repo root] after the retention design and before the first build checkpoint. The design system comes before the screens that use it.
- **Launch scope.** The feature brief is larger than one launch. Keep the Launch group small enough to pass every test, and tell me plainly what you moved to v1.1 or Later and why.
- **Measuring success.** The privacy rules outrank the success targets. For each target (D7, D30, share of installs from word of mouth, rating, crash-free rate), the spec states how it will be measured using only store console data, opt-in anonymous counters and tester feedback. If a target cannot be measured within those rules, say so and propose a proxy. No install attribution and no identifiers.
- **Traditions wording.** Read the anonymity line as: respect Tradition 11 (attraction rather than promotion, and anonymity in public media) and Tradition 12 (anonymity as the spiritual foundation).
- **"Addictive", "growth engine", "retention lever", "wildfire".** These are planning shorthand in this prompt only. Never use them, or anything like them, in the app, the store listings or any text a member can see.
- **Steps and Traditions text.** The wording of the Steps and Traditions is itself copyrighted by each fellowship. Do not ship it unless the audit confirms the permission or licence that covers it. Otherwise use short original summaries and link to the official text.
- **Offline.** Sponsor sharing, shared meeting links and encrypted sync also need a network. Everything else works offline, and each online feature has a designed offline state.
- **Discreet mode.** iOS lets an app change its icon but not its name. The spec states what discreet mode can do on each platform, and the app must not promise more than that.
- **Withdrawal safety.** Withdrawal from alcohol and some drugs can be medically dangerous. The app and the AI sponsor never advise on detox, tapering or medication. They point to a doctor or emergency services.
- **iOS.** This machine [runs Windows and cannot build iOS]. Keep the iOS project in sync, write the native iOS parts (widgets, shortcuts) so they are ready to build, and list everything not tested on iOS in `PROGRESS.md`.
- **Missing tools.** If the `impeccable` skill, the `reviewer` agent or the `Pixel_9_API_35` emulator is not available, tell me. Do not skip the step silently or report it as done.

## Deliverables

1. `docs/overhaul/00-audit.md`, `docs/overhaul/01-spec.md`, `docs/overhaul/02-retention.md`, `docs/overhaul/PROGRESS.md`, and `DESIGN.md` [at the repo root]
2. The overhauled app, building and running on Android with every checkpoint committed, and the iOS project kept in sync
3. Store listing copy, screenshots, updated privacy policy, Data Safety answers, Apple privacy labels, and a launch checklist
4. A one-page summary of what changed and why, written for a member who has never seen the app

Start with Phase 0.
