# Recovery Companion overhaul brief (v3)

## Context

I am a member of Narcotics Anonymous and the owner of **Recovery Companion**, a free, private, offline-first mobile app for NA members that also supports their mental health. You are its designer and engineer for this overhaul. Bring recovery-community knowledge: how meetings, sponsorship, step work, home groups and keytags work, how NA members talk, and how recovery and mental health overlap for dual-diagnosis members.

**Who is doing this.** One owner, no team, no budget, no paid services beyond the existing free Vercel project. We work in Claude Code sessions of a few hours, each with limited context. Everything in this brief has to fit that.

**The app already works.** It has 17 screens, about 21k lines, a signed Android release bundle and an AI sponsor behind a consent gate. Build on it. Do not rebuild what works.

Before planning, read `README.md`, `docs/FOUNDATION.md`, `.github/copilot-instructions.md` and `src/`.

Repo facts:

- **Stack:** React 19, TypeScript, Vite, Tailwind, Radix/shadcn, Zustand with a persisted store, Capacitor. The package manager is pnpm.
- **Validation:** `pnpm lint` and `pnpm build`. There is no test runner yet. Add Vitest once, in the first build checkpoint, and justify it in `docs/overhaul/PROGRESS.md`.
- **Storage:** `docs/FOUNDATION.md` says localStorage first with IndexedDB as a fallback, at store version 10. Confirm the real behaviour. Years of journal entries may outgrow localStorage, so the storage decision is an ADR.
- **FOUNDATION conventions:** "copy markup and text exactly" and "don't change the persisted shape" no longer bind. The code conventions still do: selector patterns, no `any`, no `as` casts, `import type`. Persisted-shape changes go only through versioned, tested migrations.
- **AI sponsor:** a Vercel function behind a consent gate and a rate limit.
- **Devices:** Windows machine. Android is built and tested on the `Pixel_9_API_35` emulator and my own phone. iOS cannot be built here (see "Later: iOS").

## Decisions already made (final, do not re-ask)

1. **NA first, mental health as the second pillar.** NA is the only fellowship: keytags, "clean", NA-style step work. Mental health sits beside it: mood, anxiety, sleep, grounding, and a design that welcomes dual-diagnosis members. Remove multi-fellowship onboarding, AA chips and the GA section. AA and GA are Later.
2. **"Make it yours" is the main idea.** Each member shapes the app into their own through settings, journaling and ordinary use, never through a chatbot. After three months, two members' apps should look and behave differently.

## Goal and how we check it

The app helps members stay clean, gets them to meetings and onto the phone with other members, supports their mental health, and never shames. It does not replace meetings, a sponsor or professional help. It is not a wellness app, a habit tracker or a social network.

We check that with things I can actually see:

- **My own daily use.** I use it every day and note what annoys me.
- **A closed test with real NA members.** About 12-20 members for 14 days. This is also the Play requirement for new personal developer accounts. Check the current minimum tester count and whether it applies to my account.
- **Their feedback.** Would they keep it? Does it feel like theirs? Did anything feel wrong, shaming or broken?
- **Play Console crash and ANR rates.** Stay below Play's bad-behaviour thresholds (check the current values). With this few testers the console may show little, so ask testers about crashes directly.

There is no telemetry and there are no retention or rating targets.

## The bar

Four tests apply to every feature and screen:

- **2am test.** A member with a craving at 2am, using one hand, gets real help within two taps of opening the app, whatever they have customised.
- **Newcomer test.** Someone on day one, foggy and scared, understands the screen in 5 seconds with no jargon explained.
- **Old-timer test.** A member with 20 years finds nothing to wince at: no wrong wording, no broken tradition, no gimmick.
- **Make-it-mine test.** A member with three months of use says the app feels built for them. Closed-test feedback judges this, not data.

Three working rules:

- **Fewer features, each working well.** If something cannot be made good within its checkpoint, simplify it or move it to Release 2.
- **Speed.** No spinner for anything stored on the device. The meeting finder shows cached results first and refreshes in the background. Record cold start and bundle size in Phase 0, do not make them worse, and take cheap wins.
- **Plain reporting.** Never report "fine" as "done". Tell me when something is weak.

## Release 1 scope

