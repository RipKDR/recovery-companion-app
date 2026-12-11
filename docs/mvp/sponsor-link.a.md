# Sponsor link MVP: solution design (proposal A1)

Date: 2026-12-12. Status: design only, no code written.
Source proposal: `.specs/research/sponsor-link-2026-12-12.proposals.a.md`, approach A1, with details merged from B1 and C1.

Facts about the repo were read from the files. Facts about Vercel were read from the official docs on 2026-12-12 and are cited in section 3. Anything not checked is marked **verify** and listed in section 16.

---

## 1. What gets built, in one paragraph

The member's app encrypts a snapshot of his step answers with a random AES-GCM key and uploads the ciphertext through one new Vercel function into one private Vercel Blob store. He shows a QR code. It holds a web address whose fragment carries the link id and the key. The sponsor scans it with his phone camera. A web page in the same Vite build fetches the ciphertext, decrypts it in the browser, and shows progress and answers. The sponsor's notes are saved in his own browser and never sent anywhere. Only the member's app can overwrite or delete the snapshot, because only it holds the write token.

Decided by the proposal and kept:

- Whole snapshot, last write wins. One writer, no merge logic.
- Capabilities, no accounts: id to read, write token to write, key to decrypt.
- Key in the URL fragment. Browsers do not send fragments to servers.
- Sponsor page loads the question JSON itself from `/content/steps/N.json`. Only answers travel.
- Notes stay in the sponsor's browser, keyed by `questionId`, so they survive a re-pair.
- Push after save (debounced), pull on open and on focus. Not live.

## 2. Moving-parts inventory

| Kind | Item | New? |
|---|---|---|
| Service | Vercel project (already hosts `api/ai-sponsor/chat.ts` and the web build) | Existing |
| Service | One private Vercel Blob store, connected to that project | New |
| Endpoint | `GET / PUT / DELETE / OPTIONS  /api/sponsor-link?id=<id>` (one file) | New |
| Web route | `/sponsor` in the existing Vite build | New |
| Config | `vercel.json` with one rewrite | New |
| Dependency | `@vercel/blob` (version 2.3 or later, needed for private stores) | New |
| Dependency | `qrcode.react` (draws the QR as SVG) | New |
| Env var | `BLOB_STORE_ID` plus the platform OIDC token, both added by Vercel when the store is connected | New, automatic |
| Env var | `BLOB_READ_WRITE_TOKEN` | Only if OIDC does not work (see 16) |
| Env var | `SPONSOR_LINK_IDS` (optional allow-list of link ids) | New, optional |
| Client build var | none new. `VITE_API_BASE` already exists | Existing |

Nothing else. No database, no auth library, no realtime service, no cron, no service worker work.

## 3. Store decision: Vercel Blob, private store

Picked: **Vercel Blob with a private store**. Not a Marketplace Redis.

Why:

- Same vendor, same dashboard, same project. No second account.
- A private store cannot be read by URL. Every read goes through our function.
- On Vercel the SDK signs in with a short-lived OIDC token. There is no long-lived secret to manage.
- The data is one opaque binary object. That is what a blob store is for.
- The docs describe no pausing or archiving of idle stores. Redis on a free plan from a second vendor would need its idle policy checked and adds a vendor.

Checked against current docs:

| Question | Finding | Source |
|---|---|---|
| Free allowance (Hobby) | 1 GB storage, 10,000 simple operations, 2,000 advanced operations, 10 GB data transfer per month | vercel.com/docs/vercel-blob/usage-and-pricing |
| What is an advanced operation | Each upload, copy or list. Dashboard browsing of the store also counts. Deletes are free | same |
| What is a simple operation | A read that misses the cache, or a metadata read | same |
| What happens over the limit | No charge on Hobby. Blob access stops, and you wait 30 days | same |
| Can objects be private | Yes. A private store needs authentication for every read and write. Needs `@vercel/blob` 2.3 or later | vercel.com/docs/vercel-blob/private-storage |
| Read after overwrite | Reads go through a CDN cache. An overwrite can take up to 60 seconds to show. `get(path, { access: 'private', useCache: false })` reads from origin and is guaranteed current | same, "Consistent reads" |
| Delete | Never throws if the object is missing. The CDN copy can live up to one minute | vercel.com/docs/vercel-blob/using-blob-sdk |
| Overwrite | `put` refuses to overwrite unless `allowOverwrite: true` | same |
| Automatic expiry | `ttlDays` exists but costs one extra advanced operation per started 60 days, per upload | usage-and-pricing |
| Function request body limit | 4.5 MB. Over that the platform returns 413 | vercel.com/docs/functions/limitations |
| Function response body limit | 4.5 MB unless streamed | same |
| Inactivity behaviour | Nothing in the Blob docs says idle stores are paused, archived or deleted. Not stated either way: **verify** | usage-and-pricing, private-storage |
| Redis alternative (Upstash free) | 250 MB, 500K commands a month, 10 MB request. Idle policy not on the pricing page: **verify** only if this decision is ever reversed | upstash.com/pricing/redis |

Consequences taken into the design:

1. **The tight limit is 2,000 uploads a month, and the penalty is a 30-day outage.** So the publisher is throttled hard: at most one automatic upload per 5 minutes and at most 40 automatic uploads per day (about 1,240 a month). See 8.3.
2. **Reads use `useCache: false`** and the function answers with `Cache-Control: no-store`. The sponsor never sees a stale copy after an overwrite or a delete. Each read is one simple operation. The sponsor page fetches at most once a minute. The 10,000 a month allowance is far out of reach.
3. **No `ttlDays`.** It would double the upload cost. Orphaned blobs are removed by hand in the dashboard. With one member that is at most a few objects.
4. **Payload cap is 1 MB**, well under 4.5 MB. Expected size is 50 to 200 KB.
5. **Do not browse the store in the dashboard for fun.** It spends the same allowance.

## 4. Crypto decision: replace the helper, do not reuse it

`src/components/sponsor-connection/message-crypto.ts` is deleted. A new small module uses a random AES-GCM key directly.

Why not reuse:

