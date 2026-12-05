# Recovery Companion: reference spec of the live web app

Source: https://12-step-companion.vercel.app/ , captured 2026-12-04 at a 390x844 viewport in Chromium (non-touch).
Method: live walkthrough (Playwright) plus the downloaded bundle (`bundle/index.css`, prettified JS in `pretty/`) and the server source in `original-server-routes.ts`.
Screenshots: `screens/` (96 PNG files, full-page unless the name ends in `-viewport`). Static content: `content/`.

Status markers used below:
- **[live]**: seen and used in the running app.
- **[source]**: taken from the bundle only, because the live screen crashed or the state could not be reached.
- **BUG**: a defect in the live app. Record it. Do not copy it into the rebuild unless that is wanted.

---

## 1. Routes and nav structure

Router: wouter. All pages are `React.lazy` chunks behind `Suspense` (fallback: a spinner component). An `ErrorBoundary` wraps the app and shows "Something went wrong / An unexpected error occurred. Don't worry, your data is safe." with an "Error details" disclosure and the buttons **Try Again** and **Reload Page**.

Gating (in `pretty/index.js`, around line 7760):
1. While `GET /api/auth/user` (react-query, `retry:false`) is loading, every path renders **Landing**.
2. If `onboardingComplete` is false, `/`, `/onboarding` and any other path render **Onboarding**.
3. If it is true, the routes below render, plus the bottom nav. Unknown paths render "404 Page Not Found / Did you forget to add the page to the router?".

| Path | Screen | Reached from | Screenshots |
|---|---|---|---|
| `/` | Home dashboard | nav | 08, 08b, 11, 14, 17, 20 |
| `/onboarding` | Onboarding wizard | gating | 02-07 |
| `/steps` | Step Work | nav | 30-34 |
| `/journal` | Journal | nav | 40-48 |
| `/analytics` | Mood Analytics ("Insights" in the nav) | nav, More | 50-52 |
| `/emergency` | Emergency Help | nav | 60-77 |
| `/more` | More menu | nav | 80 |
| `/worksheets` | Worksheets | More | 81-85 |
| `/meetings` | Meeting Tracker / Finder | More | 90-meetings-error (crashes) |
| `/resources` | NA Resources | More | 100 |
| `/contacts` | Fellowship Contacts | More | 110-114 |
| `/achievements` | Achievements and Recovery Points | More | 120-122 |
| `/sponsor-connection` | Sponsor Connection | More | 130-132 |
| `/ai-sponsor` | AI Sponsor / "Recovery Copilot" chat | More, "Ask Copilot" | 140 (crashes) |
| `/settings` | Settings (4 tabs) | More | 150-160b |
| `/usage-insights` | Usage Insights | Settings, Analytics tab | 160, 161 |
| `/scenes` | not routed (the risk-card action "open-scene" navigates here and gets the 404) | n/a | n/a |

### Bottom nav (`Ui` in index.js, line ~3725)
- 6 items in this order: Home `/` (lucide Home), Steps `/steps`, Journal `/journal`, Insights `/analytics`, Emergency `/emergency`, More `/more`. Test ids: `nav-home`, `nav-steps`, `nav-journal`, `nav-insights`, `nav-emergency`, `nav-more`.
- Container: `<nav>` fixed at bottom-0, z-40, `px-3 pb-3`, `paddingBottom: max(0.75rem, env(safe-area-inset-bottom))`. Inner: `bg-card-gradient border border-card-border rounded-2xl shadow-lg glow-card max-w-2xl mx-auto`, row `flex justify-around gap-0.5 p-1.5`.
- Item: column flex, icon h-5 w-5 above the label, `px-2 py-2.5 rounded-xl min-h-[44px] min-w-[44px] transition-all duration-200`. Active item: `bg-primary text-primary-foreground`, icon strokeWidth 2.5 (inactive 2, `text-muted-foreground hover:text-foreground`). `aria-current="page"`.
- Tapping an item fires haptic `light` (vibrate 10 ms).
- **Touch devices** (`pointer: coarse` or touch support): the nav starts **hidden** (`translateY(calc(100% + 1rem))`, 300 ms ease-out). A pill reads "Swipe up for menu" (bouncing ChevronUp, `bg-muted/60 backdrop-blur-sm rounded-full`). A swipe that starts within 100 px of the bottom edge and travels more than 50 px up shows the nav. Swiping down hides it. Tapping a nav item hides it again. On non-touch devices the nav is always visible. The screenshots show the non-touch state.
- **BUG:** pages have no bottom padding for the nav, so the nav covers the last controls (for example the step Previous/Next buttons and the journal edit "Cancel"). At 390x844 they cannot be clicked without scrolling them clear.

### Global overlays
- Command palette (cmdk): Ctrl/Cmd+K toggles it and Esc closes it. It searches pages by label and keywords (index.js ~7540).
- "Update Available" banner when a new service worker is waiting. Update calls skipWaiting, then reloads.
- Toasts: shadcn toaster (title plus description), used after most saves.
- Achievement-unlocked modal queue (see §4).

---

## 2. Onboarding (step by step) [live]

The first screen is the wizard itself (`/`). The marketing **Landing** component ("Welcome to Your Wellness Journey", 4 feature cards, "Get Started") only shows while `/api/auth/user` is loading. Screenshot `01-landing.png` shows onboarding step 1, because the auth call resolved at once.

Layout for all steps: a centred `Card w-full max-w-md`, page `min-h-screen flex items-center justify-center p-4 bg-background`. Progress bar = `(step-1)/3*100`, label "Step N of 4".

**Step 1: Welcome** (02, 03)
- Icon in a circle (`w-16 h-16 bg-primary/10 rounded-full`, icon h-8 w-8 text-primary). Title "Recovery Companion", subtitle "Your private, offline-first companion for recovery."
- Three bullets, each with an icon: "100% Private / Your data never leaves your device"; "No sign-up / Start using immediately"; "Works offline / Access anytime, anywhere".
- Fields:
  - "What should we call you?": text, placeholder "First name or nickname", autofocus, testid `input-name`.
  - "When did you start your recovery?": a grid of 2 columns: `date` (`input-clean-date`, max = today) and `time` (`input-clean-time`, default `00:00`).
- **Continue** (`button-continue-step-1`, `w-full h-11 mt-6`) is disabled until name.trim() and date are both set. Time is optional.

**Step 2: Quick Win** (04)
- Title "Quick Win", prompt "Name one thing you're grateful for right now". Textarea placeholder "My sobriety, my family, this moment..." (`input-gratitude`, min-h 100px, resize-none). Helper: "Gratitude builds positive habits and helps you see the good in recovery".
- Buttons: **Skip** (outline) and **Continue** (`button-continue-step-2`). Both go to step 3. There is no validation.