Release 1 is the smallest version that is clearly the member's own and clearly useful. Most of it already exists and needs rework, not invention.

- **First run.** Under 60 seconds: name or initial, clean date (skippable, someone not clean yet is welcome), at most one question to pick a preset, the non-affiliation notice.
- **Clean time.** Counter, NA keytags in the right colours (verify the sequence against primary sources and note regional variation, no logos), milestone countdown and custom milestone wording. Resetting the date is compassionate (call sponsor, find a meeting, note to self) and never wipes history.
- **Daily check-in.** Mood, cravings, HALT, plus up to 8 member-defined fields. Types: scale, yes/no, number, short note. It takes under a minute.
- **Journal.** Member-written templates and tags, with filtering by tag.
- **Step work.** The existing feature with original NA-voice questions, after the copyright check.
- **SOS and safety plan.** The member's own coping steps, people and reasons, a breathing timer and regional crisis lines. It serves both "I want to use" and "I am not okay".
- **Phone list.** Sponsor pinned, one tap to call or text.
- **Meetings.** BMLT through the aggregator, so no member types a server URL. Cached results, "starting soon", saved meetings. Document the data source and its terms.
- **Home made of modules.** Add, remove, reorder and pin. Reordering uses move up/down buttons, which are simpler to build and work with TalkBack. Drag is optional.
- **Presets.** "Newcomer", "Steady", "Minimal" and "Mental health focus". Switching preset never loses data.
- **Feature toggles and choosable tabs.** Everything optional can be switched off. With the AI sponsor off, it leaves no trace in navigation and makes no network calls.
- **Local reminders.** The member's own schedule and text. Off by default.
- **Look.** Theme, accent colour, text size, and a haptics setting (FOUNDATION says every button click vibrates now).
- **Insights.** 3-5 rules (see below).
- **Data.** Export and import, "delete everything" and app lock (biometric or PIN).
- **Mental health in Release 1.** Mood and cravings, custom fields for sleep, anxiety or meds taken, the "Mental health focus" preset, the SOS flow, and existing grounding or breathing exercises if they are original.
- **AI sponsor.** Kept as it is. The only work is the toggle and a check against the safety rules.

For the existing screens not listed (Achievements, Analytics, Usage Insights, Worksheets, Sponsor Connection, Resources, Landing), the plan decides keep, hide or cut. Do not rework them. The default is to cut anything fake (sponsor messaging that never leaves the device must not ship looking real) and any points or rewards that fail the old-timer test.

### Release 2 (cut from Release 1, with the reason)

- **Shareable setup templates by file or QR.** Importing untrusted input needs validation, preview, undo and a security review. The preset format is designed now so this can reuse it.
- **Morning and evening routine builder.** It is a second editor to maintain. Home modules and reminders cover most of the need.
- **Thought records, "questions for my next appointment", more grounding exercises.** They need original content written with care.
- **Guided first 30 days for newcomers.** Content-heavy.
- **Recovery-actions streak, 90-in-90, urge log.** New data types. Wait for tester feedback.
- **Discreet mode and quick-hide.** Platform-specific work. App lock covers the main risk first.
- **Settings search, global search, "on this day", "keep this" lines, tag-to-tracker promotion, saved setups.** Nice to have, not what makes it theirs.
- **Contact QR swap, shareable meeting link, milestone share cards, app shortcuts, service commitments.** Useful, but not core.
- **More insight rules.** Only after members say the first few are useful.

### Later

- **End-to-end-encrypted sponsor sharing, sponsor dashboard, device sync, encrypted backup.** They need a server, cryptography and ongoing upkeep.
- **Home-screen widgets and any native code.**
- **iOS release.**
- **Voice entry, meeting companion mode, year-in-recovery recap.**
- **AA and GA content packs.**
- **Translations.** English only for now, but strings stay extractable.
- **Any analytics, even opt-in.**

## Personalisation rules