- PBKDF2 exists to stretch a weak password. Here the key is 32 random bytes. Stretching adds nothing and costs 100,000 hash rounds on every open.
- The helper looks its secret and salt up in `localStorage` under a relationship id. The sponsor's browser has neither. The QR would need to carry secret and salt, and the page would need to rebuild the same lookup. That is more code than importing a raw key.
- Its `toBase64` spreads every byte as a function argument (`String.fromCharCode(...bytes)`). On a 100 KB payload that can throw `RangeError`.
- It belongs to the fake feature that is being removed. Nothing else imports it.

What replaces it:

- Key: `crypto.getRandomValues(new Uint8Array(32))`, imported with `crypto.subtle.importKey('raw', bytes, 'AES-GCM', false, ['encrypt', 'decrypt'])`.
- **Fresh IV per upload**: 12 random bytes generated inside the `seal` function on every call. The IV is never stored or reused. It travels in the blob.
- Additional authenticated data: the UTF-8 bytes of `rc-sponsor-link/1/<id>`. A blob moved to another id fails to decrypt.
- No compression. The proposal used `CompressionStream`. The payload is far below the limit, so compression is one more thing that can fail for no gain.
- The payload travels as raw bytes (`application/octet-stream`). Base64 is only used for the three short secrets, with a loop-based encoder.

## 5. Formats

### 5.1 Secrets

| Name | Bytes | Text form | Who holds it |
|---|---|---|---|
| Write token | 32 random | base64url, 43 chars | Member's app only. Sent as a header on PUT and DELETE |
| Link id | first 16 bytes of SHA-256(write token) | base64url, 22 chars | Member, sponsor, server |
| Key | 32 random | base64url, 43 chars | Member, sponsor. Never sent to any server |

The id is derived from the write token. The server stores nothing about tokens. To check a write it hashes the presented token and compares with the id in the request. There is no "first write registers the token" step and no race. Knowing the id does not reveal the token.

### 5.2 QR and URL

```
https://recovery-companion-app-omega.vercel.app/sponsor#1.<id>.<key>
```

- `1` is the link format version.
- About 125 characters. QR error correction level M. Easy to scan from a phone screen.
- Parsing rule: take `location.hash` without `#`, split on `.`, require exactly 3 parts, part 0 equal to `1`, part 1 matching `^[A-Za-z0-9_-]{22}$`, part 2 matching `^[A-Za-z0-9_-]{43}$`. Anything else is a bad link.
- The origin is a build constant. The Android app's own origin is `https://localhost`, so it cannot use `window.location.origin`.

### 5.3 Blob (what the server stores)

```
byte 0        format version, value 1
bytes 1..12   IV (12 bytes, new for every upload)
bytes 13..    AES-256-GCM ciphertext with the 16-byte tag
```

Blob pathname: `sponsor-link/<id>.bin`.

### 5.4 Plaintext payload (inside the ciphertext)

UTF-8 JSON.

```ts
import type { StepAnswer } from '@/store/types'

export interface SnapshotV1 {
  /** Payload version. The sponsor page refuses versions it does not know. */
  v: 1
  /** When this snapshot was built and encrypted on the member's phone. */
  publishedAtISO: string
  /** Newest `updatedAtISO` over all step answers, or null if he has written nothing. */
  lastActivityISO: string | null
  /** `profile.name`, shown as the page heading. */
  memberName: string | null
  /** Every answer whose trimmed text is not empty. Same shape the store already uses. */
  answers: StepAnswer[]
}
```

- **Last activity** and **published at** are separate fields. Last activity is when he last wrote. Published at is when his phone last sent. The sponsor page shows both (9.3).
- Both are inside the ciphertext, so the server cannot change them without breaking decryption.
- Current step and answered-out-of-total are computed on the sponsor page from `answers` and the question JSON, with the same rule `Steps.tsx` uses: the current step is the first step that is not fully answered.

### 5.5 TypeScript types

```ts
// src/lib/sponsor-link/format.ts (shared by the app and the function)
export const LINK_VERSION = '1'
export const BLOB_FORMAT_VERSION = 1
export const MAX_BLOB_BYTES = 1_048_576
export const MIN_BLOB_BYTES = 29 // 1 + 12 + 16
export const ID_PATTERN = /^[A-Za-z0-9_-]{22}$/
export const KEY_PATTERN = /^[A-Za-z0-9_-]{43}$/

export interface ParsedLink {
  id: string
  key: string
}

// src/store/types.ts (member side, persisted)
export type SponsorLinkError = 'offline' | 'server' | 'rejected' | 'too-large'

export interface SponsorLink {
  id: string
  key: string
  writeToken: string
  createdAtISO: string
  /** Last successful upload. */
  publishedAtISO?: string
  /** Fingerprint of the answers in the last successful upload. See 8.2. */
  publishedFingerprint?: string
  lastError?: SponsorLinkError
  /** Local date `YYYY-MM-DD` and count, for the daily cap. */
  publishDay?: string
  publishCount?: number
}

// src/lib/sponsor-link/sponsor-storage.ts (sponsor side, IndexedDB)
export interface StoredLink {
  id: string
  key: string
  addedAtISO: string
}

export interface SponsorNote {
  text: string
  updatedAtISO: string
}

/** Keys are `q:<questionId>` for a question note and `s:<stepNumber>` for a step note. */
export type SponsorNotes = Record<string, SponsorNote>

export interface NotesBackupV1 {
  v: 1
  exportedAtISO: string
  notes: SponsorNotes
}

export type OpenResult =
  | { ok: true; snapshot: SnapshotV1 }
  | { ok: false; reason: 'format' | 'auth' | 'version' }
```

Every value read from the network, from IndexedDB, from a file or from `JSON.parse` is typed `unknown` and narrowed with a guard function (`isSnapshotV1`, `isStoredLink`, `isSponsorNotes`, `isNotesBackupV1`). No casts.

## 6. Endpoint contract

One file: `api/sponsor-link.ts`. Same style as `api/ai-sponsor/chat.ts`: named exports taking a web `Request` and returning a `Response`, `isObj`-style guards, no casts. A query parameter is used, not a dynamic path segment, so the file needs no routing features.

