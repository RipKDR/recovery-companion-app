# Recovery Companion overhaul brief (v2)

## Context

I am a member of Narcotics Anonymous and the owner of **Recovery Companion**, a free, private, offline-first mobile app for NA members that also supports their mental health. You are the lead product designer and lead engineer for its overhaul. I expect you to bring recovery-community knowledge: how meetings, sponsorship, step work, service, home groups and keytags work, how NA members actually talk, and how recovery and mental health overlap for members with a dual diagnosis.

The repo holds a working app. Before planning, read `README.md`, `docs/FOUNDATION.md`, `.github/copilot-instructions.md` and `src/`. Do not start from scratch: keep what works and rebuild what misses the bar below.

Repo facts:

- **Stack:** React 19, TypeScript, Vite, Tailwind, Radix/shadcn, Zustand with a persisted store, Capacitor for Android and iOS. The package manager is pnpm.
- **Validation:** `pnpm lint` and `pnpm build`. There is no test runner yet. Adding one (for example Vitest) is allowed and must be justified in `docs/overhaul/PROGRESS.md`.
- **Storage:** I think of the store as IndexedDB-first, but `docs/FOUNDATION.md` says localStorage first with IndexedDB as a fallback, at store version 10. Confirm the real behaviour in the audit. Years of journal entries and member-defined trackers may outgrow localStorage, so the storage decision belongs in the personalisation model as an ADR.
- **FOUNDATION conventions:** they were written for the original port. The rules "copy markup and text exactly" and "don't change the persisted shape" do not bind the overhaul. The code conventions still apply: selector patterns, no `any`, no `as` casts, `import type`. Persisted-shape changes are allowed only through versioned, tested migrations.
- **AI sponsor:** the backend is a Vercel function behind a consent gate and a rate limit.
- **Devices:** the Android emulator is `Pixel_9_API_35`. The development machine runs Windows, so iOS cannot be built here.

## What changed since the last brief

Two decisions reshape the product. Both are final; apply them without re-asking.

**1. NA first, mental health as the second pillar.** Narcotics Anonymous is the primary fellowship and the only one at Launch: keytags, NA wording such as "clean", NA-style step work. Mental health is a first-class second pillar: mood, anxiety, sleep, grounding, thought records, and a design that welcomes dual-diagnosis members. AA and GA move to Later as content packs using the existing content-pack mechanism. Remove multi-fellowship onboarding, AA chips and the whole GA section (money saved, debt tracker, gambling blocks) from Launch scope.

**2. Personalisation is the headline feature, under the working title "Make it yours".** The app is no longer one fixed experience. Each member shapes it into their own recovery app, built from the base features that already exist. They do this through settings, journaling and ordinary use, never through a chatbot or AI prompting. After three months, two members' apps should look and behave differently, and each should feel built for its owner.

## Goal

Make this the app NA members keep on their phone, recommend to their sponsees and bring up at fellowship events. It should be good enough that I can show it to other members with pride in how it respects our traditions, helps our recovery and supports our mental health, and in how it looks and feels beside the best apps in Health & Fitness. It is not a generic wellness app, a habit tracker or a social network. The target is the best recovery app that exists, by a clear margin, and still the best a year from now.

Success, in order:

1. **Retention.** Members still open it at day 30, 90 and 365. Target: D7 at least 40%, D30 at least 25%.
2. **Real-world recovery actions.** The app gets people to meetings, onto the phone with other members, into step work with a sponsor, and to professional help when they need it. It never substitutes for those. Measure actions taken outside the app, not minutes inside it.
3. **Word of mouth.** Sponsors want their sponsees on it. At least half of new installs come from one member showing another.
4. **Store quality.** A rating of 4.8 or higher and a crash-free session rate of at least 99.8%.
5. **Longevity.** It grows more valuable the longer a member uses it, and nothing looks dated in 12 months.

## The bar

These apply to every phase, feature and screen.

**Seven tests.** Nothing is done until it passes all that apply.

- **2am test.** A member with a craving at 2am, shaking and using one hand, gets real help within two taps of opening the app, whatever they have customised.
- **Newcomer test.** Someone on day one, foggy and scared, understands the screen in 5 seconds with no jargon explained.
- **Old-timer test.** A member with 20 years finds nothing to wince at: no wrong wording, no broken tradition, no gimmick.
- **Sponsor test.** A sponsor would tell a sponsee to install the app because of this feature.
- **Show-a-friend test.** A member would turn their phone to the person in the next chair to show them this.
- **Day-365 test.** It is still useful after a year, and better because of the history the member has built.
- **Make-it-mine test.** A member with three months of use says the app feels built for them, and two members' home screens look different.