- **Good with zero setup.** Each preset's default home is designed with care. A member who never opens Settings still gets a useful app.
- **Offered in context.** Nothing is asked during onboarding beyond the preset. Offer an "Edit" affordance on the screen being changed, with the same destination as its Settings entry.
- **Always recoverable.** "Reset to default" per area, and a way back to any preset.
- **Limits.** Propose limits for modules, custom fields, label length, templates and tags in the plan. One developer has to maintain this.
- **Insights are 3-5 rules, not an engine.** Each rule is a pure, unit-tested function over the member's own local data. Choose the rules in the plan. Candidates:
  - "You tagged 'work' on 6 of your 8 hardest days."
  - "'Tired' was ticked on 7 of your 10 high-craving days."
  - "5 of your last 7 high-craving check-ins were after 9pm."
  - "On 9 of the 12 days you ticked 'went outside', your mood was 4 or above."
  - "You open Meetings most mornings. Move it up?"
- **Insight behaviour.**
  - Every insight has "Why am I seeing this?" showing the rule and the data behind it.
  - Every insight offers "not now" and "don't show again", and insights can be turned off altogether.
  - Wording reports counts only. It never scores risk, predicts relapse or labels the member.
  - Rules need a minimum sample size, appear rarely and never appear during SOS.
  - Nothing on screen moves until the member accepts.
  - Nothing depends on the AI backend, a server or a model.
  - The store already has `riskSignals`, `jitaiRules`, `detectedPatterns` and `getPersonalizedSuggestions`. The plan says what is reused and what is removed.
- **Floors.** One module with tests enforces these after every settings change, import and migration:
  - SOS and the regional crisis lines are always reachable, in every layout and tab choice.
  - Settings cannot be hidden.
  - Every member-defined thing (field, template, tag, milestone wording, reminder, layout, dismissal, usage counter) lives in the versioned schema, has a tested migration and appears in the export.
  - Deleting a definition archives it. History is destroyed only by "delete everything".

## Hard constraints (never break these)

### Traditions and trademarks

- The app is not affiliated with, endorsed by or approved by NA World Services or any fellowship. Say so in onboarding, Settings and the store listing.
- No fellowship logos or symbols anywhere, including on keytags. No fellowship name in the app name or icon. "Narcotics Anonymous" may appear as plain descriptive text.
- Respect Tradition 11 (attraction rather than promotion, and anonymity in public media) and Tradition 12 (anonymity as the spiritual foundation). No public profiles, no real names required, no faces, no feed, no follower counts.
- Anything shareable is anonymity-safe by default: first name or initial only, no fellowship name unless the member adds it, no location.

### Copyright

- Do not reproduce fellowship literature: the Basic Text, *It Works: How and Why*, *Just for Today*, the *Step Working Guides*, *Living Clean*, pamphlets or readings. Page references are fine; the text is not.
- The wording of the Steps and Traditions is copyrighted. Do not ship it unless the audit confirms the permission. Otherwise use short original summaries and link to the official text.
- All reflections, step questions, prompts and exercises are original. Link out to official free sources.
- Do not reproduce licensed mental-health instruments (for example PHQ-9 or GAD-7 wording) unless the licence is confirmed. Check the existing safety plan and worksheets.
- If anything in `public/content/` copies protected text, flag it and replace it.
- This covers what we ship. What a member types is theirs.

### Privacy and safety

- **Local-first.** Recovery and mental-health data stays on the device. The only network features are meeting search and the AI sponsor, the latter with plain-language consent.
- **No tracking.** No ads, no data sales, no third-party tracking SDKs, no analytics. Usage counters that drive insights never leave the device, appear in the export and can be cleared.
- **Future server features.** Any that touch personal content must be end-to-end encrypted. None are in Release 1.
- **Free and open.** No account, no sign-up, no paywall, no ads, ever.
- **Lock-screen discretion.** Default reminder text reveals nothing about recovery. When a member writes their own, tell them it will show on the lock screen.
- **The member owns their data.** The export is a documented, versioned, human-readable file. Export, then delete everything, then import must return an identical state, proven by a test. An update never loses data.
- **Never shame.** A relapse never wipes history, shows red or uses failure language. That includes insights and reminders.
- **AI sponsor.** It is an aid, never a sponsor.
  - It steers people toward their human sponsor and meetings.
  - It detects crisis language and shows regional crisis lines (the existing `crisis-resources` module) before anything else.
  - It refuses medical, legal and financial advice beyond pointing to professionals.
  - It is for members aged 18 or older, and it keeps the consent gate and the rate limit.
  - It never configures the app.