**Step 3: Create Your Safety Plan** (05, 06)
- "Build a personalized safety plan for when things get tough. You can skip this and create it later."
- Three info rows (bordered `bg-card` cards): "People to contact / Your sponsor, recovery friends, crisis lines"; "Reasons not to use / Your own words about why you stay clean"; "Actions before using / What to do when cravings hit".
- Buttons: **Skip for Now** goes to step 4. **Create Plan** (`button-create-safety-plan`).
- **BUG:** Create Plan sets the dialog's open state, but the dialog is only rendered when the step is not 1-4, so the button does nothing (`06-onboarding-3-create-plan-noop.png`). Intended behaviour: open SafetyPlanBuilder (§4), then go to step 4 on complete or cancel.

**Step 4: You're All Set!** (07)
- Check icon, "Here's what you can do:", three rows: "Track your clean time / See your progress every day", "Journal your thoughts / Record your recovery journey", "Work the steps / Guided recovery program". Progress shows 100% with the text "Complete!".
- **Start My Recovery Journey** (`button-finish-onboarding`):
  - Saves `profile = {id:"user_<ms>", name, cleanDate:"<date>T<time>:00.000Z", timezone:<IANA from Intl>, hasPasscode:false}`.
  - If the gratitude text is not empty, saves it to today's daily card as `gratitudeItems:[text]`.
  - Sets `onboardingComplete=true` and navigates to `/`.
- Note: the clean date is stored as UTC with a `Z` suffix, not as local time.

After landing on Home, the achievement modals fire in sequence (09, 10). With a 2026-01-01 clean date that gave: Daily Practice Pioneer, Six Months Clean!, 90 Days Clean!, Two Months Clean!, One Month Clean!, One Week Clean!, One Day Clean!

---

## 3. Per-screen features

### 3.1 Home `/` [live] (08, 08b, 11-home-checkin-expanded, 14, 17, 20, 21, 158-light)
Top to bottom:
1. "Skip to main content" link (sr-only, goes to `#main-content`).
2. **Risk signal card** (JITAI). It appears when `riskSignals` holds an un-dismissed signal. Border colour by severity: 70 or more red, 40 or more orange, otherwise yellow (`border-2`, tinted bg). Title "Risk Pattern Detected", then the message (templates in `content/static-ui-content.json` under `riskSignalMessages`; seen: "I noticed you haven't journaled in 3 days."). Then "Suggested actions:" with buttons: Open Safety Plan / Find Meeting (`/meetings`) / Open Recovery Scene (`/scenes`, which is a 404) / Use Tool (`/emergency`) / Send Message. Feedback: **This helped** and **Didn't help**. X button aria "Dismiss risk signal". On the home card, "Use Tool" only records `actedUponAtISO`; it did not navigate (21).
3. Header "Welcome back", "This space keeps the next right moves visible, not overwhelming."
4. **Your Clean Time** card. Kicker "CLEAN TIME STREAK", "Continuous, from your last reset", badge "STREAK INTACT", a big number with "DAYS CLEAN", the line "Every day clean is a victory worth celebrating.", then three stats: WEEKS / MONTHS EST. / DAY STREAK. The source also has a "Next Milestone" row and a "Log Slip & Reset" entry (see the Slip drawer in §4).
5. **Step Progress**: "CURRENT STEP n/12 / Tap from nav to pick up where you stopped." and "STEPS DONE n / Marked complete with your sponsor."
6. **Today Shortcuts**, "Curated from your routine". Four link tiles: Step Work "Continue Step N" `/steps`, Journal "Capture what actually happened today" `/journal`, Emergency "Open your support plan instantly" `/emergency`, Insights "Patterns, triggers, and progress view" `/analytics`.
7. **Meetings Starting Soon** (only when favourite or logged meetings start within 60 minutes): up to 3, "Starting now", "Find more meetings →". Also "Next Meeting Reminder" and "Manage Reminders". [source]
8. **Recovery Rhythm** (collapsible, open by default, "Collapse" button). "Three quick check-ins to build your daily recovery habit":
   - **Set the Tone**: "Pick one intention for today (or create your own)". Chips Stay Clean / Stay Connected / Be Gentle with Myself / Custom (`intention-stay-clean` and so on). Custom shows "Your custom intention" ("What's your intention for today?") plus "If today gets hard, remember..." ("One thing to remember if things get difficult..."). "Add reminder" button. **Set Intention** (`complete-morning-intention`, h-12) is disabled until a chip is chosen. When done, the card collapses to a summary ("Stay Clean / Done").
   - **Pulse Check**: "How's your mood?" slider (aria "Mood slider", 1-5, labels Low / Good / Great). "Craving intensity?" slider (aria "Craving slider", 0-10, labels None / Intense). "Context (optional)" toggle chips Alone / With people / Bored / Stressed / Hungry. **Save Check-In** (`complete-midday-pulse`). Summary: "Mood: Great, Craving: None".
   - **Tiny Inventory**: "Did I stay clean today?" radio Yes / No / Close call (ids `clean-yes`, `clean-no`, `clean-close`; every change fires haptic light). "Did I stay connected?" toggles Meetings / Sponsor / Recovery Friends (`connected-meetings`, `connected-sponsor`, `connected-friends`). Two optional textareas: "Something I'm grateful for today..." and "Something I'd like to improve...". Voice button "Reflect on Today" (Web Speech API, shows "Listening..."). **Complete Inventory** is disabled until a clean answer is chosen. Summary "Stayed clean ✓".
   - When all 3 are done: "1 day of complete rhythm" footer (17).
9. **Today's Check-in** (collapsible, closed by default). "Today check-in", "0/2 done", rows "Morning intention / Choose one clear intention for today." and "Evening reflection / Scan the day without judgement." When not completed, the rows open the Quick Journal and Gratitude drawers.
10. Floating **"I'm in a scene"** button, which opens the Scenes sheet (§4).
11. Pull-to-refresh wrapper (§7).

