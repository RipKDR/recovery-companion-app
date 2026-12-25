# Recovery Companion

A private, offline-first companion for people in twelve-step recovery (NA first). It keeps clean time, step work, a journal, check-ins, meetings, contacts and a safety plan on the member's own phone, and keeps a person to call one tap away. It runs as a web app (PWA) and as iOS and Android apps through Capacitor.

It is not medical care, not an emergency service, and not affiliated with or endorsed by any fellowship. It does not replace meetings, a sponsor or emergency help.

## Privacy and offline design

- No accounts, ads or third-party tracking. Optional usage counts stay on the device.
- Recovery data is stored on the device in IndexedDB (Zustand store, `idb-keyval`). It is not encrypted at rest by the app. Discreet mode changes what is shown; it is not a lock.
- In production web builds, a service worker caches the app shell and step content, so it opens offline. Native builds bundle the same files.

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
| Meeting search, with the member's own list address set in Settings | The words typed in search, or, after tapping Near me, coordinates rounded to about a kilometre and a distance, or a request for online meetings. Sent to the meeting directory (BMLT) server the member chose. Filters stay on the phone |
| Sponsor link | Only the step answers the member picks, previews and confirms, with their question ids and edit and send times. Encrypted on the phone; the key stays in the link and is never sent to our server |
| Writing Helper (AI) | After consent, the text the member sends or confirms, through `/api/ai-sponsor/chat` to an AI provider |
| Voice link, one per contact | Nothing the member wrote. The phone opens a mailbox at `/api/voice-link` with a random id and a hash of the write token. Whoever holds the link records at `/leave`; the audio is encrypted in their browser with a key that stays in the link. After collection, a later pass reads the saved note and recording back on the phone before deleting the server copy. A local recovery index protects against stale-tab overwrites |

Meeting reflections and the daily page stay on the phone. The Writing Helper and sponsor link never read them. They are included in backup files. No fellowship reading ships with the app; the daily page links to NA World Services.

Calls, texts, maps, web links and backup files the member shares open other apps, which have their own policies.

Every send on a new sponsor link needs its own confirmation: no background upload, retry or send on reconnect. Older links, labelled in the app, still send new answers automatically until sharing is stopped.

The full policy is in [`public/privacy.html`](public/privacy.html). Update it whenever what leaves the phone changes.

## Local development

Needs Node 24 and pnpm 10.

```sh
pnpm install
pnpm dev        # Vite dev server
pnpm build      # type-check, then build to dist/
pnpm preview    # serve the production build, including the service worker
```

`pnpm dev` and `pnpm preview` do not run the functions in `api/`, so sending a sponsor link or using the Writing Helper fails locally. The browser checks mock what they need.

**Native builds call the deployed API** unless `VITE_API_BASE` is set at build time. Point it at a test server before trying the sponsor link or Writing Helper on a device.

```sh
pnpm build
pnpm exec cap sync           # copy the build into android/ and ios/
pnpm exec cap open android   # or: ios
```

Server functions read `OPENCODE_API_KEY` and, optionally, `AI_MODELS`, `AI_DAILY_REQUEST_LIMIT`, `SPONSOR_LINK_IDS` and `VOICE_LINK_DAILY_LIMIT` (voice mailboxes opened plus messages left, shared by everyone, default 300 a day, `0` disables). Writing Helper keeps a shared daily request budget in Vercel Blob (default 500 requests, `0` disables Writing Helper) so separate serverless instances cannot each spend unbounded provider requests. Sponsor link storage uses the same Vercel Blob store. Keep secrets out of the repository.

## Checks

```sh
pnpm lint
pnpm build
pnpm exec tsc -p api/tsconfig.json --noEmit
pnpm check:sponsor                              # sponsor link format and encryption
pnpm check:voice-link                           # voice mailbox crypto, access, limits, stop and sweep
pnpm check:clean-time                           # clean date and day counting
pnpm check:ai-budget                            # shared Writing Helper daily budget and CAS retries
node scripts/backup-roundtrip-self-check.mjs    # backup and restore
pnpm check:browser                              # all browser suites; build first, applies vercel.json security headers
pnpm check:live-headers                         # after deploy: read-only check that production serves those headers
```

Run chosen browser suites by name, for example `node scripts/run-browser.mjs walk personal`. The Pocket suite covers the Pocket cover, install and offline use. The avatar suite covers the avatar, its keepsakes and when they are found.

Browser checks use installed Chrome. To use Playwright's headless build, as CI does:

```sh
pnpm exec playwright-core install chromium-headless-shell
RC_BROWSER=chromium-headless-shell pnpm check:browser
```

In PowerShell, set `$env:RC_BROWSER = 'chromium-headless-shell'` first. `RC_SCREENSHOTS` sets the folder for screenshots, which otherwise go to the system temp folder.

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
| `api/` | Vercel functions: sponsor link storage and Writing Helper |
| `public/content/` | Step, worksheet and achievement content |
| `scripts/` | Checks, browser runner and offline worker source |
| `android/`, `ios/` | Capacitor projects |
| `docs/` | Vision, foundation and design notes |

Start with [`PRODUCT.md`](PRODUCT.md) for who this is for and its principles, and [`.github/copilot-instructions.md`](.github/copilot-instructions.md) for working agreements.