**Best in class or cut.** Ship fewer features, each superb. For every Launch feature, the spec names the best existing version in any app, not only recovery apps, and states exactly how ours beats it. For personalisation, the benchmarks include the best home-screen editing, custom-tracker and template systems on mobile. If we cannot match the benchmark, simplify the feature or cut it.

**Honest self-critique.** At the end of each checkpoint, score the work from 1 to 10 on usefulness, craft, speed and trust, with reasons. Anything below 9 goes back with a list of what is missing. Never report "fine" as "done". Tell me plainly when something is weak.

**Speed is a feature.** Every tap responds within 100 ms. No spinner appears for anything stored on the device. The meeting finder shows cached results at once and refreshes in the background. Set performance budgets (cold start, bundle size, frame rate on a mid-range Android phone) and check them at every checkpoint. Check them against a heavily customised setup as well as the default.

**Signature moments.** Design at least five moments so well made that members talk about them, and list them in the spec. Candidates:

- the clean-time counter appearing on first run
- picking up a keytag at a milestone
- the SOS screen
- finding a meeting that starts in 20 minutes
- the first time a member rearranges their home screen and it becomes theirs
- a sponsor handing over a setup by QR code
- a pattern insight that lands because it is in the member's own words

## Make it yours

### Three routes to a personal app

1. **By choosing.** Settings, plus in-place editing on the screen being changed.
2. **By doing.** Journaling, check-ins and ordinary use produce on-device suggestions the member can accept or dismiss.
3. **By being handed a setup.** A sponsor or friend passes on a "recovery template".

A member who never opens Settings must still end up with a personal app through routes 2 and 3.

### Mechanisms

Treat these as the starting set. Improve them, and add what research shows is missing.

- **Home made of modules.** The member adds, removes, reorders and pins modules: clean time, next meeting, today's reflection, mood, call one person, routine, custom tracker, step in progress, "right now" (the single most useful next action for this time of day), and more. Pinned modules never move.
- **Member-defined check-in fields and trackers.** Examples: "slept 7h", "took meds", "went outside". Types include scale, yes/no, number and note. They appear in check-ins, on home and in insights.
- **Journal templates, prompts and tags** the member writes.
- **Routines.** Morning and evening routines assembled from blocks: reflection, intention, check-in, gratitude, inventory, breathing, a custom tracker set, a link to a reading the member chooses.
- **Milestones, counters and wording.**
  - Custom milestones and the words used for them.
  - Which counters show, and in which format, including hiding the clean-time counter.
  - Language register: for example NA-traditional or plain, and the member's own wording for a higher power, or none.
- **Everything optional can be switched off or hidden.** That includes the AI sponsor: when off, it leaves no trace in navigation and makes no network calls. Navigation tabs are choosable.
- **SOS plan contents.** The member's own coping steps, people and reasons.
- **Reminders.** The member's own schedule and their own text.
- **Look and feel.** Theme, accent colour, density, text size, motion, haptics. Note that `docs/FOUNDATION.md` says every button click currently vibrates.
- **Recovery templates.** A shareable, importable personal setup that a sponsor can hand to a sponsee by QR code or file, with no server.
  - A template carries structure only: layout, field definitions, journal templates, routines, reminder wording, milestone wording, and optionally a sponsor's own step-work question set.
  - It never carries entries, contacts, names, dates or locations.
  - Built-in presets use the same format, so a preset is simply a template that ships with the app.
- **Ideas to evaluate.**
  - Promote a frequently used tag into a tracker.
  - Offer "save as template" when the member keeps writing the same headings.
  - Let the member mark a line in their journal as "keep this", so it returns on the home screen and in SOS in their own words.
  - Saved setups the member can switch between, for example an ordinary week and a hard week.

### What "the app learns from your journaling" means

It means on-device, rule-based, explainable suggestions and nothing else. There is no server, no model and no profiling.

- **Patterns** come from the member's own tags, moods and check-ins, for example: "You tagged 'work' on 6 of your 8 hardest days."
- **Usage** leads to offers, for example: "You open Meetings most mornings. Move it up?"
- **Explainable.** Every suggestion has a "Why am I seeing this?" that shows the exact rule and the data behind it.
- **Dismissible.** Each one offers "not now" and "don't suggest this again". The member can turn suggestions off altogether.
- **Observational wording.** Suggestions report counts and co-occurrence. They never score risk, predict relapse or label the member.
- **Consent before change.** Nothing on screen moves until the member accepts. A layout that shifts on its own breaks muscle memory and fails the 2am test.
- **Restraint.** Rules need a minimum sample size. Suggestions are rate-limited and never appear during SOS.
- **Kept apart from the AI sponsor.** The existing store has `riskSignals`, `jitaiRules`, `detectedPatterns`, `getPersonalizedSuggestions` and coping-tool effectiveness. The audit decides what can be reworked into this engine and what must go. Nothing in the engine may depend on the AI backend.