### 3.2 Steps `/steps` [live] (30, 30b, 31, 31b, 32, 33, 34)
- **List view:** "Step Work / Work through the 12 steps at your own pace with your sponsor." A hero card "CURRENTLY WORKING ON", badge "In Progress", "Step N" plus a short title, and **Continue Working →**.
- "All Steps": 12 cards (`step-card-N`, `glow-card hover-elevate`), each with a number badge, "Step N", a "Current" badge and a short title. Current card: `border-primary/50`. Completed card: `border-[hsl(var(--status-completed))]/30`. **Locked** (greater than the current step and not completed): `opacity-60`, and tapping does nothing (34). The short titles are in the strings of `pretty/Steps-*.js` ("We admitted we were powerless", ...).
- **Detail view:** a back button (outline icon, aria "Back to step list"). Title "Step One" with the full step text. "Key Themes" chips (from `overviewLabels`). "Question n of N", "x answered • y% complete". A section kicker in caps (for example INTRODUCTION). The prompt. **Ask Copilot** (outline sm, Sparkles icon) stores `sessionStorage.copilot_initial_message = "I'm working on Step N, Question M: \"<prompt>\". Can you help me think through this?"` and navigates to `/ai-sponsor`. Textarea (`answer-qN`, placeholder "Write your answer...") autosaves while typing ("Auto-saves as you type", then "✓ Saved"). ShareBadge "Share with sponsor". **Previous** / **Next** (`button-previous` / `button-next`, disabled at the ends). On the last question: **Export Step N Answers** (`button-export`).
- If the content fetch fails: "Step content not available. Please import step questions in Settings."
- Content: `content/steps/1..12.json` (`{step,title,subtitle,overviewLabels[],questions[{id,section,prompt}]}`), 492 questions in total.

### 3.3 Journal `/journal` [live] (40-48)
- Header "Journal / Track your thoughts, moods, and recovery journey".
- Stats row (only when entries exist): Total Entries, Avg Mood (number plus emoji), This Week, Triggers.
- Search input (`input-search`, "Search entries..."). **New Entry** (`button-new-entry`). Sort select (`select-sort`): Newest / Oldest / Mood (High) / Mood (Low) (41). Tag filter chips ("Tags:"), a "Triggers Only" toggle and "Clear filters".
- Empty state: "No journal entries yet / Start documenting your recovery journey. Your thoughts and reflections are valuable." **Create your first entry**.
- **Entry card:** date ("Fri, 4 Dec 2026"), content, "Trigger: people", "Intensity: 5/10", tag chips, ShareBadge. Tapping it switches to **inline edit**: textarea ("Write your thoughts..."), "Tags (comma-separated)" input ("gratitude, reflection, ..."), **Process with Copilot**, **Save Changes**, **Cancel** (47).
- Gestures: swipe left to delete, swipe right to archive. Long-press or right-click opens a context menu with Edit / Delete in the live app; the source also has Copy, Share and Archive (48).
- New Entry dialog: see §4.

### 3.4 Insights `/analytics` [live] (50, 51, 52)
- "Mood Analytics / Track your mood patterns and journal activity over time". Tabs 7 Days / 30 Days (default) / 90 Days (`tab-7-days` and so on).
- Stat cards: Total Entries ("Last 30 days"), Average Mood ("Out of 10"), Great Days ("Mood 8-10"), Tough Days ("Mood 1-3").
- Charts (recharts): "Mood Over Time / Track your mood changes" (line, y 0-10); "Mood Distribution / How often you feel each way"; "Journal Activity / Number of entries per week" (bar).

### 3.5 Emergency `/emergency` [live] (60-77)
- "Emergency Help / You're not alone. Help is available right now."
- **Safety plan card:** with no plan, "Create Your Safety Plan / Build a personalized safety plan when you're stable. It will be ready when you need it most." and **Create Safety Plan**. After saving: "Your Safety Plan / Your personalized safety plan is ready. Open it when you need support." and **Open Safety Plan** (72).
- **Crisis Lines - Available 24/7** (AU), as `tel:` links: Lifeline 13 11 14, Alcohol & Drug Info 1800 250 015, Beyond Blue 1300 22 4636, Suicide Call Back 1300 659 467.
- **NA Australia Fellowship Support:** NA Helpline 1300 652 820 (tel), Meeting Info Line 0488 811 247 (tel), **SMS for Meetings** (`sms:0488811247`), plus the SMS tip.
- **Add Your Sponsor** card: "Quick access when you need support", **Add Sponsor Info** (`sponsor-card-add-button`), which opens the Sponsor dialog (§4). Saving sets `profile.sponsorName` and `profile.sponsorPhone`, and shows the toast "Sponsor info saved".
- **Recovery Scenes** card with the "I'm in a scene" button.
- Tool buttons. Each one toggles an **inline panel** below; they are not dialogs, and several can be open at once (66). Each use is logged in `copingToolUsage`.
  - **Find NA Meeting Near Me**: external link to na.org.au.
  - **5 Minute Timer** / "Stop Timer": a 5:00 countdown card, "Just Wait - This Will Pass".
  - **Breathing Exercise** / "Stop Breathing": box breathing with an animated number and phase (INHALE 4 / HOLD 4 / EXHALE 6).
  - **Grounding Techniques**: 3 numbered lists.
  - **Mindfulness Pack**: the audio player (Play, Mute, 0:00/11:00, chapters) and the urge-surfing guidance.
  - **Coping Strategies**: a list and a quote.
- "Remember" bullet list.
- Sticky bottom CTA **"I Need Help - Create Safety Plan"** (or open plan).
- All copy is in `content/static-ui-content.json`.

### 3.6 More `/more` [live] (80)
"More / Additional tools and resources". A list of 9 link cards (icon, title, subtitle): Worksheets, Meetings, Resources, Contacts, Sponsor Connection, AI Sponsor, Achievements, Analytics, Settings. The list is in the content JSON (`moreMenu`).

### 3.7 Worksheets `/worksheets` [live] (81-85)
- "Worksheets / Structured exercises to support your recovery". One card per template: title, description, "Saved Responses n", **Complete This Worksheet** (`button-start-<id>`).
- Templates: `content/worksheets/demo-triggers.json` ("Triggers & Cravings Tracker") and `demo-halt.json` ("HALT Check-In").
- The form dialog renders the fields by type: select (`select-<id>`), textarea (`textarea-<id>`), number. Required fields show `*` and help text. Buttons **Cancel** and **Save Response**; saving shows the toast "Response saved".
- **BUG:** "Saved Responses" stays at 0, because responses are saved with `templateId:"halt"` while the counter matches on `"demo-halt"`.