### Mental health

- **Non-clinical, always.** No diagnosis, no severity scores presented as clinical results. Nothing in the app, the store listing or a notification says or implies that the app diagnoses, treats or prevents any condition.
- **Point outward.** Direct members to professionals and regional crisis lines.
- **Medication and withdrawal.** The app takes no position on medication and clean time; the member sets their own date and the app never comments. Withdrawal can be medically dangerous. The app and the AI sponsor never advise on detox, tapering or medication, and point to a doctor or emergency services.

### Platform

- Keep the current stack. No native code in Release 1. Use the installed `@capacitor/*` plugins before adding one, and do not add any dependency when the platform or a few lines of code will do.
- Everything works offline except meeting search and the AI sponsor, and each of those has a clear offline state.
- Accessibility target: WCAG 2.2 AA on Release 1 screens. Font scaling to 200%, screen-reader labels on every control, 44pt touch targets, reduced-motion support, and contrast checked in light and dark for every selectable accent colour.
- New or touched UI strings go in one English strings module so that translation stays possible.

## Phases, skills and agents

Use only the skills and agents in this table, by their exact names, and load each when its phase begins. The guides under `.github/skills/` are Copilot-format files that Claude Code does not load on its own, so read them as files. If a skill, a guide or the `Pixel_9_API_35` emulator is unavailable, tell me. Do not skip the step silently.

| Phase | Skills and agents | Repo guides to read |
|---|---|---|
| 0 Plan | `scout` agent to locate code. `run` to see every screen. `researcher` agent for the competitor scan and factual checks. `mattpocock-skills:grilling` once on the plan before asking for approval. | `.github/copilot-instructions.md`, `.github/skills/recovery-privacy-safety/SKILL.md` |
| 1 Data model and design rules | `mattpocock-skills:domain-modeling`. `mattpocock-skills:codebase-design`. `impeccable` for `DESIGN.md`. `mattpocock-skills:prototype` only if the home edit pattern is still open. | `.github/skills/offline-first-mobile/SKILL.md` |
| 2 Build | `mattpocock-skills:tdd` for non-trivial logic. `react-best-practices`. `run`. `reviewer` agent on the diff. `ship-it` as the commit gate. `Plan` agent for large checkpoints only. `dataviz` when a chart or stat tile is touched. `security-review` for import, app lock and any AI backend change. | `.github/skills/react-capacitor-engineering/SKILL.md` |
| 3 Polish and accessibility | `impeccable`. `accessibility`. `unslop-text`. `verify` on the whole app. | `.github/skills/mobile-accessibility/SKILL.md` |
| 4 Android store readiness | `unslop-text` for listing copy. `researcher` agent for current Play requirements. | |

## Phase 0: the plan (no code changes)

Produce one document, `docs/overhaul/01-plan.md`, that I can read in 15 minutes. Use tables and short lines, not essays. It covers:

1. **Screens.** One row for each of the 17 pages: what it does, whether a member would use it weekly, a verdict (keep, rework, hide, cut), and whether it becomes a home module.
2. **Problems found.**
   - Copied literature or licensed instruments.
   - Steps and Traditions text.
   - Fake features.
   - Multi-fellowship remnants.
   - Shame or failure wording.
   - Gamification that fails the old-timer test.
3. **Storage and data.** Real persistence behaviour, size limits, migration coverage from version 10, and whether today's export is complete.
4. **Customisation today.** What is already configurable, and how far the store is from home modules and custom fields.
5. **Existing "smart" features.** Reuse or remove, one line each.
6. **Competitor scan.** One page at most. Cover 4 or 5 apps: for example I Am Sober, one BMLT-based NA meeting app, Daylio and Bearable. Work from current store listings and reviews, not memory. Record what users praise, what low-star reviews complain about, and 3-5 lessons for us.
7. **Scope.** Release 1, Release 2 and Later, adjusted by what the audit found, with every cut named.
8. **Customisation map.** A short table: surface, whether the member can change it, where, the default, how to reset it. State openly what is not customisable.
9. **Presets.** The contents of the four.
10. **Insights.** The 3-5 rules chosen.
11. **Reminders.** Each one's trigger, default text, and how to turn it off.
12. **Baselines.** Cold start, bundle size, the most obvious accessibility failures.
13. **Checkpoint list and estimate.** My first guess is about 17 checkpoints, one session each. Re-estimate from what you find. If Release 1 is bigger than about 15-20 checkpoints, say so and propose further cuts.