| Method | Request | Success | Errors |
|---|---|---|---|
| `OPTIONS` | any | 204 with CORS headers | none |
| `GET ?id=` | no auth | 200, body is the blob bytes, `Content-Type: application/octet-stream`, `Cache-Control: no-store`, `X-Content-Type-Options: nosniff` | 400 `bad_id`, 404 `not_found`, 429 `rate_limited`, 503 `store_unavailable` |
| `PUT ?id=` | `Authorization: Bearer <write token>`, `Content-Type: application/octet-stream`, body is the blob bytes | 204 | 400 `bad_id` or `bad_body`, 401 `unauthorized`, 403 `not_allowed`, 413 `too_large`, 429, 503 |
| `DELETE ?id=` | `Authorization: Bearer <write token>` | 204, also when nothing was there | 400 `bad_id`, 401, 429, 503 |

Error bodies are JSON: `{ "error": "<code>" }`.

Rules, in the order the function applies them:

1. Per-IP rate limit, same in-memory pattern as the chat function: 30 requests a minute.
2. `id` must match `ID_PATTERN`. Otherwise 400. This also makes the pathname safe.
3. If `SPONSOR_LINK_IDS` is set and does not contain the id: GET returns 404, PUT returns 403, DELETE returns 401. The store is not touched.
4. PUT and DELETE: read the bearer token, base64url-decode it, require 32 bytes, compute `base64url(SHA-256(token)[0..16])`, require equality with `id`. Otherwise 401.
5. PUT: reject by `Content-Length` over `MAX_BLOB_BYTES` before reading. Read the body. Require `MIN_BLOB_BYTES <= length <= MAX_BLOB_BYTES` and first byte equal to `BLOB_FORMAT_VERSION`. Then:
   `put(path, body, { access: 'private', allowOverwrite: true, addRandomSuffix: false, contentType: 'application/octet-stream', cacheControlMaxAge: 60 })`.
6. GET: `get(path, { access: 'private', useCache: false })`. `null` means 404. Otherwise return `result.stream`.
7. DELETE: `del(path)`.
8. Any SDK exception: log the error name only, return 503.

The function never logs the request URL, the id, or headers.

CORS:

- Allowed origins: `capacitor://localhost`, `https://localhost`, `http://localhost`, `http://localhost:5173`. These are the same four the chat function allows. The sponsor page is same-origin and needs no CORS.
- `Access-Control-Allow-Methods: GET, PUT, DELETE, OPTIONS`.
- `Access-Control-Allow-Headers: Authorization, Content-Type`.
- `Vary: Origin`.
- A PUT with an `Authorization` header is always preflighted. The `OPTIONS` export must exist or the Android app cannot upload.
- CORS is not the protection. The write token is. The allow-list of origins is copied into the new file (about ten lines). Sharing it would mean editing the chat function for no gain.

## 7. Prerequisites

### 7.1 `vercel.json` (new, repo root)

```json
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "rewrites": [{ "source": "/((?!api/).*)", "destination": "/index.html" }]
}
```

The Vercel docs for Vite say deep links do not work in a single-page app without this rewrite. The QR opens `/sponsor` cold, so it is required. The pattern leaves `/api/` alone. Static files still win over the rewrite.

Fragment-only routing (`/#/s/...`) was considered and rejected. The page strips the fragment after first load, and the sponsor comes back through a bookmark. The bookmark then has to say "sponsor page" without the fragment, which needs a real path.

### 7.2 Sponsor route outside the onboarding gate (`src/App.tsx`)

`AppRouter` shows `Landing` until the store hydrates and `Onboarding` until onboarding is complete. The sponsor has neither. The route goes above the gate, in `App`:

```tsx
<Switch>
  <Route path="/sponsor" component={SponsorView} />
  <Route>
    <AppRouter />
  </Route>
</Switch>
```

`SponsorView` is lazy-loaded inside its own `Suspense`. It renders no `BottomNav`. It never reads `useRecoveryStore`.

### 7.3 One shared origin constant (`src/lib/api-base.ts`, new)

Move the constant out of `src/components/ai-sponsor/api.ts` and add the web origin:

```ts
const DEPLOYED_ORIGIN = 'https://recovery-companion-app-omega.vercel.app'
export const API_BASE = import.meta.env.VITE_API_BASE ?? (Capacitor.isNativePlatform() ? DEPLOYED_ORIGIN : '')
/** Origin that goes into the QR. On the web build this is the page's own origin. */
export const WEB_ORIGIN = API_BASE || window.location.origin
```

### 7.4 The web build must be live

The QR points at the production domain. Open `https://recovery-companion-app-omega.vercel.app/` once and confirm the app loads (**verify**). Preview deployments sit behind Vercel's login wall, so the QR must always use the production domain.

There is no `public/sw.js` in the repo, so no service worker caches the sponsor page. A cold open with no connection shows the browser's own error page. That is accepted.

## 8. Member side

### 8.1 Flow, step by step

1. He opens More, then "Sponsor link" (the existing `/sponsor-connection` route, page rewritten).
2. Not linked yet. The page says: "Let your sponsor read your step work. He scans a code with his phone camera. Your answers are locked on this phone before they are sent. Only someone with the code can read them. He sees your answers to all step questions, nothing else." One button: **Create sponsor link**.
3. On tap, the app generates the write token and key, derives the id, builds a snapshot, encrypts it, and PUTs it.
4. Only when the PUT succeeds does the app save the link to the store and show the QR. So a QR never points at nothing.
5. The QR is shown on a white card, 260 px, with the line: "Ask your sponsor to point his phone camera at this. Anyone who scans it can read your step work, so only show it to him."
6. The sponsor scans. Nothing else is needed on the member's phone.
7. From then on the page shows: status line, **Show QR code** (hidden by default), **Send now**, **Stop sharing**.
8. He writes answers in Steps as before. Uploads happen in the background (8.3).
9. The Steps list header shows one small line while a link exists: "Shared with your sponsor". This replaces the removed `ShareBadge`.

Status line texts:

| Condition | Text |
|---|---|
| Fingerprint matches, no error | "Up to date. Last sent 5 minutes ago." |
| Fingerprint differs, no error | "New answers will be sent shortly." |
| Error | The matching message from 11.1 |

### 8.2 Knowing when there is something to send

No dirty flag. The publisher computes a fingerprint of the answers:

```
<count of non-empty answers>:<newest updatedAtISO>:<total characters of all non-empty answers>
```

There is something to send when the current fingerprint differs from `sponsorLink.publishedFingerprint`. This survives restarts, covers imports and deletions, and does not depend on the clock. The fingerprint saved after an upload is the one taken when that snapshot was built, not the current one.

### 8.3 Publisher (`src/lib/sponsor-link/publisher.ts`)

Exports:

```ts
export function startSponsorLinkPublisher(): () => void   // returns a stop function
export async function createSponsorLink(): Promise<PublishOutcome>
export async function publishNow(): Promise<PublishOutcome>
export async function revokeSponsorLink(): Promise<PublishOutcome>

export type PublishOutcome =
  | { ok: true }
  | { ok: false; error: SponsorLinkError }
```

`startSponsorLinkPublisher` is called once from `App.tsx` in an effect.

Rules:

- **It does nothing until the store has hydrated** (`useRecoveryStore.persist.hasHydrated()` or `onFinishHydration`). Uploading before hydration would send an empty snapshot and wipe the sponsor's view.
- It subscribes to the store with `useRecoveryStore.subscribe` and reacts when the `stepAnswers` reference changes. `saveStepAnswer` is not touched.
- One timer. It fires at the latest of: last change plus 20 seconds, last successful upload plus 5 minutes, and the end of any retry wait.
- When the app goes to the background (`App.addListener('pause')` on native from the already-installed `@capacitor/app`, `visibilitychange` to hidden on web): upload at once if there is something to send and the last upload was at least 60 seconds ago.
- When the app comes back (`resume`, `visibilitychange` to visible) and on the window `online` event: re-run the timer rule immediately.
- Daily cap: 40 automatic uploads per local day, tracked in `publishDay` and `publishCount`. **Send now** ignores the throttle and the cap.
- One upload in flight at a time. A change during an upload schedules the next one.
- Client-side size check before sending. Over `MAX_BLOB_BYTES` sets `too-large` and stops.

**Offline retry of a failed publish:**

| Result of the PUT | Error stored | What happens next |
|---|---|---|
| Network failure (fetch throws) | `offline` | Retry on `online`, on resume, and on a timer: 30 seconds, then 2 minutes, then every 10 minutes while the app is open |
| 429, 5xx | `server` | Same retry schedule |
| 401, 403 | `rejected` | No retry. The link is broken. Message tells him to re-pair |
| 413 | `too-large` | No retry until the answers change |
| 204 | cleared | Save `publishedAtISO`, `publishedFingerprint`, bump the daily count |

Because "something to send" is derived from the fingerprint and the fingerprint is persisted only on success, a failed upload is retried after an app restart with no extra bookkeeping.

No `keepalive` fetch on pause. Browsers cap keepalive bodies at 64 KB, which a snapshot can exceed. If Android freezes the WebView before the upload finishes, the next resume sends it.

### 8.4 Store changes

- `RecoveryData` gains `sponsorLink?: SponsorLink`.
- Two actions in `src/store/slices/connection.ts`: `setSponsorLink(link: SponsorLink | undefined)` and `updateSponsorLink(updates: Partial<SponsorLink>)`.
- `importData` gains one line: keep the local link if there is one, otherwise take the imported one. A member who moves phones with the existing export and import keeps his link, and the sponsor notices nothing.
- The existing plain JSON export will contain the link secrets. That file already contains every answer in plain text, so it exposes nothing new. Say so in the export dialog text.

### 8.5 Revoke and re-pair

**Stop sharing** (with an `AlertDialog`: "Your sponsor will no longer be able to read your step work. His notes stay on his phone."):

1. Send `DELETE` with the write token.
2. On 204: clear `sponsorLink`. The sponsor's next fetch gets 404.
3. On failure: keep the link and show "Couldn't reach the server, so sharing is still on. Try again when you're online." There is no silent half-revoked state.

**Re-pair** is Stop sharing followed by Create sponsor link. New token, new id, new key, new QR. The old QR and any copy of the old link stop working. The sponsor scans the new QR. His notes carry over because they are keyed by `questionId`.

**Show the same QR again** (sponsor lost the page or changed phone, no leak suspected): **Show QR code**. Nothing changes on the server.

**Clear all data** in Settings calls `revokeSponsorLink()` first, best effort, so the blob does not outlive the data.

**What revoke cannot do:** remove what the sponsor has already seen or copied. The sponsor page deletes its cached copy when it sees the 404, but that is courtesy, not enforcement.

## 9. Sponsor side

### 9.1 Flow, step by step

1. The member shows the QR. The sponsor points his stock camera at it and taps the link. His default browser opens `/sponsor#1.<id>.<key>`.
2. The page parses the fragment. If valid, it saves `{ id, key, addedAtISO }` with `idb-keyval`, then removes the fragment from the address bar with `history.replaceState`. If saving fails, the fragment is left in place so a reload still works.
3. It fetches `/api/sponsor-link?id=<id>`, decrypts, validates the payload, and saves the decrypted snapshot with `idb-keyval` for offline viewing.
4. It loads the 12 question files with the existing `loadAllSteps()` and `isStepData`.
5. It renders the overview (9.3).
6. A dismissible hint: "Bookmark this page so you can come back. Your notes are saved on this phone only."
7. Later visits: he opens the bookmark. No fragment. The page uses the stored link.
8. The page refetches when the tab becomes visible and when he taps **Refresh**, at most once every 60 seconds.

Fragment and stored link together:

| Fragment | Stored link | Result |
|---|---|---|
| valid | none | Store it, continue |
| valid, same id | present | Continue |
| valid, different id | present | Replace the link, delete the cached snapshot, keep the notes |
| malformed | present | Ignore the fragment, use the stored link |
| malformed | none | "Bad link" state |
| none | present | Continue |
| none | none | "No link on this phone" state |

### 9.2 Page states

```ts
type StaleReason = 'offline' | 'server' | 'undecryptable'

type SponsorViewState =
  | { kind: 'loading' }
  | { kind: 'in-app-browser'; url: string }
  | { kind: 'no-link' }
  | { kind: 'bad-link' }
  | { kind: 'revoked' }
  | { kind: 'undecryptable' }
  | { kind: 'outdated-page' }
  | { kind: 'unavailable'; reason: 'offline' | 'server' }
  | { kind: 'ready'; snapshot: SnapshotV1; stale: StaleReason | null }
```

