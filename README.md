# Recovery Companion

A private, offline-first companion for people in twelve-step recovery (NA first). It keeps clean time, step work, a journal, check-ins, plans for hard days, meetings and contacts on the member's own phone. Talk puts people and regional help lines within reach. It runs as a web app (PWA) and as iOS and Android apps through Capacitor.

It is not medical care, not an emergency service, and not affiliated with or endorsed by any fellowship. It does not replace meetings, a sponsor or emergency help.

## Privacy and offline design

- No accounts, ads or third-party tracking. Optional usage counts stay on the device.
- Recovery data is stored on the device in IndexedDB (Zustand store, `idb-keyval`). It is not encrypted at rest by the app. Discreet mode changes what is shown; it is not a lock.
- In production web builds, a service worker caches the app shell and step content, so it opens offline. Native builds bundle the same files.

| Games | On this device | Removed by |
| --- | --- | --- |
| Board, position and time played | Local storage, outside backups | Finishing or deleting app data |
| Optional ratings | IndexedDB, outside backups | Delete all Ride ratings or delete app data |
| Piece by piece board and gallery | Local storage, outside backups | Deleting app data |
| Ride tilt readings | In memory during play | Leaving tilt mode |

The app fetches NA's public meeting lists by itself, at most twice a day, wherever meetings are shown:

| Where the member is | List |
| --- | --- |
| Australia | NA Australia's, from `www.na.org.au` |
| Countries with a region on the BMLT aggregator | That region's file from the [daily export](https://cdn.aws.bmlt.app/aggregator/responsible-use.html) on `cdn.aws.bmlt.app` |
| Online anywhere, and countries with neither | Virtual NA's, from `bmlt.virtual-na.org` |

The requests carry nothing about the member, but like any web request they show the server the phone's internet address, and the CDN sees which region's file was asked for. Searching, Near me, the place and the day are all worked out on the phone. Do not call the aggregator's live API: its terms keep that for NA service bodies. They also ask for the source to be named and the facts left as they are. `scripts/make-places.mjs` rebuilds the index of which region covers where, for when regions join.

Only these features send member data over the network, and each one starts with the member:

| Feature | What leaves the phone |
| --- | --- |
| Android app lock (off by default) | Android verifies a strong biometric or the phone credential; the app receives a result, not a biometric or code. The native cover blocks the member view on launch and return, not public help. Not database encryption. |
| Automatic backups (off by default) | Choose one automatic destination: an Android folder, or Google Drive on a configured Android or iPhone build. Manual encrypted export stays available independently. Android Keystore holds an encryption-only key; iPhone stores a derived key and Google’s refresh token in the device-only Keychain. The app never saves the passphrase. Only a complete saved snapshot is encrypted, rotated between two files when possible, and counted as saved only once its SHA-256 matches (Google Drive reports it; otherwise the copy is read back). Drive uses `drive.file`, short-lived access tokens in memory, and a private Recovery Companion folder. Stopping backups leaves the files in place. Restore with Bring data back and the original passphrase. This is not live sync. |
| Asking whether a meeting is on | The SMS app receives the chosen number and draft only on request. Discreet drafts include no person, group or location names. Timing or online format may remain. Unsent drafts can persist. |
| Home: I’m going | Nothing. One meeting ID and start time stay on this phone, outside backups. No RSVP, reminder or attendance record. |
| Check-ins and trigger notes | Hunger, anger, loneliness and tiredness offer a next step on the phone, linking to an existing screen or local check-in. They send nothing. A saved trigger note offers a person or a meeting directly; it does not open the Writing Helper. |
| Home group and meeting corrections | A full encrypted backup keeps starred listings and their directory identities, not finder history, search location or API keys. Restoring keeps a local home group and never turns on a reminder. The correction link opens a public website without sending a report or the home group choice. |
| Writing Helper chat history | Nothing by itself. Backups you make or turn on include it; restoring brings it back and keeps what you had switched off, off. |
| Journal and midday check-in | New entries leave unchosen mood and craving ratings blank. Existing ratings are preserved. The Writing Helper can include recorded ratings only in a preview the member confirms. |
| Meeting search, with the member's own list address set in Settings | The words typed in search, or, after tapping Near me, coordinates rounded to about a kilometre and a distance, or a request for online meetings. Sent to the meeting directory (BMLT) server the member chose. Filters stay on the phone |
| Sponsor link | Only the step answers the member picks, previews and confirms, with their question ids, the wording of each question as it was answered, the round when it is a later pass, and edit and send times. Encrypted on the phone; the key stays in the link and is never sent to our server |
| Writing Helper (AI) | After consent, the text the member sends or confirms, through `/api/ai-sponsor/chat` to an AI provider |
| Plan for a hard day | Nothing. The date, plan name, person and meeting stay on the phone and are included in backups. Discreet mode hides plans. |
| Voice link, one per contact | Nothing the member wrote. The phone opens a mailbox at `/api/voice-link` with a random id and a hash of the write token. Whoever holds the link records at `/leave`; the audio, and how they chose to look if they did, are encrypted in their browser with a key that stays in the link. After collection, a later pass reads the saved note and recording back on the phone before deleting the server copy. A local recovery index protects against stale-tab overwrites |