### 3.8 Meetings `/meetings` [source, live crashes] (90-meetings-error)
- **BUG:** the live page throws React error #185 (maximum update depth) and shows the error boundary every time, even on a fresh store in a clean browser context (re-tested). Rebuild from source (`pretty/Meetings-*.js`).
- Header "Meeting Tracker / Keep track of meetings you've attended", **Log Meeting**.
- Stats: Total Meetings, Last 30 Days.
- **Find Meetings** (BMLT): needs the BMLT API root to be configured in Settings. "Use Current Location" / "Enable Location" (geolocation), "Search Radius: N km" (1-100), result cards ("Starts Soon", "Online meeting available"). Errors and offline states: "Showing cached meetings", "You're offline and no cached meetings are available...", "No meetings found".
- Meeting detail actions: Online Meeting Details / "Join online meeting", Log Attendance, Add/Remove Favorite, Directions, Export Calendar (.ics), "Open in Meeting Guide" (AA only), Set Reminder.
- **Favorite Meetings**: "View all favorites (n)". "Meeting Reminders / Reminder Settings / Next Reminder".
- **Find NA Meetings Near You (SMS)**: Postcode input ("2000"), State select (NSW / VIC / QLD / TAS / ACT, plus a "Select..." placeholder), "Enter Postcode & State", which opens `sms:` with the text "<postcode> <state>". A "How it works" list of 4 bullets.
- **Meeting History**: empty state "No meetings logged yet / Log Your First Meeting".
- **Log Meeting Attendance** dialog: Meeting Name ("Monday Night Step Study"). Fellowship Type: NA - Narcotics Anonymous / AA - Alcoholics Anonymous / CA - Cocaine Anonymous / SMART Recovery / Other Fellowship. Location ("Community Center, Main St"). Date. Notes ("Speaker topic, key takeaways, etc."). Cancel / **Save Meeting**. Validation toast "Missing fields / Please fill in meeting name, location, and date".

### 3.9 Resources `/resources` [live] (100)
"NA Resources" with Quick Contact (2 tel links) and 3 link sections (Fellowship / Literature / Professional), each link a card with title, description and an external-link icon, followed by a disclaimer. All URLs are in `content/static-ui-content.json`.

### 3.10 Contacts `/contacts` [live] (110-114)
- "Fellowship Contacts / Keep track of your support network", "n contacts", **Add Contact** (`button-add-contact`).
- Empty state: "No contacts yet / Add your sponsor, fellowship friends, and support network", **Add Your First Contact**.
- Grouped list ("Emergency Contacts" first). Card: name, relationship badge, phone (`tel:` link), email (`mailto:`), notes, edit (pencil) and delete (trash) icon buttons (`button-edit-contact-<id>`, `button-delete-contact-<id>`).
- Delete confirmation (alert dialog): "Delete Contact? / This will permanently remove this contact from your list. This action cannot be undone." Cancel / Delete (114).
- Add/Edit dialog: see §4.

### 3.11 Achievements `/achievements` [live] (120-122)
- "Achievements / Track your progress and unlock achievements as you continue your recovery journey".
- "Your Progress: Achievements unlocked n / 31".
- **Recovery Points** card ("Track and redeem supportive rewards", **Export summary**): Current balance, Lifetime earned, Lifetime redeemed.
- "Redeem Support Rewards": 4 reward cards (name, category badge, description, "Cost: N pts", **Redeem**). Redeeming happens at once with no confirmation and deducts the points. The catalogue is in the content JSON.
- "Recent Point Activity / Latest awards and redemptions": rows "Points awarded / Achievement unlocked: X / timestamp / +N".
- "Reward Redemptions / Catalogued support unlocks" (empty: "No rewards redeemed yet. Redeem a support to see it logged here.").
- "Filter by Category": All Categories / 🌟 Sobriety / 📖 Step Work / 👥 Community / 💝 Self Care / 💪 Crisis (121).
- Achievement cards: emoji icon, title, rarity label (COMMON / UNCOMMON / RARE / EPIC), description, "Unlocked m/d/yyyy" or a locked state.
- Content: `content/achievements.json` (31 items; criteria types such as sobriety_days, step_completed and journal_streak; points per achievement).

### 3.12 Sponsor Connection `/sponsor-connection` [live] (130-132)
- "Sponsor Connection / Connect with your sponsor or sponsee to share recovery progress". A tab "Connection" (the source also has a "Your Connections" tab).
- Two role buttons, **I'm a Sponsor** and **I'm a Sponsee**.
- **Sponsor** path: "Share Your Code / Share this code with your sponsee so they can connect with you". A 6-digit code (for example 924664) with an "Active" badge, **Copy Code** (clipboard), **Back**, and 3 bullet notes. It creates `sponsorRelationships[...]` with `status:"pending"`.
- **Sponsee** path: "Enter Sponsor Code / Enter the 6-digit code your sponsor shared with you", a 6-digit OTP input ("0/6 digits"), **Connect** (disabled until 6 digits), **Back**.
- The source also has: Active Connections (Accept / Revoke), shared-items viewer (tabs All / Daily / Journal / Steps; "Risk Indicators: High Cravings, Low Mood"), and an "end-to-end encrypted" message thread (PBKDF2 then AES-GCM).
- **Note:** there is no network call anywhere in this chunk. Codes, relationships and messages only live in the local store, so pairing across two devices cannot work as built.

### 3.13 AI Sponsor `/ai-sponsor` [source, live crashes] (140)
- **BUG:** the live page crashes into the error boundary on load, even on a fresh store in a clean browser context (re-tested).
- Title "AI Sponsor" ("Your Personal AI Sponsor / Available 24/7 for personalized support and guidance"). Branded in the UI as "Recovery Copilot".
- Greeting message: "Hi! I'm your Recovery Copilot. I'm here to listen and support you through difficult moments. I have access to your step work, journals, recovery scenes, and daily check-ins to provide personalized guidance. How can I help you today?"
- If `sessionStorage.copilot_initial_message` is set, it is auto-sent after 1 s.
- Quick prompt example: "Can you help me with my current step? / Help with my step work / Work through the 12 steps".
- Message actions: Copy message, regenerate.
- Header actions: Generate Weekly Digest, Copilot Settings, Clear conversation (confirmation "Clear conversation? / This will delete all messages in this conversation. This action cannot be undone." with Clear).
- Footer: "For crisis, call 988 or your sponsor immediately."
- Copilot Settings switches (persisted in `aiSponsorChat.settings`): Include Step Work, Include Journal Entries, Include Recovery Scenes, Include Daily Check-ins, Auto-Generate Weekly Digest.
- Features that call the backend with `promptType`: chat (default), `digest` (Weekly Recovery Digest: "Suggestions for Next Week", Share with Sponsor / Save / Dismiss), `pattern-detection` ("Save for Step Work"), `meeting-prep` ("Get help phrasing your share for meetings", **Get Suggestions**).

### 3.14 Settings `/settings` [live] (150-160b)
Four tabs. The tab buttons are **icon-only** with no visible label (`tab-general`, `tab-notifications`, `tab-analytics`, `tab-privacy`; the source labels are General / Notifications / Analytics / Privacy).
- **General** (150):
  - Profile: Name, Clean Date ("1 Jan 2026"), **Edit Profile**. BUG: the button has no handler and does nothing.
  - Appearance:
    - Theme: an icon button (`theme-toggle`) opening a dropdown with Light / Dark / System (155). BUG: Light only removes `.dark` from `<html>` and never adds `.light`, and `:root` already holds the dark tokens, so the app stays dark (157, 158). The light palette exists in `tokens-light.css`.
    - High Contrast switch. Reduced Motion switch. Voice Recording switch ("Enable audio recording in journal (stored locally)").