The render function switches on `kind` with a `never` check in `default`. Messages are in 11.2.

### 9.3 Layout (existing components only: `Card`, `Progress`, `Badge`, `Button`, `Textarea`, `Tabs`, `Accordion`, `Alert`, `AlertDialog`, `Skeleton`)

Two tabs: **Step work** and **My notes**.

**Step work tab**

- Heading: "{memberName}'s step work", or "Step work" if the name is null.
- Summary card:
  - "Working on Step 1" and the step's short title.
  - "23 of 67 answered" with a progress bar.
  - "Last wrote: 2 hours ago" from `lastActivityISO`. "Nothing written yet" if null.
  - Small grey line: "Last sent from his phone: today 3:12 pm" from `publishedAtISO`.
  - **Refresh** button.
- When Step 1 is fully answered, a banner above the card: "Step 1 is complete. Review your notes before you meet." with a button to the My notes tab.
- Step list: 12 rows with answered-out-of-total. Tapping a row opens that step.
- Step screen:
  - A step note field at the top: "Notes on Step 1 as a whole".
  - Questions in file order, grouped by `section`.
  - Each question shows the prompt, then the answer in full, then "Written 3 days ago". Unanswered questions show "Not answered yet" in grey.
  - Under each question, **Add note**, which opens a textarea. A question with a note shows the note and a small marker in the list.
  - Answers whose `questionId` is not in the loaded question file appear at the end under "Other answers".

Relative times use `date-fns`, already installed.

### 9.4 Notes

- Stored as one `SponsorNotes` record under the `idb-keyval` key `sponsor-view:notes`.
- Saved 400 ms after the last keystroke, and at once on `pagehide` and when the tab is hidden.
- An emptied note is removed from the record.
- Notes are never put in a request. The member cannot see them, because they never leave the sponsor's phone.

**Durability, with no added service:**

1. **Ask for persistent storage.** On the first saved note, call `navigator.storage.persist()` if it exists. Ignore the answer. WebKit and Chrome grant it by their own rules. It costs nothing to ask.
2. **Back up notes.** A button on the My notes tab builds a `NotesBackupV1` JSON file named `sponsor-notes-YYYY-MM-DD.json` and downloads it with the existing `downloadBlob` in `src/lib/export.ts` (export that function; it is currently private).
3. **Restore notes.** A file input reads a backup, validates it with `isNotesBackupV1`, and merges: for each key, the note with the newer `updatedAtISO` wins. Restore never deletes.
4. **Copy as text.** Puts a readable version of the notes on the clipboard, for pasting into his own notes app.
5. **A backup reminder.** The My notes tab shows "Notes are saved on this phone only. Last backup: never." The line turns amber when notes have changed since the last backup. The reminder also shows once on the Step work tab after his fifth note.
6. **Restore is offered on the "no link" and "revoked" screens**, because a wiped browser loses the link and the notes together.

The backup file is plain text on the sponsor's phone. That is his data on his device.

### 9.5 Notes review view (My notes tab)

Built for the conversation at the end of Step 1.

- A step picker, defaulting to the current step, or Step 1 if it is complete.
- The step note first.
- Then every question that has a note, in question order. Each entry shows: question number and section, the prompt, his answer collapsed to three lines with "Show all", and the sponsor's note in full, editable in place.
- A count: "9 notes on Step 1".
- Notes for unknown questions appear under "Other notes".
- Buttons: **Copy as text**, **Back up notes**, **Restore notes**.
- Empty state: "No notes yet. Open a step and tap Add note under any answer."

Copy-as-text format:

```
Sponsor notes, Step 1 (9 notes)

Whole step:
<step note>

Q7. <prompt>
<note>
```

### 9.6 In-app browsers

The designed path is the stock camera, which opens the default browser. A link forwarded through a chat app, or scanned by a scanner inside another app, can open in that app's built-in browser. Those often have separate or short-lived storage, so the link and notes can vanish.