Meeting reflections and the daily page stay on the phone. The Writing Helper and sponsor link never read them. They are included in backup files. No fellowship reading ships with the app. The daily page links to NA World Services.

Full backups keep every round of step answers, their question wording and the sponsor mark (first name and day). A single-step export contains only answers and their wording and round information. Sponsor links never include the mark. If two phones wrote different answers for the same round, the newer edit stays in place and the other text goes in a separate “Restored answers” book. First answers without stored wording keep the older restore rule where the newer edit wins.

In Settings, open **Help**, then **Something’s broken** to see the app version and general error categories from this page session. No error text, member records or links enter the report. The labels disappear on reload. Copy and Open email draft are separate, explicit choices. The recipient is blank. Nothing is sent by the app; a clipboard or mail app may retain a copy.

Calls, texts, maps, web links, backup files and the days-clean picture the member shares open other apps, which have their own policies.

Every send on a new sponsor link needs its own confirmation. There is no background upload, retry or send on reconnect. Older links, labelled in the app, still send new answers automatically until sharing is stopped. A sponsor's private note keeps its round's question wording when supplied, even if a later send omits that answer.

The full policy is in [`public/privacy.html`](public/privacy.html). Update it whenever what leaves the phone changes.

## Local development

Needs Node 24 (24.2 or newer) and pnpm 10.

```sh
pnpm install --frozen-lockfile
pnpm dev        # Vite dev server
pnpm build      # type-check, then build to dist/
pnpm preview    # serve the production build, including the service worker
```

`pnpm dev` and `pnpm preview` do not run the functions in `api/`, so sending a sponsor link or using the Writing Helper fails locally. The browser checks mock what they need.

**Networked native builds default to the deployed API** unless `VITE_API_BASE` is set at build time. Use only synthetic records. The isolated `VITE_API_BASE=https://beta.invalid` build restricts WebView connections to its own origin in both HTML entry points. That stops live meeting-list requests (which use their own addresses), Writing Helper, sponsor and voice requests. Native plugins, Google sign-in, user-chosen file providers, browsers and diallers are outside this policy. Android debug builds install separately as `app.recoverycompanion.beta`; Internet permission is app-wide, not restricted to Google Drive by Android.

**Opt-in Google Drive.** Enable the Drive API and `drive.file` consent with test accounts in one Google Cloud project. Register an Android OAuth client for each build’s package name and signing SHA-1. Play services availability alone does not prove authorization is configured. For iPhone, register an iOS OAuth client matching the actual bundle ID (`app.recoverycompanion` here), configure `GoogleOAuthClientID` in `ios/App/App/Info.plist` and verify its reversed-ID callback on the signed build. Until then the manual encrypted file is still available. Sign-in uses `ASWebAuthenticationSession` and PKCE. No client secret belongs in the app. Browsing for a restore is read-only. A missing, shared, ambiguous or different automatic backup folder requires attention rather than silent redirection. Verify on an online test device before relying on Drive; iOS still requires Xcode.

For the offline Android beta run `VITE_API_BASE=https://beta.invalid pnpm build`, `pnpm exec cap sync android`, then `./gradlew :app:testDebugUnitTest :app:assembleDebug` from `android/` (Windows: `gradlew.bat`). The debug APK is not for release. Keep Capacitor logging and WebView debugging off; plugin arguments include private data.

```sh
pnpm build
pnpm exec cap sync           # copy the build into android/ and ios/
pnpm exec cap open android   # or: ios
```

Server functions read `OPENCODE_API_KEY` and, optionally, `AI_MODELS`, `AI_DAILY_REQUEST_LIMIT`, `SPONSOR_LINK_IDS` and `VOICE_LINK_DAILY_LIMIT` (voice mailboxes opened plus messages left, shared by everyone, default 300 a day, `0` disables). Writing Helper keeps a shared daily request budget in Vercel Blob (default 500 requests, `0` disables Writing Helper) so separate serverless instances cannot each spend unbounded provider requests. Sponsor link storage uses the same Vercel Blob store. Keep secrets out of the repository.

## Checks

From the repo root, use **`pnpm check:fast`** during edits and **`pnpm check:full`** on the final tree. Both sync the frozen lockfile, check API types, lint, runner behaviour, offline upkeep fixtures, package self-checks, upgrades and encrypted restore, and build once including app types. Full also runs the entire local browser suite. A failure stops the gate. Never test an old `dist` after a failed build.

For quick feedback after a successful build, use `node scripts/run-browser.mjs` followed by suite names. Named runs are **targeted**, not full. Examples:

| Change | Suites |
| --- | --- |
| Reaching a person | `talk-load first-contact support` |
| Writing, upgrades or private reports | `drafts resilience old-records reflections` |
| Sponsor consent | `sponsor-privacy sponsor-separation sponsor-revocation` |
| Meeting lists | `meetings world finder` |
| Step rounds and sponsor sign-off | `rounds books old-records` |
| Hard days | `plans coming-back` |
| Games | `ride puzzle` |
| Keytags and sharing days clean | `share-days personal voices coming-back` |
| Colours, backgrounds and unlock moments | `colours unlocks motion` |
| Analytics, usage counts, swapping numbers, support suggestions, stopping the Writing Helper, reminders, updates | `nested` |

Keep all local `check-*.mjs` browser suites in the allowlist in `scripts/run-browser.mjs`. `node --test scripts/check-runner.test.mjs` checks coverage and failure propagation. Live headers and `pnpm check:upkeep` (manual public-resource checks) stay out of browser runs. See [the release and recovery runbook](docs/RUNBOOK.md).

Individual checks:

```sh
pnpm lint
pnpm build
pnpm exec tsc -p api/tsconfig.json --noEmit
pnpm check:sponsor                              # sponsor link format and encryption
pnpm check:voice-link                           # voice mailbox crypto, access, limits, stop and sweep
pnpm check:clean-time                           # clean date and day counting
pnpm check:ai-budget                            # shared Writing Helper daily budget and CAS retries
pnpm check:ai-context                           # Writing Helper sends the member's own days
pnpm check:palette                              # also check:scenes, check:garden, check:ride and check:puzzle
node scripts/backup-roundtrip-self-check.mjs    # backup and restore
node scripts/make-old-records.mjs               # rebuild the old releases' records from git; add a release when its saved shape changes
pnpm check:browser                              # all browser suites; build first, applies vercel.json security headers
pnpm check:live-headers                         # after deploy: read-only check that production serves those headers
```

Run chosen browser suites by name, for example `node scripts/run-browser.mjs walk personal`. The Pocket suite covers the Pocket cover, install and offline use. The avatar suite covers the avatar, its keepsakes and when they are found, the belt and friends' patches. The voices suite covers choosing a look on the link page and hearing it back.

Browser checks use installed Chrome. To use Playwright's headless build, as CI does:

```sh
pnpm exec playwright-core install chromium-headless-shell
RC_BROWSER=chromium-headless-shell pnpm check:browser
```

In PowerShell, set `$env:RC_BROWSER = 'chromium-headless-shell'` first. `RC_SCREENSHOTS` sets a parent directory **outside the checkout**, otherwise the system temporary folder is used. Each run prints its unique evidence folder. `gate.json` records the mode, revision, dirty flag, attempted stages, `notRun` and total elapsed time. `browser.json` records browser, shell fingerprint, expected and actual suites, individual exits, first result and wall time. Summed suite durations overlap; they are not CPU or elapsed time. The evidence is private and temporary.

The browser runner uses two workers on CI and smaller machines. Local machines with at least eight available logical processors and 10 GiB free memory can use three. Set `RC_WORKERS` to an integer from 1 to 4 to override. Unset `RC_WIDTH` and `RC_ONLY`: either can silently skip cases. Do not run two builds in one folder at once.

`pnpm check:upkeep` is a separate **manual network check**, not a background task. It checks dates against the Melbourne calendar (90-day review), public page headers and the official meeting feeds. It never reads member records or calls the deployed app API. Exit 0 means checks passed, 1 means a definite failure, 2 means review is needed (e.g. an HTTP 403). A reachable page is not proof a phone number still works. `node scripts/check-upkeep.mjs --self-test` exercises the checks offline.

### Safe test data

- Use invented names, dates, numbers and answers only. Never use a real member's data in checks, screenshots, logs or bug reports.
- Checks run on `127.0.0.1` in throwaway browser profiles, and block or mock outside requests. Keep it that way: no real calls, messages, uploads or location.
- Do not test against the deployed API.

## Directory map

| Path | Contents |
| --- | --- |
| `src/pages/` | One file per screen |
| `src/components/` | Components by feature; shared pieces in `ui/` |
| `src/store/` | Zustand store, slices, types and migrations |
| `src/lib/` | Time, storage, native bridges, sponsor link encryption and publishing |
| `api/` | Vercel functions: sponsor link storage, voice-link mailboxes and Writing Helper |
| `public/content/` | Step, worksheet and achievement content |
| `scripts/` | Checks, browser runner and offline worker source |
| `android/`, `ios/` | Capacitor projects |
| `docs/` | Vision, foundation and design notes |

Start with [`PRODUCT.md`](PRODUCT.md) for who this is for and its principles, and [`.github/copilot-instructions.md`](.github/copilot-instructions.md) for working agreements.