- **Notifications** (151):
  - Enable Notifications switch (calls `Notification.requestPermission`). Once enabled it reveals: Morning Check-in time (08:00), Evening Reflection time (20:00), Milestone Alerts, Streak Reminders, Quiet Hours From/To (22:00 to 07:00).
  - Meeting Reminders switch (reveals Respect Quiet Hours and Default Reminder Times 15/30/60 min).
  - **Meeting Finder (BMLT)**: an instructions box, "BMLT API Root URL (required)" (`input-bmlt-api-root`, url, "https://bmlt.example.com"), "API Key (optional)" (`input-bmlt-api-key`, password), **Save BMLT Configuration**.
- **Analytics** (152, 152b): Enable Analytics switch. Once on, it reveals Collect Usage Data, Collect Performance Data, Data Retention (days, default 90), and a "Privacy Guarantee" note.
- **Privacy** (153):
  - **Export Data (JSON)**: downloads the store.
  - **Import Data**: dialog "Upload a backup file to restore your data", **Select File**, with a passphrase field if the file is encrypted. Data is merged.
  - **Create Encrypted Backup**: dialog (160b) with a warning, Passphrase and Confirm Passphrase (at least 8 characters, must match), **Create Backup**. Format: `{version:1, salt, iv, data}` in base64; PBKDF2-SHA256 with 100k iterations, AES-GCM 256.
  - Cloud Sync (Beta) switch ("feature coming soon").
  - Footer "Recovery Companion v1.0.0 / Privacy-first • Offline-capable • Open source".

### 3.15 Usage Insights `/usage-insights` [live] (160, 161)
- Disabled state: "Analytics Disabled / Enable analytics in Settings to see your usage insights." plus a privacy note.
- Enabled state: "Privacy-First Analytics" note. Stats: Total Events, Active Streaks, Sobriety Days, Journal Entries. "Activity Breakdown" (event types with counts). "30-Day Activity" bar strip of daily counts. Data Management: "Export Analytics Data / Download all tracked events as JSON", **Export**. Settings summary lines (Retention Period, Usage Data, Performance Data).

---

## 4. Dialogs and sheets

All dialogs are shadcn `Dialog`: centred, `max-w-lg`, `p-6`, `border bg-background shadow-lg`, fade plus zoom-95 plus slide-from-top-48% in and out, 200 ms. A close X sits top-right. Sheets slide from the bottom (`inset-x-0 bottom-0 border-t h-[80vh]`, 500 ms in, 300 ms out). Drawers use vaul (`Drawer.Handle`).