### Resolving the tension

"Customise everything" pulls against "best in class or cut", 60-second onboarding and the newcomer test. Resolve it this way.

- **Opinionated defaults.** On day one the app is excellent with zero configuration. Most members should never need to change anything.
- **Presets as starting points.** "Newcomer", "Steady", "Minimal" and "Mental health focus". Onboarding picks one with at most a single question, or infers it. The member can switch later without losing any data.
- **Progressive disclosure.** No customisation is asked for during onboarding. It is offered in context, after first value: an "Edit" affordance on the screen being edited, and timely offers such as "Want to track something of your own here?" after a few check-ins. The retention doc defines this ladder.
- **Settings that stay findable.**
  - Search within settings.
  - "Reset to default" for each area.
  - A way to return to any preset.
  - Every in-context edit and its settings entry lead to the same place.
  - Settings and the customisation entry point cannot be hidden.
- **A customisation map in the spec.** For every member-visible surface, the map answers "can I change this?" Either yes, with where, the default and how to reset it, or no, with the reason. Show me plainly what is deliberately not customisable.
- **Test matrix.** Every module and customisable screen is checked in two fixture setups: bare (everything optional off) and maximal (everything on, 200% text size, long member-written labels, many custom fields). Both are checked in light and dark.

### Floors customisation can never remove

Enforce these as invariants in one module that runs after every settings change, template import and migration, with tests. Do not scatter them as UI checks.

- The SOS entry point and the regional crisis lines are always reachable, in every layout and navigation choice.
- No shame or failure language, including in suggestions and in anything the app generates around member-written text.
- Local-first: no customisation feature requires a server.
- Every member-defined thing (field, template, routine, milestone, reminder, layout, rule dismissal, usage counter) lives in the versioned schema, has tested migrations and appears in the export. Deleting a definition archives it; history is never destroyed without an explicit "delete everything".
- An imported template is untrusted input. It is schema-validated, size-limited, rendered as plain text, previewed before it is applied, and can be undone. It can never change the floors, switch on a server feature or grant consent on the member's behalf.

## Mental health pillar

Mental health sits beside NA recovery as an equal part of the app, for members whose recovery includes anxiety, depression, trauma or poor sleep.

- **Content.** Mood, anxiety and sleep tracking, original grounding and breathing exercises, thought records with original wording, and a place for "questions for my next appointment". The SOS flow serves both "I want to use" and "I am not okay".
- **Non-clinical, always.** No diagnosis, no treatment claims, no severity scores presented as clinical results.
- **No copied instruments.** Do not reproduce licensed questionnaires or templates (for example PHQ-9 or GAD-7 wording) unless the audit confirms the licence. Check the existing safety plan and worksheets for the same problem.
- **Point outward.** Direct members to professionals and regional crisis lines.
- **Medication.** The app takes no position on medication and clean time. The member sets their own date and the app never comments. It never advises on medication, detox or tapering.

## How it spreads (inside Tradition 11)

The app spreads by attraction: one member showing another, in person, because it helped. No growth hacks. Design for the moments when that happens: before and after a meeting, over coffee, between sponsor and sponsee.

- **Hand over a setup.** A sponsor shares their recovery template by QR code or file. Evaluate a link whose payload sits in the URL fragment, so that a static page can explain it to someone without the app and no server ever receives the content.
- **Swap numbers in 5 seconds.** One member shows a QR code and the other scans it with their phone camera to save the contact. It works when the other person does not have the app.
- **Share a meeting.** A link opens in a browser with the time, address and join link. No install is needed to read it.
- **"Where is a meeting tonight?"** The meeting finder is fast enough that members use it to answer that question for other people.
- **No barriers.** No account, no sign-up, no paywall on any core feature, no ads, ever. A newcomer handed the app is using it within 60 seconds.
- **The spreading path.** In the spec, write the exact chain of events that takes the app from one member to a whole home group, and which feature drives each link.

## Built to last

- **Value that compounds.** The member's own history and their own setup are the reasons to stay: a searchable journal and step work, "on this day", patterns over time, and a record of meetings, calls and service.
- **The member owns their data.** Export uses a documented, versioned, human-readable format that includes every member-defined field and its definition. Export, then delete everything, then import must return an identical state, proven by a test. An update never loses data.
- **Content as data.** NA wording, milestones, step questions, reflections, mental-health exercises and crisis lines live in content packs, not in code. AA, GA, a new region or a new language is a content change.
- **Ready for other languages and regions.** All strings go in translation files from day one, including the scaffolding around member-written text. Dates, times and helplines follow the member's region.
- **Swappable parts.** Each meeting data source sits behind an adapter and the AI provider sits behind one interface. The app is fully worth having with the AI turned off.
- **Timeless design.** Follow each platform's conventions (system back gestures, edge-to-edge layout, widgets, app shortcuts, share sheet, system font scaling), not this year's trends.
- **Few dependencies.** Each one is a future breakage. Justify every one.
- **Threat list.** The spec includes "What could make this app obsolete in 12 months" (NA releasing its own app, a meeting feed closing, a platform policy change for health apps, a better competitor), with our answer to each.