Save sourced facts (keytag sequence, BMLT terms, Play requirements, review findings) in `docs/overhaul/research.md`.

Run `mattpocock-skills:grilling` on the plan and fix what it finds. Then **stop and wait for my approval.**

## Phase 1: data model and design rules (no feature code)

**`docs/overhaul/03-personalisation.md`.** Data loss is the real risk in this project, so this document matters most. Keep it concrete:

- **Glossary.** A short section in this file: module, layout, custom field definition and entry, journal template, tag, milestone, reminder, preset, insight rule, dismissal, usage counter.
- **Schema.** The versioned shape of each, with stable IDs, definitions kept separate from entries, and archive-not-delete. Include the new schema version and the migration path from version 10.
- **Storage ADR.** In `docs/adr/`: localStorage or IndexedDB, the size budget for years of entries, and a tested migration if it changes.
- **Home modules.** A simple typed list. Each module declares its ID, title, empty state and whether it can be hidden. Adding one should not mean editing the home screen.
- **Custom fields.** Types, validation, limits, and what happens to entries when a definition is edited or archived.
- **Presets.** Plain versioned data, so Release 2 templates can reuse the format.
- **Insight rules.** Their inputs, minimum sample sizes and dismissal state.
- **Floors.** What the module checks, when it runs, and how it repairs a bad state.
- **Export.** The format and the round-trip test.

**`DESIGN.md`** (repo root, one or two pages). Tokens and rules, not a manifesto:

- Colour, type scale, spacing and radius, in light and dark.
- The accent colours, with contrast results.
- Behaviour at 200% text size and with long member-written labels.
- One edit pattern, used everywhere.
- Empty, error and offline states.
- When haptics and motion are used.
- Tone: calm, warm, dignified. Not clinical, not childish.

Apply tokens to screens as checkpoints touch them. There is no separate restyle of the whole app.

Show me a summary of the schema and wait for a short go-ahead. It is hard to undo.

## Phase 2: build Release 1 in checkpoints

One checkpoint per session. Each leaves the app shippable: unfinished work is not wired in. If a checkpoint will not fit one session, split it and record the split. Start every session by reading `docs/overhaul/PROGRESS.md`, `docs/overhaul/01-plan.md` and `docs/overhaul/03-personalisation.md` instead of re-reading the repo.

Default order (adjust in the plan):

1. **Safety net.** Vitest, a migration test from version 10, the export round-trip test.
2. **Clean-up.** Remove fake features, multi-fellowship and GA remnants, failing gamification and copied text. Fix wording.
3. **Personalisation schema.** The new store version, its migration, the floors module, and the storage change if the ADR calls for one.
4. **Feature toggles and choosable tabs.** Includes the AI sponsor fully off.
5. **Home as modules.** Preset layouts, no editing yet.
6. **Home editing.** Add, remove, reorder, pin, reset.
7. **First run and presets.**
8. **Check-in with custom fields.**
9. **Journal templates and tags.**
10. **Clean time.** Keytags, custom milestone wording, the reset flow.
11. **SOS and safety plan.** The member's own contents.
12. **Meetings.** Aggregator, cache, "starting soon".
13. **Phone list and step work tidy-up.**
14. **Local reminders.**
15. **Insights.** The 3-5 rules.
16. **Look and settings.** Theme, accent, text size, haptics, reset per area.
17. **Data.** Export and import screens, "delete everything", app lock.

A checkpoint is done when:

- `pnpm lint`, `pnpm build` and the tests pass.
- Non-trivial logic has unit tests: migrations, clean-time maths, floors, insight rules, import validation.
- You have seen it working through `run` on `Pixel_9_API_35` and taken one screenshot. Take light and dark only when the change is visual.
- The four tests pass where they apply.
- The `reviewer` agent has looked at the diff and real findings are fixed.
- `docs/overhaul/PROGRESS.md` is updated with:
  - what is done and what is next
  - open questions and the defaults you chose
  - anything not tested
  - honest answers to two questions: "Would a member use this weekly?" and "Does anything feel broken?"