Detection, by user agent: contains `FBAN`, `FBAV`, `Instagram`, `Line/`, `MicroMessenger`, `; wv)`, or is iOS WebKit without `Safari/`. This list will miss some apps (**verify** on the sponsor's phone).

When detected and a fragment is present: do not store, do not strip. Show the in-app-browser screen with **Copy link** (copies the full address, key included, to the clipboard) and **Continue here anyway**.

## 10. Threat model

| Threat | What the attacker gets | Defence | What remains |
|---|---|---|---|
| **Link leak**: someone photographs the QR, sees the address before the fragment is stripped, or gets a copied link | Read access to all step answers, now and in future, until revoked | Fragment is stripped on first load. QR is hidden until he taps Show. Warning text under the QR. Revoke and re-pair makes the old link useless | Anything already read cannot be taken back. A read link cannot write or delete |
| **Hostile or breached host, passive** (storage, logs, backups, staff) | Ciphertext, its size, upload and read times, IP addresses, the link id | AES-256-GCM on the device. Key only in the fragment and on the two phones. Function logs nothing about requests. Store is private | Metadata: that someone is doing step work, how much, and when |
| **Hostile host, active** (serves altered JavaScript) | The key, on the sponsor's next visit | None possible for a no-install web page. The same host serves the code that holds the key | Accepted. "Servers see ciphertext only" holds against storage and logs, not against a host that rewrites the page. The Android app's code ships in the APK and is not exposed this way |
| **Tampering with the blob** (host or network) | Nothing readable. Can make the view fail | GCM tag plus additional data bound to the link id. Any change fails decryption and shows the "couldn't unlock" state | Denial of service only |
| **Rollback** (host serves an older blob) | Sponsor sees old answers | `publishedAtISO` is inside the ciphertext. The page compares it with the newest it has seen and warns if it went backwards | A sponsor on a fresh browser has nothing to compare with |
| **Withholding or deleting** (host) | Sponsor sees "no longer active" or errors | None | Denial of service. Answers are safe on the member's phone |
| **Sponsor, or anyone with the read link, tries to overwrite or delete** | Nothing | PUT and DELETE need the write token. The id is a hash of it and cannot be reversed | None |
| **Stranger guesses an id** | Nothing | 128 random bits | None |
| **Stranger floods the endpoint** to burn the monthly allowance | Sponsor link down for up to 30 days | Body cap, per-IP rate limit, optional `SPONSOR_LINK_IDS` allow-list that refuses unknown ids before touching the store | The in-memory rate limit is per warm instance. Without the allow-list a determined stranger can still exhaust the allowance |
| **Sponsor's phone lost or shared** | Whoever opens his browser reads the step work and the notes | Member revokes and re-pairs | Notes on that phone are exposed. No lock on the page in this MVP |
| **Member's phone lost** | Same exposure as the app's existing local data, plus the write token | None new | He cannot revoke without the token. Delete the blob in the Vercel dashboard |
| **Key reaches a server by accident** | Host can decrypt | Fragment never sent. Not in `Referer`. Page has no third-party scripts or analytics. Fragment is removed with `replaceState`, so it is not in history. Code never logs `location.href` | "Copy link" in an in-app browser puts the key on the clipboard, by the sponsor's choice |
| **Member reads the sponsor's notes** | Nothing | Notes never leave the sponsor's browser | None |

## 11. Unhappy states and their messages

### 11.1 Member's app

| State | Trigger | On-screen message | Action offered |
|---|---|---|---|
| Offline while creating | fetch throws on the first PUT | "You need an internet connection to create the link. Nothing was shared." | Try again |
| Server error while creating | 429 or 5xx on the first PUT | "Couldn't create the link. Try again in a minute. Nothing was shared." | Try again |
| Offline, changes waiting | `offline` | "Waiting to send. Your latest answers will go to your sponsor when you're back online." | Send now |
| Server failing | `server` | "Couldn't send your latest answers. The app will keep trying." | Send now |
| Link broken | `rejected` (401 or 403) | "This link has stopped working. Stop sharing, then create a new link and show your sponsor the new code." | Stop sharing |
| Too large | `too-large` (over 1 MB) | "Your step work is too large to share. Your answers are safe on this phone." | none |
| Daily cap reached | 40 automatic uploads today | "Automatic sending is paused until tomorrow. Tap Send now to send anyway." | Send now |
| Revoke failed | DELETE fails | "Couldn't reach the server, so sharing is still on. Try again when you're online." | Try again |

### 11.2 Sponsor's page

| State | Trigger | On-screen message | Action offered |
|---|---|---|---|
| In-app browser | user agent match, fragment present | "Open this in your browser. This page was opened inside another app, which can lose your notes. Tap Copy link, then paste it into Safari or Chrome." | Copy link, Continue here anyway |
| No link on this phone | no fragment, nothing stored | "No step work is linked on this phone. Ask your sponsee to show you his code, and scan it with your camera." | Restore notes |
| Bad link | fragment fails the parsing rule, nothing stored | "That link is incomplete. Scan the code again with your camera. Don't type the address by hand." | none |
| Revoked or unknown | GET returns 404 | "This link is no longer active. Your sponsee has stopped sharing or made a new link. Ask him to show you the new code. Your notes are still here." | My notes, Back up notes |
| Decryption failure, no saved copy | `open` fails with `format` or `auth` | "Couldn't unlock the step work. The saved link doesn't match what the server holds. Ask your sponsee to show you his code again." | Try again, My notes |
| Decryption failure, saved copy exists | same | Banner: "Couldn't read the latest update. Showing the copy from {time}." | Refresh |
| Page out of date | blob format byte or payload `v` higher than this page knows | "This page is out of date. Reload to get the new version." | Reload |
| No data yet | snapshot decrypts, `answers` is empty | "Nothing written yet. Answers will appear here as he writes them." The summary still shows "0 of 67 answered" | Refresh |
| Offline, saved copy exists | fetch throws | Banner: "You're offline. Showing the copy from {time}." Notes still work | Refresh |
| Offline, no saved copy | fetch throws | "You're offline. Connect to the internet, then tap Try again." | Try again |
| Server error, saved copy exists | 429, 5xx | Banner: "Couldn't check for new answers. Showing the copy from {time}." | Refresh |
| Server error, no saved copy | 429, 5xx | "The server isn't answering. Try again in a minute." | Try again |
| Older than last seen | fetched `publishedAtISO` is earlier than the saved copy's | Banner: "This copy is older than the one you saw on {date}." | Refresh |
| Storage blocked | `idb-keyval` write throws (private tab) | Banner: "This browser can't save anything, so notes are off. Open the link in a normal tab to take notes." Fragment is left in the address | none |
| Note failed to save | notes write throws | Toast: "Couldn't save that note. Copy it somewhere safe." | none |
| Unknown questions | answer ids missing from the question files | Section heading "Other answers", with the line "These don't match any question this page knows." | none |
| Bad backup file | restore file fails `isNotesBackupV1` | Toast: "That file isn't a notes backup." | none |
| Browser too old | `crypto.subtle` is missing | "This browser can't open the link. Try Safari or Chrome." | none |

On "revoked", the page deletes the stored link and the saved snapshot and keeps the notes.

## 12. Files

### Add

| File | Purpose |
|---|---|
| `vercel.json` | The rewrite in 7.1 |
| `api/sponsor-link.ts` | The endpoint in 6 |
| `src/lib/api-base.ts` | `API_BASE`, `WEB_ORIGIN` |
| `src/lib/sponsor-link/format.ts` | Constants, base64url encode and decode, `deriveLinkId`, `buildLinkUrl`, `parseLinkFragment`, `SnapshotV1`, `isSnapshotV1`. No browser-only or `@/` imports, so the function can import it by relative path, as `chat.ts` already does with `crisis-resources.ts` |
| `src/lib/sponsor-link/crypto.ts` | `importKey`, `seal(key, id, snapshot)`, `open(key, id, bytes): Promise<OpenResult>` |
| `src/lib/sponsor-link/publisher.ts` | Member side: create, publish, revoke, the timer |
| `src/lib/sponsor-link/sponsor-storage.ts` | Sponsor side: stored link, saved snapshot, notes, backup and restore, guards |
| `src/pages/SponsorView.tsx` | The `/sponsor` page and its state machine |
| `src/components/sponsor-view/StepAnswers.tsx` | One step: questions, answers, note fields |
| `src/components/sponsor-view/NotesReview.tsx` | The My notes tab |

### Change

| File | Change |
|---|---|
| `package.json` | Add `@vercel/blob`, `qrcode.react` |
| `src/App.tsx` | `/sponsor` route above the gate. Start the publisher. Remove nothing else |
| `src/pages/SponsorConnection.tsx` | Rewrite as the member's "Sponsor link" page. Route path stays `/sponsor-connection` |
| `src/pages/More.tsx`, `src/components/layout/CommandPalette.tsx` | Rename the entry to "Sponsor link" |
| `src/pages/Steps.tsx` | Remove `ShareBadge`. Add the "Shared with your sponsor" line |
| `src/pages/Home.tsx`, `src/components/journal/JournalEntryCard.tsx` | Remove `ShareBadge` |
| `src/store/state.ts` | Add `sponsorLink` and the two actions. Remove the four fake fields and 17 fake actions. `STORE_VERSION` to 11 |
| `src/store/types.ts` | Add `SponsorLink`, `SponsorLinkError`. Remove `SponsorRelationship`, `SharedItem`, `SponsorMessage`, `SponsorSummary`, `RelationshipRole`, `RelationshipStatus` |
| `src/store/slices/connection.ts` | Keep the recovery-scene actions. Remove everything from `generateSponsorCode` down. Add the two new actions |
| `src/store/slices/account.ts` | `importData`: drop the four fake fields, add the `sponsorLink` line |
| `src/store/migrations.ts` | Migration 11 deletes the four fake fields from persisted state. `PersistedRecoveryState` lists them as optional `unknown` so the delete type-checks |
| `src/components/ai-sponsor/api.ts` | Import `API_BASE` from `src/lib/api-base.ts` |
| `src/lib/export.ts` | Export `downloadBlob` |
| `src/components/settings/PrivacyTab.tsx` | Clear-all calls `revokeSponsorLink()` first |
| `public/privacy.html` | Add a paragraph: the sponsor link stores an encrypted copy on Vercel; the key never leaves the two phones |

### Delete

- `src/components/sponsor-connection/ConnectionPanel.tsx`
- `src/components/sponsor-connection/MessageThread.tsx`
- `src/components/sponsor-connection/SponsorDashboard.tsx`
- `src/components/sponsor-connection/message-crypto.ts`
- `src/components/share-badge/ShareBadge.tsx`
- `src/components/share-badge/index.ts`

Leftover `localStorage` keys starting `sponsor_secret_` and `sponsor_salt_` are removed once by migration 11.

## 13. Manual setup in the Vercel dashboard

1. Open the existing project. Go to **Storage**, **Create Storage**, **Blob**.
2. Set access to **Private**. Name it `sponsor-link`.
3. Connect it to the project for Production (and Development if using `vercel dev`).
4. Check **Settings, Environment Variables**: `BLOB_STORE_ID` should now exist.
5. Deploy. Run the smoke test in checklist item 1.
6. If the function returns 503 and the log shows an authentication error, go back to the store's **Projects** tab, choose **Update Project Connection**, tick **Add a read-write token env var**, and redeploy. That adds `BLOB_READ_WRITE_TOKEN`, which the SDK falls back to.
7. Optional, after pairing works: copy the link id from the member's Sponsor link page (shown under "Details"), add env var `SPONSOR_LINK_IDS` with that value, redeploy. Unknown ids are then refused. A re-pair means updating this value.
8. For local work without `vercel dev`: set `VITE_API_BASE` to the production URL. `http://localhost:5173` is already an allowed origin.

## 14. Build checklist, in order

1. **Thin end-to-end link.** `vercel.json`; Blob store; `api/sponsor-link.ts`; `format.ts`; `crypto.ts`; `api-base.ts`; the two store additions; a bare member page with **Create sponsor link**, the QR and **Send now**; a bare `/sponsor` page that parses the fragment, fetches, decrypts and prints the answers as a list; the route above the gate. Test: create the link on the Android app, scan with a second phone's camera, see the answers. Change an answer, tap Send now, refresh, see the change. This already is a working sponsor link.
2. **Automatic publishing.** `publisher.ts` with the hydration guard, fingerprint, timer, pause and resume hooks, retry table and daily cap. Status line on the member page. Test: airplane mode, write, reconnect, confirm upload.
3. **Sponsor persistence.** Store the link with `idb-keyval`, strip the fragment, save the snapshot, refetch on focus. Test: close the tab, open `/sponsor` with no fragment.
4. **Sponsor overview.** Question files, current step, answered out of total, last wrote, last sent, step list, step screen grouped by section.
5. **Notes.** Note fields per question and per step, debounced save, `persist()` request.
6. **Notes review and durability.** My notes tab, copy as text, backup, restore, reminder line, the Step 1 complete banner.
7. **Unhappy states.** Every row of 11.1 and 11.2, including the in-app-browser screen. Test each by hand: bad fragment, delete the blob in the dashboard, flip a byte, airplane mode, private tab.
8. **Revoke and re-pair.** Stop sharing with confirm, clear-all hook, replace-link behaviour on the sponsor page.
9. **Remove the fake feature.** Delete the six files, strip the store, migration 11, `ShareBadge` usages, renames.
10. **Harden and document.** `SPONSOR_LINK_IDS`, `privacy.html`, export dialog wording.
11. **Check on the two real phones.** Work through section 16.

## 15. Self-verification

**Q1. Can someone who holds only the read link overwrite or delete the snapshot?**
No. PUT and DELETE require a 32-byte token whose SHA-256 prefix equals the id. The read link holds the id and the key, not the token. Finding a token for a given id is a preimage search over 128 bits.
*Fix made:* the proposal stored a token hash on first write. That needs a second stored object, a read on every write, and leaves a first-writer race. Deriving the id from the token removes all three.

**Q2. Can the app ever upload an empty or half-loaded snapshot and wipe the sponsor's view?**
It could, in two ways. The store hydrates from storage asynchronously, so a publisher started at boot would see no answers. And "Clear all data" empties the answers while the link might still exist.
*Fixes made:* the publisher waits for hydration (8.3). Clear-all revokes the link first (8.5). The empty-answers snapshot is still legal, because a brand-new member has none, and the sponsor page shows "Nothing written yet".

**Q3. Does the upload budget fit inside 2,000 advanced operations a month?**
Worst case with the throttle alone is 12 uploads an hour of continuous typing, plus one per backgrounding at most once a minute. A heavy day could pass 100 without a cap. 30 such days would exceed 2,000 and lock Blob for 30 days.
*Fix made:* a 40-a-day cap on automatic uploads, about 1,240 a month, leaving room for manual sends and store creation. `ttlDays` was dropped because it doubles the cost of each upload.

**Q4. Will the sponsor ever see stale or resurrected data?**
With default settings, yes: Blob reads are cached and an overwrite can take 60 seconds to show; a delete can linger up to a minute; a browser could cache the response.
*Fixes made:* `useCache: false` on every read and `Cache-Control: no-store` on the response. The first upload completes before the QR is shown, so a 404 always means "revoked or unknown", never "not uploaded yet". That removed a state that would have needed a tombstone to tell apart.

**Q5. Is there any path by which the key reaches a server?**
Checked: the fragment is not sent in requests or in `Referer`; `index.html` loads no third-party script; the function logs nothing; the fragment is replaced in history. Two paths remain and are stated in the threat model: a host that serves altered JavaScript, and the sponsor choosing "Copy link" in an in-app browser. A browser that syncs bookmarks would sync only `/sponsor`, because the fragment is stripped before he bookmarks.
*Fix made:* the page leaves the fragment in place only when storage fails, and says so. The proposal's "Add to Home Screen" hint was replaced by "Bookmark this page", because a home-screen icon on iPhone may use storage separate from Safari and would open with no link (16, item 8).

## 16. Claims still marked "verify"

1. The web build is live at `https://recovery-companion-app-omega.vercel.app/` and `/sponsor` opens cold once `vercel.json` is deployed.
2. The rewrite pattern leaves `/api/ai-sponsor/chat` and `/api/sponsor-link` working.
3. `@vercel/blob` 2.3 or later works from a plain `api/*.ts` function in a Vite project with OIDC sign-in on the Hobby plan. If not, use `BLOB_READ_WRITE_TOKEN` (13, step 6).
4. An idle Blob store on Hobby is never paused or deleted. The docs do not say it is, and do not say it is not.
5. A read with `useCache: false`, and a read of a missing blob, each cost exactly one simple operation, and the origin transfer they cause fits the Hobby allowance.
6. After `del`, a read with `useCache: false` returns "not found" at once and not after the one-minute CDN delay.
7. iPhone Safari deletes IndexedDB for a site not visited for 7 days of browser use, and whether `navigator.storage.persist()` is granted in plain Safari.
8. An iPhone home-screen icon made from this page uses storage separate from Safari.
9. `qrcode.react` current version lists React 19 as a supported peer.
10. The Android WebView lets an upload started on `pause` finish. If not, the upload happens on the next resume.
11. The in-app-browser user-agent list catches the apps the sponsor actually uses.
12. The sponsor's stock camera opens the full address, fragment included, in his default browser. Test with his phone.
13. `<a download>` of the notes backup saves a file on the sponsor's phone browser.
14. Upstash free-plan idle policy. Only matters if the store decision is reversed.

## 17. Changes from proposal A1, and why

| Proposal A1 said | This design does | Why |
|---|---|---|
| Blob or key-value store, undecided | Vercel Blob, private store | Judge feedback. Same vendor, private by default, no stored secret. Limits checked |
| Function records a hash of the write token on first PUT | Link id is the hash of the write token. Server stores no token data | Stateless. No extra object, no extra read, no first-writer race |
| `api/sponsor-link/<id>` | `api/sponsor-link?id=<id>` | One plain file, no dynamic routing to get wrong |
| Compress with `CompressionStream` | No compression | Payload is far under the limit. One less thing to fail |
| Upload "a few seconds after the last keystroke" and on background | 20 seconds quiet, 5 minutes between uploads, 40 a day, plus on background | The 2,000 uploads a month allowance and its 30-day lockout |
| No retry defined | Retry table, fingerprint-based "something to send" | Judge feedback |
| IV not mentioned | 12 random bytes per upload, carried in the blob | Judge feedback |
| No version field | Link version in the URL, format byte in the blob, `v` in the payload | Judge feedback. Lets the page say "reload" in place of failing |
| "Last active" computed from answers | `lastActivityISO` and `publishedAtISO` as separate payload fields, both shown | Judge feedback |
| Reuse `message-crypto.ts` with "a small change" | Replace it | PBKDF2 and `localStorage` lookup do not fit a QR-delivered random key. Its base64 breaks on large input |
| QR shown at once | QR shown only after the first upload succeeds | Makes 404 mean one thing |
| "Add to Home Screen" hint | "Bookmark this page" hint | Home-screen storage on iPhone may be separate |
| "Copy all notes" button | Backup file, restore with merge, copy as text, persistent-storage request, backup reminder | Judge feedback. Still no service |
| No review view | My notes tab with answer beside note, and a Step 1 complete banner | Judge feedback |
| Expiry on unused entries | No expiry. Manual cleanup. Optional id allow-list | `ttlDays` costs an operation per upload |
| "Stop sharing sends DELETE and forgets the pairing" | Forget only after DELETE succeeds. Clear-all also revokes | No half-revoked state |
| `ShareBadge` left open | Removed, replaced by one line on the Steps page | It depended on the fake model |
| Pairing may or may not travel with export and import | It does: one line in `importData` | Member can change phone without the sponsor rescanning |
| Unhappy states not defined | Sections 11.1 and 11.2 | Judge feedback |
| SPA rewrite, CORS and gate noted as risks | Specified in 6 and 7 | Judge feedback |

From B1: raw-bytes upload. From C1: notes backup with a matching import, and a visible "last backup" line. B1's fragment-only routing was not taken, for the reason in 7.1. C1's "id derived from the key" was not taken, because it would give the sponsor write access.

Not in scope, and not built: chat, more than one sponsor, push notifications, live presence, a lock on the sponsor page, server-side notes.