## Hard constraints (never break these)

### Traditions and trademarks

- The app is not affiliated with, endorsed by or approved by NA World Services or any fellowship. Say so in onboarding, Settings and the store listings.
- No fellowship logos or symbols anywhere, including on rendered keytags. No fellowship name in the app name or icon. "Narcotics Anonymous" may appear as plain descriptive text.
- Respect Traditions 11 and 12. No public profiles, no real names required, no faces, no feed, no follower counts.
- Anything shareable is anonymity-safe by default: first name or initial only, no fellowship name unless the member adds it, no location.

### Copyright

- Do not reproduce fellowship literature: the Basic Text, *It Works: How and Why*, *Just for Today*, the *Step Working Guides*, *Living Clean*, pamphlets or any copyrighted readings. The same rule applies to AA and GA literature when those packs arrive.
- All reflections, step questions, prompts and exercises are original. Link out to official free sources instead of copying.
- If anything in `public/content/` copies protected text, flag it in the audit and replace it.
- Page-number references are fine; the text is not.
- This rule covers what we ship. What a member types into their own templates is theirs.

### Privacy and safety

- **Local-first.** Recovery and mental-health data stays on the device unless the member turns on a specific feature that needs a server, with plain-language consent at that moment.
- **End-to-end encryption.** Any server feature that touches personal content (sponsor sharing, sync, backup) is end-to-end encrypted. The server can never read it.
- **No tracking.** No ads, no data sales, no third-party tracking SDKs. Any analytics is opt-in, anonymous and aggregate-only, with no content and no identifiers. Document every event.
- **Local usage counters.** The usage counts that drive suggestions never leave the device. They sit in the schema and the export, and the member can clear them.
- **Discretion.** App lock (biometric or PIN), a discreet mode (neutral icon and wording, nothing revealing on the lock screen or in notifications) and a quick-hide gesture. In discreet mode, member-written reminder text is replaced by neutral text on the lock screen.
- **AI sponsor.** It is an aid, never a sponsor.
  - It regularly steers people toward their human sponsor and meetings.
  - It detects crisis language and surfaces regional crisis lines (the existing `crisis-resources` module) before anything else.
  - It refuses medical, legal and financial advice beyond pointing to professionals.
  - Keep the consent gate and the rate limit. It is for members aged 18 or older.
  - It can be switched off and hidden entirely.
- **Never shame.** A relapse never wipes history, shows red or uses failure language.

### Platform

- Keep the current stack. Add native code only where Capacitor plugins cannot do the job (widgets, for example). Use the installed `@capacitor/*` plugins before adding new ones.
- Everything works offline except meeting search, the AI sponsor and opt-in network features.
- Accessibility: WCAG 2.2 AA, Dynamic Type and Android font scaling to 200%, screen-reader labels on every control, 44pt touch targets, reduced-motion support, and contrast checked in light and dark and against every accent colour the member can choose.
- Cold start under 2 seconds on a mid-range Android phone (it is currently about 3.2 seconds).

## Phases, skills and agents

The phases are:

- 0: audit
- 1: research and spec, then stop for my approval
- 2: design documents, then a short go-ahead from me
- 3: build in checkpoints
- 4: polish and accessibility
- 5: store assets

Use only the skills and agents named in this table, by their exact names, and load each one only when its phase begins so that context stays lean. The guides under `.github/skills/` are Copilot-format files that Claude Code does not load on its own: read the file at the phase shown.

| Phase | Skills and agents | Repo guides to read |
|---|---|---|
| 0 Audit | `scout` agent to locate code. `run` to see every screen. `impeccable` for the screen-by-screen design audit. `accessibility` for a baseline WCAG audit. `react-best-practices` for a performance baseline. | `.github/copilot-instructions.md`, `.github/skills/recovery-privacy-safety/SKILL.md` |
| 1 Research and spec | `mattpocock-skills:research` with the `researcher` agent (competitors, meeting data sources, licensing, store policy). `mattpocock-skills:domain-modeling` (GLOSSARY.md, NA and mental-health terminology). `mattpocock-skills:grilling` on the spec before asking for my approval. | |
| 2 Design documents | `mattpocock-skills:domain-modeling` and `mattpocock-skills:codebase-design` (personalisation model, ADRs, module seams). `mattpocock-skills:prototype` (home-module editing and other open interaction questions). `impeccable` (DESIGN.md, tokens). `unslop-text` (notification copy). | `.github/skills/offline-first-mobile/SKILL.md` |
| 3 Build | `Plan` agent per checkpoint. `mattpocock-skills:tdd` for non-trivial logic. `mattpocock-skills:codebase-design` for new modules. `react-best-practices`. `dataviz` for every chart, stat tile and sparkline. `run`, then `verify`. `reviewer` agent on the finished diff. `security-review` on encryption, sharing and template import. `ship-it` before each commit. | `.github/skills/react-capacitor-engineering/SKILL.md`, `.github/skills/web-e2e-testing/SKILL.md` |
| 4 Polish and accessibility | `impeccable` (polish, harden, empty states, onboarding, settings screens). `accessibility`. `react-best-practices`. `unslop-text` for in-app copy. | `.github/skills/mobile-accessibility/SKILL.md` |
| 5 Store assets | `unslop-text` (listing copy). `impeccable` (screenshots, storyboard). `mattpocock-skills:research` (current store requirements). | |