- `ship-it` passes, then you commit with a clear message. `ship-it` is the single gate. Do not repeat checks it already runs.

## Phase 3: polish and accessibility (about 2-3 sessions)

- **Design.** Run `impeccable` over the Release 1 screens. List the worst problems and fix them in order. Stop when the remaining ones are minor, and list those.
- **Accessibility.** Run `accessibility` with TalkBack on the emulator and check 200% text size.
- **Fixtures.** Check every screen once in two setups, in light and dark:
  - bare: everything optional off
  - maximal: everything on, 200% text, long labels, the maximum number of custom fields
- **Wording.** Run `unslop-text` over in-app copy, then check it against the old-timer test and the no-shame rule.
- **Upgrade test.** Install the currently released build, add real-looking data, upgrade to the new build, and confirm nothing is lost.
- **Whole app.** Run `verify`, measure cold start against the baseline, and re-run the four tests. Report the result honestly.

## Phase 4: Android store readiness

You prepare the materials. I do the uploads.

- **Listing copy.** Title, short description and full description, with the non-affiliation statement, no medical or treatment claims and no fellowship name in the app name.
- **Screenshots.** Taken from the emulator, showing two different members' setups.
- **Privacy.** Update `public/privacy.html` and draft the Data Safety form answers so that both match what the app actually does.
- **Ratings and policy.** Content rating answers, 18+ for the AI sponsor, and the current Play policy for health apps. Verify these; do not rely on memory.
- **Test path.** Internal testing, then the closed test, then the production application. Give me a checklist.
- **For the testers.** A short plain invitation I can send to members personally, and five feedback questions. An in-app feedback button opens an email draft.
- **After the test.** Summarise the feedback and the crash and ANR data, and propose what to fix before production and what goes to Release 2.

## Later: iOS

iOS is not part of Release 1. When plugins change, keep the iOS project in sync, but never report anything as tested on iOS. List everything untested there in `docs/overhaul/PROGRESS.md`. A release will need:

- a Mac or a cloud CI service with macOS runners
- a paid Apple Developer account, with signing set up
- a real iPhone for testing
- a check of each Capacitor plugin on iOS (notifications, biometrics)
- TestFlight
- App Store privacy labels and review notes

## How to work

- **Commits.** Commit after each passing checkpoint. Never push, deploy to Vercel or upload to Play without asking me.
- **Questions.** Ask me only when the answer changes scope or architecture, for example a storage migration. Otherwise pick the sensible default and note it in `docs/overhaul/PROGRESS.md`.
- **Facts.** Check primary sources for the keytag sequence, feed terms, licences and store policy.

## Clarifications (these override anything above that conflicts)

- **Plan mode.** Plan mode cannot write files. While in it, present the Phase 0 plan as the plan itself. Once I approve, write it to `docs/overhaul/` before doing anything else.
- **No chatbot personalisation.** No personalisation feature calls a model or a server.
- **Privacy outranks measurement.** Success is judged by tester feedback, Play Console data and my own use. No identifiers, no install attribution, no telemetry on members' layouts.
- **Planning words.** "Release 1", "preset", "module", "floors" and "insight rule" are our terms. Choose plain member-facing wording for anything shown in the app.
- **Scope pressure.** If Release 1 grows, cut features, not tests, migrations or the hard constraints.

## Deliverables

1. **Documents.**
   - `docs/overhaul/01-plan.md`
   - `docs/overhaul/03-personalisation.md`
   - `docs/overhaul/PROGRESS.md`
   - `docs/overhaul/research.md`
   - `DESIGN.md`
   - the storage ADR under `docs/adr/`
2. **The app.** Release 1 builds and runs on Android with every checkpoint committed, and the migration, export round-trip and upgrade tests pass.
3. **Android store materials.**
   - listing copy
   - screenshots
   - the updated privacy policy
   - Data Safety and content rating answers
   - the test-path checklist
   - the tester invitation and feedback questions
4. **Summary.** One page on what changed and why, written for a member who has never seen the app.

Start with Phase 0.