| Dialog / sheet | Trigger | Contents | Shot |
|---|---|---|---|
| Achievement unlocked | any unlock or milestone | Title (for example "Six Months Clean!"), message, "Keep going. One day at a time.", **Continue** (`button-continue`), Close. Queued one after another. The source also has ShareBadge and "Celebrate!" notification copy. | 09, 10 |
| Recovery Scenes sheet | "I'm in a scene" | "Recovery Scenes / Select a scene that matches your current situation". Groups "Suggested for Right Now" (by time trigger) and "All Active Scenes". Card: label, description, triggers, "n action • Used n times", **Use This Scene**. Empty: "No active scenes yet. Create your first recovery scene to get started!" **Create Scene**. | 12, 14 |
| Create Recovery Scene (6 steps) | Create Scene | Each step reads "Step n of 6: Create a situation-specific playbook for high-risk moments". (1) Scene Name* ("e.g., Home alone after 10pm"), Description ("Describe when this scene typically occurs..."), "Help me create this scene" (AI, not tested), checkbox "Active (scene will be available for use)". (2) Triggers*: **Add Trigger** opens a native `window.prompt` ("Enter a trigger (e.g., loneliness, stress, boredom):"); chips with remove buttons. (3) Early Warning Signs*: same prompt pattern ("Enter an early warning sign (e.g., tight chest, racing thoughts):"). (4) Actions* (up to 3): Type select (Call Contact / Text Contact / Use Tool / Reminder / Custom Action / Find Meeting / Open Safety Plan), Label, then Contact / Tool / Data depending on the type. (5) Message from Sober You* ("Remember: This feeling is temporary..."). (6) Time Triggers (optional): day chips Sun-Sat, Start and End time. Buttons Previous / Next / **Create Scene**; Next is disabled until the step is valid. | 13-* |
| Scene player | Use This Scene | Scene label, "Your recovery playbook for this moment", "Recognize This?" with Triggers and Early Warning Signs, "Message from Sober You", "Your Actions / Complete these actions to navigate this moment safely" (action buttons), Close. Afterwards: "How did this scene help?" Helped / Partially helpful / Didn't help, notes, **Save Feedback**. | 15 |
| Safety Plan Builder (5 steps) | Create Safety Plan | (1) People to Contact (up to 3): Name, Phone, Relationship (Sponsor / Recovery Friend / Family / Crisis Line / Other), Add Contact. (2) Reasons Not to Use (up to 3, textareas, "e.g., I want to stay clean for my family..."). (3) Actions Before Using (up to 3): "What to do" plus Type (Custom Action / Recovery Tool / Go to Meeting / Call Someone / Text Someone). (4) Message from Sober You, **at least 20 characters** with a live counter "n characters (minimum 20)". (5) Crisis Resources by region (from the timezone; the list is in the content JSON). Buttons Cancel/Back / Next / **Save Safety Plan**; toast "Safety Plan Created". Next is disabled until valid. Limit toasts read "Maximum contacts reached" and similar. | 67-71 |
| Safety Plan viewer | Open Safety Plan / risk action | Message from Sober You, Reasons Not to Use, People to Contact (Call / Text icon buttons: `tel:` and `sms:`), Actions Before Using (**Mark Complete**, then "Completed"), Crisis Resources, **Close Safety Plan**. | 73, 74 |
| Safety Plan feedback | Close Safety Plan | "Did this help? / Your feedback helps improve your safety plan for next time." Outcome select (It helped / It helped somewhat / It didn't help), Notes ("What worked? What didn't?"), Skip / **Submit**. | 75 |
| Sponsor Contact Info | Add Sponsor Info | Sponsor Name (`input-sponsor-name`), Phone Number (`input-sponsor-phone`), Cancel / Save. | 76 |
| New Journal Entry | New Entry | "New Journal Entry / Write about your day, your feelings, or anything on your mind." A toggle button "Regular Entry" / "Trigger Entry" (`button-trigger-toggle`). Entry textarea plus a **Voice** button (speech-to-text; audio recording is attached when Voice Recording is enabled). Trigger mode adds Trigger Type (People / Places / Things / Emotions / Stress / Success / Other), an "Intensity (n/10)" slider and "Coping Actions Taken". Mood slider 1-10 (default 5, emoji label "5/10 😐"). Tags: preset chips gratitude / meeting / struggle / victory / reflection / prayer plus a custom comma-separated input. Cancel / **Save Entry**. BUG: with a custom tag typed, the selected preset chip was lost (only "work" was saved). | 42-44 |
| Add / Edit Contact | Add Contact / pencil | Name* (`input-contact-name`), Relationship select (Sponsor / Sponsee / Friend (default) / Home Group / Other), Phone (tel, "+1 (555) 123-4567"), Email, Notes, "Mark as Emergency Contact" switch, Cancel / **Add Contact**. Toast "Contact added". | 111, 112 |
| Delete Contact? | trash | Alert dialog: Cancel / Delete. | 114 |
| Worksheet form | Complete This Worksheet | Fields from the template JSON, Cancel / Save Response. | 82, 83, 85 |
| Encrypted backup | Create Encrypted Backup | See §3.14. | 160b |
| Quick Journal Entry drawer [source] | Today's Check-in, morning | "How are you feeling? Take a moment to check in." Voice button, "Your thoughts" ("What's on your mind?"), mood picker Great / Good / Okay / Struggling / Difficult, Cancel / "Save ✓" (disabled until there is text). | n/a |
| Gratitude Practice drawer [source] | Today's Check-in, evening | "What are you grateful for today? List 1-3 things." Inputs with placeholders "My sobriety", "My sponsor", "Today's beautiful weather", "Add Another", "Save ✓". | n/a |
| Log a Meeting drawer [source] | Home | Meeting Name ("e.g., Morning Hope Group"), Type (AA / NA / Other 12-Step / Group Therapy / Sponsor Meeting...), Location ("e.g., Community Center, Zoom"), notes, "Save ✓". | n/a |
| Log a Slip & Reset Compassionately [source] | Clean-time card | "Capture what happened, recommit to your plan, and treat yourself with compassion." Fields: When did the slip happen?; What was happening...; What feelings...; What need were you trying to meet?; What factors played a role? (chips: Stress or overwhelm / Loneliness / Celebration / Social pressure / Difficult emotions); What support step will you take next?; Implementation intention (3 templates or your own); a self-compassion statement; Reset plan checkpoints (Check-ins / Grounding / Growth focus); a "Mark reset plan as completed" switch; **Log Slip & Reset** (disabled until valid). Resets the clean date. | n/a |
| Daily challenge complete [source] | challenge card | "Great work! / You completed today's challenge. Want to share what you did?" Optional reflection, "Consistency builds recovery...", Skip / Save & Continue. Challenges come from `content/challenges.json` (7 weekday themes, 28 challenges). The card did not render on Home during capture. | n/a |
| Command palette | Ctrl/Cmd+K | Page search. | n/a |
| Theme menu | theme-toggle | Light / Dark / System. | 155 |
| Journal context menu | long-press / right-click | Edit, Delete (the source also has Copy, Share, Archive). | 48 |

---

## 5. Data model (store schema)

- Zustand `persist`, name **`recovery-companion-storage`**, version **10** (with migrations).
- Storage adapter: **localStorage first**. IndexedDB (idb-keyval, db `keyval-store`, store `keyval`) is only a fallback when localStorage throws.
- Value: JSON `{state, version}`, about 20 KB after this walkthrough.
- Other localStorage keys: `theme` (next-themes). No `recovery_points_*` keys were present.
- sessionStorage: `copilot_initial_message` (transient).
- Id pattern: `<prefix>_<epochMs>_<rand9>`. Dates are ISO strings (`...AtISO`).

```
state: {
  version: 10,
  onboardingComplete: boolean,
  profile: { id:"user_<ms>", name, cleanDate:ISO, timezone:IANA, hasPasscode:false, sponsorName?, sponsorPhone? },
  stepAnswers: { [questionId]: { questionId:"q1", stepNumber:1, answer, updatedAtISO } },
  dailyCards: { ["YYYY-MM-DD"]: { id, date, morningCompleted, middayCompleted, eveningCompleted,
      gratitudeItems:string[], morningIntention:"stay-clean"|"stay-connected"|"be-gentle"|custom,
      middayPulseCheck:{ mood:1-5, craving:0-10, context:string[], timestampISO },
      eveningStayedClean:"yes"|"no"|"close-call",
      eveningStayedConnected:{ meetings, sponsor, recoveryFriends },
      eveningGratitude, eveningImprovement, updatedAtISO } },
  journalEntries: { [id]: { id, date:ISO, content, mood:1-10, tags:string[], isTrigger, triggerType:"people"|..., triggerIntensity, copingActions, audio?, archived?, updatedAtISO } },
  worksheetResponses: { [id]: { id, templateId:"halt"|"triggers", responses:{[fieldId]:value}, createdAtISO, updatedAtISO } },
  meetings: [ /* logged meetings: name, type, location, date, notes, isFavorite, reminderEnabled, dayOfWeek, time */ ],
  meetingCache?: { meetings:[], ... }, meetingSearchFilters: {},
  emergencyActions: [ { id:"call-sponsor", label:"Call My Sponsor", type:"call", data:"tel:+61400000000", icon:"phone" }, ...4 more ],
  fellowshipContacts: { [id]: { id, name, phone, email, relationshipType:"sponsor"|"sponsee"|"friend"|"home-group"|"other", isEmergencyContact, notes, createdAtISO, updatedAtISO } },
  favoriteQuotes: [],
  settings: { theme:"system", highContrast, reducedMotion, cloudSync, enableVoiceRecording,
      notifications:{ enabled, permission, morningCheckIn:{enabled,time:"08:00"}, eveningReflection:{enabled,time:"20:00"},
        middayPulseCheck:{enabled:false,time:"14:00"}, milestoneAlerts, streakReminders, challengeReminders,
        quietHours:{enabled,start:"22:00",end:"07:00"}, jitaiNotifications:{enabled,respectQuietHours,maxPerDay:3},
        meetingReminders:{enabled,minutesBefore:[15,30,60],respectQuietHours} },
      analytics:{ enabled, collectUsageData, collectPerformanceData, retentionDays:90 },
      bmlt?:{ apiRoot, apiKey } },
  streaks: { journaling|dailyCards|meetings|stepWork|recoveryRhythm: { type, current, longest, lastActivityDate, startDate, history:[{date,..}] } },
  celebratedMilestones: { ["sobriety-90d"|achievementId]: { id, type:"sobriety"|"achievement", milestone, celebratedAtISO } },
  unlockedAchievements: { [achievementId]: { id:"unlock_<aid>_<ms>", achievementId, unlockedAtISO } },
  completedChallenges: { [id]: {...} },
  analyticsEvents: { [id]: { id, type:"app_opened"|..., timestamp, ... } },
  recoveryPoints: { balance:{ current, lifetimeEarned, lifetimeRedeemed },
      transactions:{ [id]: { id, type:"award"|"redeem", amount, reason, source:"achievement"|..., relatedId, timestamp, metadata } },
      rewards:{ [rewardId]: { id, name, description, cost, category, available, tags[] } },
      redemptions:{ [id]: { id, rewardId, redeemedAtISO, transactionId } } },
  aiSponsorChat: { messages:{}, isTyping, settings:{ includeStepWork, includeJournals, includeScenes, includeDailyCards, autoGenerateDigest } },
  recoveryScenes: { [id]: { id, label, description, triggers[], earlyWarningSigns[], actions:[{id,type,label,data?,contactId?,toolName?}],
      messageFromSoberMe, active, timeTriggers:{ dayOfWeek:number[], timeRange:{start,end} }, usageCount, lastUsedISO, createdAtISO, updatedAtISO } },
  sceneUsages: { [id]: { id, sceneId, activatedAtISO, activationType:"manual", actionsCompleted[], outcome?, notes? } },
  safetyPlan: { id, version, active, contacts:[{id,name,phone,relationship,order}], reasonsNotToUse:string[],
      actionsBeforeUsing:[{id,label,type:"custom"|"tool"|"meeting"|"call"|"text",order}], messageFromSoberMe, crisisResources:[],
      usageCount, lastUsedISO, createdAtISO, updatedAtISO },
  safetyPlanUsages: { [id]: { id, planId, activatedAtISO, activationType, actionsCompleted[], outcome?, notes? } },
  sponsorRelationships: { [id]: { id, sponsorId, sponsorCode:"924664", role:"sponsor"|"sponsee", status:"pending"|"active"|"revoked", sponsorName, sponsorPhone, createdAtISO } },
  sharedItems: {}, sponsorMessages: {}, sponsorSummaries: {},
  riskSignals: { [id]: { id, type:"isolation"|"high-cravings"|"low-mood"|"skipped-meetings"|"trigger-scene"|"custom", severity:0-100, detectedAtISO, inputs:{days..}, suggestedActions:[...], actedUponAtISO?, dismissedAtISO? } },
  jitaiRules: {}, interventionFeedback: {},
  copingToolUsage: { [id]: { id, toolName:"timer"|"breathing"|"grounding"|"mindfulness"|"coping-strategies", usedAtISO, context:{mood,craving} } },
  copingToolEffectiveness: {}
}
```
- **BUG:** opening the safety plan viewer once wrote **50** `safetyPlanUsages` within about 30 ms (a render loop, also logged as "Failed to activate safety plan: React error #185"). `usageCount` went to 50.

---

## 6. Static content (in `content/`)

| File | What |
|---|---|
| `steps/1.json` … `steps/12.json` | Step title, subtitle, overview themes, 492 questions with section and prompt (fetched live from `/content/steps/N.json`) |
| `worksheets/demo-triggers.json`, `worksheets/demo-halt.json` | Worksheet templates (fields, types, options, help, required) |
| `achievements.json` | 31 achievements: category, rarity, emoji icon, criteria `{type,target}`, recoveryPoints |
| `challenges.json` | 7 weekday themes (name, icon, colour, description) and 28 daily challenges |
| `mindfulness.json` | Urge-surfing session: 11 min, audio URL `https://cdn.12stepcompanion.app/audio/mindfulness/urge-surfing.mp3`, 4 chapters |
| `static-ui-content.json` | Taken from the JS: AU crisis lines, NA links, timer, breathing, grounding, coping lists, mindfulness guidance, regional safety-plan resources (US/AU/UK and the region rule), Resources page links, rewards catalogue, More menu, intentions, contexts, slip factors, implementation-intention templates, risk-signal message templates |

The Steps short titles, Onboarding copy and all labels are quoted in §2-§4. To find any other string, grep the `pretty/` chunks.

---

## 7. Design tokens

- **Theme:** dark only in practice. `<html class="dark">`; `:root` holds the dark palette (`tokens-root.css`), and a `.light` palette exists (`tokens-light.css`) but is never applied. Page background `hsl(220 40% 7%)`, which computes to `rgb(11,15,25)` (#0B0F19); meta theme-color `#0A0E1B`.
- Note: the **primary is blue** `hsl(217 70% 55%)` (about #3B82DB). The manifest `theme_color #10b981` (emerald) is not used in the UI.
- Colours (HSL channels, used as `hsl(var(--x))`):

| Token | Value | Token | Value |
|---|---|---|---|
| background | 220 40% 7% | foreground | 0 0% 98% |
| card / popover | 230 30% 15% | border / card-border | 230 25% 22% |
| primary | 217 70% 55% | primary-foreground | 0 0% 100% |
| secondary / muted / accent | 230 25% 18% | muted-foreground | 0 0% 70% |
| destructive | 0 70% 55% | input | 230 25% 20% |
| ring | 217 70% 55% | status-completed | 142 71% 45% |
| status-current | 217 70% 55% | status-locked | 230 15% 50% |
| chart-1..5 | 217 65% 48% / 185 60% 45% / 155 55% 42% / 35 75% 55% / 275 60% 55% | | |

- Elevation overlays: `--elevate-1 rgba(255,255,255,.04)`, `--elevate-2 .08`, `--elevate-3 .12`. Button outline `rgba(255,255,255,.08)`. Auto borders are `--primary-border` and similar: the base colour with lightness +8.
- Shadows `--shadow-2xs`…`--shadow-2xl` are in `tokens-root.css`. `glow-card`: `box-shadow: 0 0 20px #1b1f3280, 0 0 40px #1b1f324d, 0 4px 12px #00000026`. `bg-card-gradient` (nav and cards): `background: radial-gradient(circle at top right, #272d49b3, #1b1f32); border: 1px solid hsl(230 25% 22% / .6)`; `bg-card-gradient-subtle`: `linear-gradient(135deg, #20253c, #1b1f32)` (both in `bundle/index.css`).
- **Radius** `--radius: .75rem` (12 px). Cards `rounded-xl`, nav `rounded-2xl`, nav item `rounded-xl`, buttons `rounded-md`, pills `rounded-full`.
- **Fonts:** system stack `-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`; serif Georgia; mono Menlo. No web fonts. Sizes are Tailwind defaults (h1 page titles about text-2xl or 3xl bold; card titles text-lg or xl semibold; body text-sm and text-base).
- **Touch targets:** buttons have `min-h-[44px]`; primary CTAs are `h-11` or `h-12`, `w-full`.
- **Buttons:** shadcn variants default (bg-primary plus `border-primary-border`), outline, ghost, destructive. Every button has `button-press` (`:active scale(.98)`), `hover-elevate` (`translateY(-2px)` with a cubic-bezier(.16,1,.3,1) 200 ms transition) and `transition-all duration-fast` (150 ms).
- Icons: lucide-react 0.453 (Home, BookOpen, PenLine/Notebook, BarChart/TrendingUp, ShieldAlert/Phone, MoreHorizontal, Heart, Sparkles, and so on). The names are in each chunk's `T("IconName", …)` calls.
- High Contrast and Reduced Motion are stored in settings. No `.high-contrast` CSS exists in the bundle; reduced motion relies on `@media (prefers-reduced-motion: reduce)`, which sets animation and transition durations to .01 ms.
- Full class layer: `custom-layer.css` (glow-card, card-hover, hover-elevate, toggle-elevate, active-elevate-2, transition-smooth, prose).

## 8. Animations and gestures

- Keyframes in the CSS: accordion-down/up, enter/exit (tailwindcss-animate), pulse, bounce (the "Swipe up" chevron), shimmer (skeletons), spin (loaders).
- Dialogs: fade plus zoom-95 plus slide, 200 ms. Sheets: slide-from-bottom, 500 ms in and 300 ms out. Toast: slide in.
- Bottom nav: show/hide `translateY`, 300 ms ease-out. Swipe-up rule as in §1.
- Pull-to-refresh (Home, Journal): threshold 80 px, max 120 px, framer-motion spring (stiffness 300, damping 30, mass .5), icon rotates 0-180°. Labels "Pull down to refresh" / "Refreshing content".
- Journal cards: swipe left to delete, swipe right to archive, long-press for the context menu.
- Haptics (`navigator.vibrate`): light 10, medium 20, heavy 30, success [10,50,10], warning [30,100,30,100,30], error [50,50,50]. Used on nav taps, radio changes and saves.
- Box breathing: an animated scale and number countdown per phase. Timer: a 1 s tick. The voice button pulses while listening.
- Framer-motion is also used for list and card entrance animations and the celebration modal.

## 9. PWA and offline

- Manifest (`manifest.webmanifest`): name "12-Step Recovery Companion", short_name "Recovery", `display: standalone`, start_url `/`, background `#ffffff`, theme `#10b981`, icons are one `/favicon.png` listed as both 192 and 512 (Chrome warns "Resource size is not correct").
- Index meta: `viewport-fit=cover, maximum-scale=1`, theme-color `#0A0E1B`, apple-touch-icon.
- Service worker: Workbox 7.2 via vite-plugin-pwa (`pretty/sw.js`). **BUG (live):** `/sw.js` is served as `text/html` (Vercel SPA fallback), so registration fails on every load ("unsupported MIME type"). **No offline support works in production.**
- `beforeinstallprompt` is captured for a custom install prompt. "Update Available" banner.
- All user data is local. The app works without network apart from the AI features, Meetings (BMLT) and the remote audio.

## 10. Backend / API calls observed

- `GET /api/auth/user` on every load (react-query). On Vercel every `/api/*` path returns the SPA `index.html` with status 200 `text/html`, so **no backend is deployed**. The result is ignored (`isAuthenticated` is hard-coded true).
- `POST /api/ai-sponsor/chat` (from `original-server-routes.ts`, Express):
  - Body `{message, conversationHistory, userContext, contextWindow, promptType}`.
  - `promptType` is the default chat, `digest`, `pattern-detection` or `meeting-prep`.
  - Server: Google **Gemini `gemini-1.5-flash`** using `GEMINI_API_KEY`, temperature 0.8, maxOutputTokens 2048, last 10 messages, 30 s timeout, rate limit 30/min (authenticated) and 10/min (unauthenticated), message cap 5000 characters.
  - System prompt: "recovery companion… NOT a therapist or sponsor… crisis detection… 988 / 911 / 1-800-662-4357" with a personalised context block (name, sobriety date, up to 50 triggers, 3 journals, step progress, conversation summary). The server also exposes `GET /health`.
  - Not exercised (forbidden by the brief), and the page crashes anyway.
- `GET /content/steps/{1-12}.json`, `/content/worksheets/{id}.json`, `/content/achievements.json`, `/content/challenges.json`, `/content/mindfulness.json`: static, all captured.
- BMLT meeting search `GET {apiRoot}/client_interface/json/?switcher=GetSearchResults&geo_width=<km>&geo_lat=..&geo_lng=..[&key=..]` (with `Authorization: Bearer <apiKey>` if a key is set) (user-configured server) [source].
- External: `https://cdn.12stepcompanion.app/audio/mindfulness/urge-surfing.mp3`, na.org.au and na.org links, and `tel:`, `sms:`, `mailto:` (none activated).

## 11. Open questions

1. **Meetings** and **AI Sponsor** crash live, even on a fresh store (React #185 / error boundary). Their screen layout is reconstructed from strings only. Decide the visual design for both.
2. Onboarding "Create Plan" and Settings "Edit Profile" do nothing. Decide the intended behaviour (assumed: open SafetyPlanBuilder; open a profile edit dialog for name, clean date and time).
3. Light theme is broken (it stays dark). Decide whether the rebuild ships dark-only or uses `tokens-light.css`.
4. The bottom nav is hidden by default on touch devices ("Swipe up for menu"). Decide whether to keep that or show a permanent tab bar (recommended for a native app).
5. Sponsor Connection has no transport, so pairing across devices needs a backend that does not exist.
6. Not reached live: the Daily Challenge card (challenges.json exists but no card rendered), the Quick Journal and Gratitude drawers (only open while the check-in is incomplete), Log a Meeting drawer, Slip & Reset drawer, Notifications sub-options (would need a permission grant), Import flow (file picker), journal voice recording, the edit-contact dialog, scene "Help me create this scene" (AI), and the step-complete or export states.
7. A typed custom journal tag dropped the preset tag chosen in the same entry: confirm whether presets and custom tags should merge.
8. Worksheet "Saved Responses" counter id mismatch (`halt` vs `demo-halt`).
9. The safety-plan usage render loop (50 usage records per open).
10. Region logic: the UI crisis lines on `/emergency` are hard-coded to Australia, while the safety plan picks the region from the timezone. Decide on localisation.