## Phase 0: audit (no code changes)

Produce `docs/overhaul/00-audit.md` covering:

1. **Every screen and feature.** There are 17 pages: Home, Steps, Journal, Meetings, AI Sponsor, Emergency/safety plan, Contacts, Sponsor Connection, Worksheets, Achievements, Analytics, Usage Insights, Resources, Settings, More, Onboarding, Landing. For each: what it does, whether a real member would use it weekly, a verdict (keep, rework, merge, cut), and whether it can become a home module or a routine block.
2. **Customisation today.** What is already configurable, what is hard-coded, and how far the current store and components are from a module registry and member-defined fields.
3. **Existing "smart" features.** Risk signals, JITAI rules, detected patterns, personalised suggestions, the coping playbook, scenes. For each: is it on-device, is it explainable, does it depend on the AI backend, and does it score or label the member?
4. **Gamification.** Points, rewards, redemptions, achievements with rarity, challenges. Judge each against the old-timer test.
5. **Wording.** Anything that is not NA-appropriate, any multi-fellowship remnants, and any shame or failure language.
6. **Copied material.** Fellowship literature in `public/content/`, and licensed mental-health instruments or templates anywhere in the app.
7. **Fake features.** Anything that is local-only but looks real, for example sponsor messaging that never leaves the device.
8. **Storage and data.** Real persistence behaviour, size limits, migration coverage from version 10, and whether today's export is complete.
9. **Baselines.** Accessibility and performance numbers.
10. **The 10 biggest problems,** ranked by how much each hurts retention.

## Phase 1: research and product spec (no code changes)

1. **Competitor teardown.** Save it in the repo as Markdown.
   - Recovery apps: I Am Sober, NA Meeting Search and other BMLT-based apps, Sober Grid, Nomo, Loosid, Reframe.
   - Meeting Guide, as the benchmark for meeting-finder quality.
   - Mood and custom-tracker apps: Daylio, Bearable, How We Feel, Finch.
   - The best home-screen and template editing on mobile.
   - Verify what each app does today; do not rely on memory.
   - For each: what users praise, what 1- and 2-star reviews complain about, and which mechanic drives retention.
   - For each idea worth borrowing, write how we do it better.
2. **Personas.** At least:
   - a newcomer in their first 30 days
   - a member with 1 to 5 years who sponsors people
   - an old-timer
   - a dual-diagnosis member who sees a therapist and takes prescribed medication
   - a member returning after a relapse
   - a member who loves to tinker
   - a member who never opens Settings
3. **Product spec** in `docs/overhaul/01-spec.md`.
   - Features grouped into Launch, v1.1 and Later.
   - For each feature: the problem it solves, the persona who needs it, the benchmark it beats and how we will know it works.
   - The customisation map.
   - The contents of the four presets.
   - The signature moments.
   - The spreading path.
   - The threat list.
   - How each success target will be measured.
4. **Stress-test, then stop.** Run `mattpocock-skills:grilling` on the spec and fix what it finds. Then stop and wait for my approval.

## Feature brief (expand, improve or cut each after the audit)

This is a starting brief, not a checklist. Push back on anything that would not earn its place, and add what research shows is missing. Every feature below is a candidate home module, routine block or optional tab, and every one except SOS can be switched off.

**1. First run and presets**
- Under 60 seconds to first value: name or initial, clean date, done.
- The clean date can be skipped. Someone who is not clean yet is still welcome.
- A preset is applied quietly. Everything else is asked later, in context.

**2. Home made of modules**
- As described under "Make it yours".
- The default layout for each preset is designed as carefully as a fixed home screen would be.

**3. Clean time that motivates without punishing**
- A counter with milestone countdowns ("12 days to 90") and NA keytags in the right colours. Verify the sequence against primary sources and note regional variation.
- Custom milestones and extra member-defined counters.
- A separate recovery-actions streak (meetings, calls, step work, inventory) that a relapse does not reset. Clean time resets; the streak, the history and total days in recovery do not.
- A compassionate reset flow: one tap to call a sponsor, the nearest meeting, a note to self.
- Anniversaries: countdown, celebration, and an optional anonymity-safe share card.

**4. Check-ins and trackers**
- A daily check-in for mood and cravings, with the HALT check (hungry, angry, lonely, tired) and the member's own fields.
- It stays under a minute however it is configured.

**5. Journal**
- Member-written templates, prompts and tags.
- Voice entry with on-device dictation.
- "On this day".
- "Keep this" lines.
- Search across journal, step work, contacts and meetings.

**6. Routines**
- Morning and evening routines built from blocks.
- Defaults: an original reflection, an intention and a link to the official daily meditation in the morning; a two-minute inventory and a gratitude line in the evening.

**7. Meetings**
- "Meetings starting soon": in-person and online NA meetings in the next 2 hours, with one tap to directions or the join link.
- Use the BMLT aggregator so no member types a server URL. Remove the manual BMLT URL step from the default path.
- Document every data source and its licence or terms.
- Home group, saved meetings, and reminders through native local notifications.
- Meeting companion mode: check-in, a topic note, and "who I talked to" saved to the phone list.
- A 90-in-90 tracker.

**8. Phone list**
- A daily "call one person" nudge that favours people not called recently. One tap to call or text, then a quick log.
- Sponsor and sponsees pinned to the top, with days since last contact.

**9. Step work**
- Original, deep question sets for all 12 steps in NA's voice.
- A sponsor's own question set can replace or extend ours through a recovery template.
- Draft and final answers per question.
- A guided 4th-step inventory as structured tables, and an 8th-step list built from it.
- A two-minute nightly 10th-step inventory.

**10. Sponsorship**
- Recovery templates give sponsors a reason to recommend the app with no server at all.
- End-to-end-encrypted sharing: the sponsee chooses exactly what to share (a step answer, an inventory, a journal entry) and the sponsor comments inline.
- A sponsor dashboard for members with several sponsees.
- Decide in the spec whether the encrypted sharing and dashboard are Launch or v1.1. Pick the simplest secure backend and justify it.
- The current local-only sponsor connection must not ship looking real.

**11. SOS and urge support**
- One-tap SOS from anywhere, containing:
  - the member's own coping steps, people and reasons
  - a 60-second breathing timer
  - "play the tape through"
  - the next meeting starting soon
  - regional crisis lines
- An urge log (trigger, intensity, what helped) that feeds the insights.
- Keep and improve the existing safety plan and scenes, where the audit supports it.

**12. Mental-health tools**
- As described under "Mental health pillar".

**13. Patterns and suggestions**
- The rule-based engine, plus a private insights screen: when urges and hard days happen, what helps, and what the member's own trackers show over time.

**14. Newcomer path**
- A guided first 30 days with one small task a day: what happens at a meeting, how to ask someone to sponsor you, getting 5 numbers.
- This is the heart of the "Newcomer" preset.

**15. Shareable moments**
- Milestone cards and a yearly recap, anonymity-safe by default.
- A personal invite QR code shown in person.
- No contact-book scraping, no auto-invites, no referral rewards.

**16. Service and commitments**
- Service positions and home-group commitments with end dates and reminders.

**17. Platform surfaces**
- Home-screen widgets (clean time, next meeting, reflection, a chosen tracker).
- App shortcuts for SOS, meetings starting soon and calling a sponsor.
- Notifications are off by default and fully member-controlled, with quiet hours.

**18. Trust and data**
- Encrypted backup to the member's own storage through the share sheet, and restore.
- Optional end-to-end-encrypted sync between the member's own devices.
- Full export.
- "Delete everything".

**Later: AA and GA content packs**
- Chips, "sober" and "gamble-free" wording, separate dates per fellowship, GA money and debt tools, gambling blocks.

## Phase 2: design documents (no feature code)

Write these in order, then show me a summary of the personalisation model and wait for a short go-ahead. It fixes the schema everything else is built on, and that is hard to undo.

**`docs/overhaul/02-retention.md`**

- The core loop for each persona: trigger, action, reward, investment. The member's own setup and history are the investment.
- What brings someone back on day 2, 7, 30 and 90, with the feature named for each.
- The customisation ladder: what is offered, when, and after which sign of value. Include what a member who ignores every offer still gets.
- Every notification, including member-written reminders: trigger, text in normal and discreet mode, how often it can fire, and how to turn it off.
- What happens after 7 days away, 30 days away, and after a relapse. Warm, never needy.
- Anti-patterns we are deliberately avoiding:
  - guilt streaks
  - infinite feeds
  - dark-pattern notifications
  - suggestions that nag
  - customisation as busywork
  - anything that keeps people in the app instead of in the rooms

**`docs/overhaul/03-personalisation.md`**

- **Domain model and glossary.** Module and layout, custom field definition and entry, journal template, prompt, tag, routine and block, milestone, counter, reminder, preset, recovery template, suggestion rule, dismissal and usage counter. Terms go in `GLOSSARY.md` and decisions in ADRs under `docs/adr/`.
- **Schema.** The versioned shape of every item above, with stable IDs, definitions kept separate from entries, and archive-not-delete semantics. Include the migration path from store version 10.
- **Storage ADR.** Where data lives (localStorage or IndexedDB), the size budget for years of entries, and the tested migration between them if it changes.
- **Module registry.** How a module declares its sizes, settings, empty state, data needs and whether it can be hidden. Adding a module must not touch the home screen code.
- **Custom-field engine.** Field types, validation, limits (count, label length), how entries survive a definition being edited or archived, and how fields reach check-ins, home, insights and export.
- **Rules engine.** A declarative rule format with its inputs, minimum sample sizes, rate limits, the "why" payload and dismissal state. Rules are pure functions over local data, shipped as data and unit-tested.
- **Presets and recovery templates.** One format with a version, a validation schema, size limits, what it may and may not contain, QR and file encoding, preview, apply, undo, and merge behaviour when applied over an existing setup.
- **Floors.** The invariant module: what it checks, when it runs and how it repairs a violating state.
- **Migration and export rules.** Every schema change ships with a tested migration, and the export round-trip test covers every member-defined type.
- **Limits and performance.** Maximum modules, fields and routine blocks, and the budgets for the maximal fixture.

**`DESIGN.md`** (repo root)

- One design system: tokens, type scale, spacing, density levels, motion and haptics. Calm, warm and dignified. Not clinical, not childish, no stock wellness look.
- Light and dark themes are both first-class. Every member-selectable accent colour is contrast-checked in both.
- Every component is specified at 200% text size, with long member-written labels, and at each density.
- Every screen and module has designed empty, loading, error and offline states.
- Edit mode is one consistent pattern across home, routines, check-ins and navigation. Use `mattpocock-skills:prototype` to settle it.
- Micro-interactions appear only where they add meaning (a milestone, a completed step, a logged call). Haptics are adjustable and reduced motion is respected.
- An app icon and splash screen with no fellowship symbols.

## Phase 3: build in checkpoints

Each checkpoint is one feature, small enough to review. Propose the order in `docs/overhaul/PROGRESS.md`. A sensible default:

1. **Foundations.** Test runner, schema versioning and migrations from version 10, the storage decision, the export round-trip test, the floors module, translation files, an NA-only content pack, and removal of fake features and multi-fellowship remnants.
2. **Design system.** Tokens and primitives.
3. **Module registry and home,** with preset layouts and no editing yet.
4. **First run and presets.**
5. **SOS,** with the member's own contents.
6. **Clean time and milestones.**
7. **Check-ins and the custom-field engine.**
8. **Home, routine and navigation editing.**
9. **Journal:** templates, tags, search.
10. **Routines.**
11. **Meetings.**
12. **Phone list.**
13. **Step work.**
14. **Mental-health tools.**
15. **Rules engine and insights.**
16. **Recovery templates:** share and import.
17. **Settings architecture:** search, reset per area, feature toggles.
18. **Platform surfaces:** widgets, shortcuts, notifications.
19. **Trust and data:** backup, restore, app lock, discreet mode.

Every checkpoint must pass all of these before it is called done:

- `pnpm lint`, `pnpm build` and the test suite, reported through `verify`.
- Tests written first for non-trivial logic: migrations, the rules engine, clean-time maths, template validation, the floors.
- The feature seen working through `run`, with screenshots on `Pixel_9_API_35` in light and dark, in both the bare and maximal fixtures.
- Performance budgets checked.
- The `reviewer` agent on the finished diff, and `security-review` where the change touches encryption, sharing, import or the AI backend.
- Self-critique scores recorded in `docs/overhaul/PROGRESS.md`.
- `ship-it`, then a commit with a clear message.

## Phase 4: polish and accessibility

- Run `impeccable` over every screen and module, covering polish, hardening, empty states, onboarding and settings.
- Run a full `accessibility` pass against WCAG 2.2 AA with TalkBack. Edit mode and reordering must work without drag gestures.
- Run `react-best-practices` against the budgets, including cold start under 2 seconds.
- Run `unslop-text` over all in-app copy, then a wording pass against the old-timer test and the no-shame rule.
- Re-run all seven tests on the whole app and report the result honestly.

## Phase 5: store and launch readiness

- **Listing copy** for both stores (title, subtitle, description, keywords), with the non-affiliation statement and no medical or treatment claims.
- **Screenshots** and a 30-second preview storyboard that show two different members' setups.
- **Privacy documents.** Update `public/privacy.html`, the Play Data Safety form and Apple's privacy labels so that all three match what the app actually does.
- **Ratings and policy.** Content rating answers, 18+ for the AI sponsor, and the current health-app policy requirements on both stores. Verify these and do not rely on memory.
- **Launch checklist.** Play internal testing, then closed testing with members for 14 days (check the current minimum tester count in Play Console), then production. TestFlight for iOS.
- **Feedback.** An in-app button that opens an email draft. No in-app chat with me.

## How to work

- **Commits.** Commit after each passing checkpoint. Never push or deploy without asking me.
- **Dependencies.** Do not add one when the platform, an installed package or a few lines of code will do.
- **Progress file.** Keep `docs/overhaul/PROGRESS.md` current: done, in progress, next, open questions, defaults chosen, scores, and anything not tested.
- **Questions.** Ask me only when the answer changes scope or architecture, for example the sponsor-sharing backend or a storage migration. Otherwise pick the sensible default and note it.
- **Research.** Check primary sources for anything factual: keytag sequence, feed terms, licences, store policy. Save the findings in the repo.

## Clarifications (these override anything above that conflicts)

- **Plan mode.** Plan mode cannot write files. While in it, present the Phase 0 audit and the Phase 1 spec as the plan itself. Once I approve, write them to `docs/overhaul/` before doing anything else.
- **Scope decisions are final.** NA is the only Launch fellowship, mental health is the second pillar, and AA and GA come later as content packs. Do not re-ask.
- **"Customise everything".** This means everything in the customisation map. The floors and the hard constraints are not customisable, and the map says so openly.
- **No chatbot personalisation.** The AI sponsor never configures the app, and no personalisation feature calls a model or a server.
- **Launch scope.** The brief is larger than one launch. Keep Launch small enough to pass every test, and tell me plainly what moved to v1.1 or Later and why. The personalisation core (modules, custom fields, presets, settings architecture) stays in Launch.
- **Measuring success.** The privacy rules outrank the targets. For each target, the spec states how it is measured using only store console data, opt-in anonymous counters and tester feedback. If a target cannot be measured that way, say so and propose a proxy. No install attribution and no identifiers. The make-it-mine test is judged by closed-test feedback, not by telemetry on members' layouts.
- **Traditions wording.** Tradition 11 covers attraction rather than promotion, and anonymity in public media. Tradition 12 covers anonymity as the spiritual foundation.
- **Planning shorthand.** "Retention", "core loop", "signature moment", "spreading path" and "headline feature" are terms for this brief only. Never show them, or anything like them, to a member.
- **Steps and Traditions text.** The wording is copyrighted by the fellowship. Do not ship it unless the audit confirms the permission that covers it. Otherwise use short original summaries and link to the official text.
- **Mental-health claims.** Nothing in the app, the store listing or a notification may say or imply that the app diagnoses, treats or prevents any condition.
- **Withdrawal and medication.** Withdrawal can be medically dangerous. The app and the AI sponsor never advise on detox, tapering or medication. They point to a doctor or emergency services.
- **Offline.** Meeting search, the AI sponsor, sponsor sharing, shared meeting links and encrypted sync need a network. Everything else works offline, including all customisation and template exchange by QR or file. Each online feature has a designed offline state.
- **Discreet mode.** iOS lets an app change its icon but not its name. The spec states what discreet mode can do on each platform, and the app promises no more than that.
- **iOS.** This machine cannot build iOS. Keep the iOS project in sync, write the native parts (widgets, shortcuts) ready to build, and list everything not tested on iOS in `docs/overhaul/PROGRESS.md`.
- **Skills and tools.** Use only the skills and agents in the phase table. If one of them, a repo guide or the `Pixel_9_API_35` emulator is unavailable, tell me. Do not skip the step silently or report it as done.

## Deliverables

1. **Documents.**
   - `docs/overhaul/00-audit.md`
   - `docs/overhaul/01-spec.md`
   - `docs/overhaul/02-retention.md`
   - `docs/overhaul/03-personalisation.md`
   - `docs/overhaul/PROGRESS.md`
   - `DESIGN.md`
   - `GLOSSARY.md`
   - ADRs under `docs/adr/`
   - research findings under `docs/overhaul/research/`
2. **The app.** The overhauled app builds and runs on Android with every checkpoint committed, the iOS project is in sync, and the migration and export round-trip tests pass.
3. **Store materials.** Listing copy, screenshots, the storyboard, the updated privacy policy, Data Safety answers, Apple privacy labels and the launch checklist.
4. **Summary.** One page on what changed and why, written for a member who has never seen the app.

Start with Phase 0.

