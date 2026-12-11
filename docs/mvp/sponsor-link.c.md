# Sponsor link MVP: solution design C (two mailboxes, notes encrypted on the server)

Date: 2026-12-12. Status: design only, nothing built or tested. Based on proposal A3, with details merged from B3.

Every code block in this document is a sketch. None of it has been compiled or run.

## 1. Summary

The member's app encrypts his step answers and uploads them to one private blob (the answers mailbox). The sponsor scans a QR code, which opens a web page that downloads and decrypts that blob. The sponsor's notes are encrypted in his browser under a key made in his browser, and stored in a second private blob (the notes mailbox). One Vercel function sits in front of both blobs. It checks who may write and never sees a key.

Three things are different from A3 as written:

- **No polling and no version counter.** The page fetches on open, on return to the tab, and on a Refresh button.
- **No stored token hashes.** A mailbox id is the hash of its write token. The function recomputes the hash on each write. There is nothing to register and no first-write race.
- **The store is named: Vercel Blob, one private store, on the existing Vercel project.**

One repo defect was found while reading the code. It is not part of this feature but it affects it. See section 3.

## 2. Moving-parts inventory

| Kind | What | New? |
|---|---|---|
| Service | Vercel project `recovery-companion-app-omega.vercel.app` (web build and functions) | Existing |
| Service | Vercel Blob, one **private** store, connected to that project | **New (1)** |
| Endpoint | `api/sponsor-link.ts`: `GET`, `PUT`, `DELETE`, `OPTIONS` on `/api/sponsor-link?box=…&id=…` | **New (1 file)** |
| Config | `vercel.json` with one rewrite: `/sponsor` to `/index.html` | **New** |
| Route | `/sponsor` (sponsor's web page, outside onboarding) | **New** |
| Route | `/sponsor-connection` (member's pairing page) | Existing path, new content |
| Dependency | `qrcode.react` 4.2.0 (client; no runtime dependencies of its own; React 19 in its peer range) | **New** |
| Dependency | `@vercel/blob` 2.9.0 (used only by the function; needs 2.3 or later for private stores) | **New** |
| Env var | `SPONSOR_LINK_CREATE_KEY` (Vercel project, set by hand) | **New** |
| Env var | `VITE_SPONSOR_LINK_CREATE_KEY` (owner's local `.env.local` only, for the APK build) | **New** |
| Env var | `BLOB_STORE_ID` and the OIDC token | Added by Vercel when the store is connected |
| Timers | Two debounces (member publish, sponsor notes upload) | New |
| Not present | Accounts, polling, version counter, sockets, push, cron, database, second vendor, compression | |

## 3. What was read, and what it showed

Repo facts (read from the files on 2026-12-12):

- `stepAnswers` is `Record<string, StepAnswer>`, keyed by `questionId`. `saveStepAnswer` runs on every keystroke.
- **Defect.** Question ids are not unique across steps. Every step file numbers its questions `q1`, `q2`, and so on (492 questions, 68 distinct ids). Because the store is keyed by `questionId` alone, answering Step 2 `q1` will overwrite Step 1 `q1`. Step 1 on its own is safe. This must be fixed in the store (key by step and question) before the member starts Step 2, or the sponsor's Step 1 view will lose answers. This design never relies on a bare question id: the payload carries `stepNumber`, and notes are keyed by step and question.
- The web build is live at `https://recovery-companion-app-omega.vercel.app/`. `GET /` returns 200. `GET /sponsor` returns 404, so there is no SPA fallback. `GET /content/steps/1.json` returns 200 (12.7 KB). `GET /sw.js` returns 404, so no service worker caches anything on the web build.
- `api/ai-sponsor/chat.ts` uses web `Request`/`Response` handlers exported by method name, `isObj` guards, an in-memory per-IP limiter, and a CORS allow-list of `capacitor://localhost`, `https://localhost`, `http://localhost`, `http://localhost:5173`.
- `src/components/ai-sponsor/api.ts` already holds the deployed origin as `API_BASE` for native builds.
- `src/App.tsx` gates every route on store hydration, then on `onboardingComplete`. A sponsor has neither.
- `createConnectionSlice` holds the fake sponsor actions and also the recovery scene actions. Only the sponsor actions go.
- `ShareBadge` is used in `Steps.tsx`, `Home.tsx` and `JournalEntryCard.tsx`. It renders nothing when there are no relationships.
- `index.html` has no manifest link.
- The persisted store uses the default `idb-keyval` database under the key `recovery-companion-storage`. The sponsor page uses the same database on the same origin, so its key must differ.

Vercel facts (read from the official docs on 2026-12-12; the Blob pages were last updated September 2026):

| Question | Finding |
|---|---|
| Free allowance (Hobby) | 1 GB storage, 10,000 simple operations, 2,000 advanced operations, 10 GB data transfer per month. |
| Over the allowance | No charge. Blob access stops, and the docs say to wait until 30 days have passed. |
| What counts | Upload, copy and list are advanced operations. Reads that miss the cache and metadata reads are simple operations. Deletes are free. Browsing the store in the dashboard also counts. |
| Private objects | Yes. A store is created private or public and cannot be changed later. Private blobs are read only through the SDK from a function. |
| Read after overwrite | Reads go through a cache. An overwrite can take up to 60 seconds to show. For private blobs, `get(path, { access: 'private', useCache: false })` reads from origin and returns the latest. This option is ignored for public stores. |
| Overwrite | `put(..., { allowOverwrite: true })`. Minimum `cacheControlMaxAge` is 60 seconds. |
| Not found | `get()` returns `null`. `del()` does not throw if the blob is missing. |
| Body limits | Function request bodies up to 4.5 MB. Function responses up to 4.5 MB unless streamed. |
| Auth from the function | OIDC by default once the store is connected to the project. No long-lived token to manage. |
| Inactivity | The Blob docs describe no deletion or pausing for idle stores. Absence of a statement is not proof. Marked verify. |
| SPA routing | The Vite page says deep links need a rewrite in `vercel.json`. The filesystem is checked before rewrites, so `/api/*` and static files are not affected. |
| Upstash, for comparison | Its FAQ says free databases with no requests are deleted after about 30 days, with warning emails first. This is the reason not to use it here. |

## 4. Judge feedback, point by point

| Concern | Change |
|---|---|
| Store never named | **Vercel Blob, one private store, on the existing project.** Both mailboxes are blobs in it. No second vendor. Allowance, limits, privacy, caching and overwrite behaviour are in section 3. Inactivity is the one item left as verify. |
| Polling and version counter | **Both removed.** Fetch on open, on tab return (if the last fetch is over 30 seconds old), and on Refresh. A weekly check-in does not need more. |
| Recovery depends on a saved link | Designed in section 9.4. The page pushes the sponsor to save his link after his first note and keeps asking until he does. A sponsor with only the QR link gets the answers back and a clear "start notes afresh" path. The member never holds the notes key or the notes id. |
| Re-pair makes a new answers mailbox | The notes mailbox id comes from a token made in the sponsor's browser. It has no tie to the pairing. Notes are keyed by step and question. A re-pair replaces only the answers id and key on the sponsor's device. |
| Offline retry | A persisted `dirty` flag on the member side. Retries on app start, on resume, on the `online` event, and by a "Send now" button. Section 8.3. |
| Fresh IV per upload | 12 random bytes from `crypto.getRandomValues` on every seal. Section 7.2. |
| Payload version | One format byte on the sealed blob and `v: 1` in the JSON. Section 7. |
| Published at versus last activity | `publishedAtISO` is in the payload. Last activity is the newest `updatedAtISO`. The page shows both. |
| Write tokens for both | Each mailbox has its own 32-byte write token. The mailbox id is the first 16 bytes of its SHA-256. Section 6. |
| Revoke and unpair of both | Member: "Stop sharing" deletes the answers mailbox. Sponsor: "Delete my notes and forget this link" deletes the notes mailbox and clears the device. Section 10. |
| Notes review view | A "My notes" tab on the sponsor page. Section 9.3. |
| No `vercel.json` | Add it with one rewrite for `/sponsor`. Section 11. |
| CORS for the WebView | The new function reuses the chat function's allow-list and adds `PUT`, `DELETE` and the `Authorization` and `X-Create-Key` headers. The sponsor page is same-origin and needs none. |
| Sponsor route inside the onboarding gate | `AppRouter` checks for `/sponsor` first and returns the sponsor page before the hydration and onboarding checks. Section 11. |
| Unhappy states | All defined with their text in section 12. |
| Crypto helper | **Replaced, then deleted.** New `src/lib/sponsor-link/crypto.ts` imports random 32-byte keys directly as AES-GCM keys. Reasons: PBKDF2 exists to stretch weak passphrases and adds nothing to a random 256-bit key; the old helper keeps its secret in `localStorage` under a relationship id from the fake model; its `toBase64` spreads every byte as an argument and will throw on a large payload; and it returns base64 text where raw bytes are a third smaller. The passphrase backup in `src/lib/export.ts` is a different job and stays as it is. |

## 5. Secrets, and who holds them

All secrets are 32 random bytes written as 43 base64url characters. Ids are 16 bytes written as 22 base64url characters.

| Secret | Made by | Held by | Purpose |
|---|---|---|---|
| Answers write token `awt` | Member's app | Member's app only | Write and delete the answers mailbox |
| Answers id `aid` | Derived: first 16 bytes of SHA-256(`awt`) | Member, sponsor, server | Address of the answers mailbox |
| Answers key `ak` | Member's app | Member, sponsor | Decrypt answers |
| Notes write token `nwt` | Sponsor's browser | Sponsor only | Write and delete the notes mailbox |
| Notes id `nid` | Derived: first 16 bytes of SHA-256(`nwt`) | Sponsor, server | Address of the notes mailbox |
| Notes key `nk` | Sponsor's browser | Sponsor only | Decrypt notes |
| Create key | Owner, by hand | Vercel env, owner's APK | Lets the member's app create an answers mailbox |

The server holds no keys and no token hashes. It can check a write token because the id in the request must equal the hash of the token.

### 5.1 Link formats

Pair link (the QR code), about 124 characters:

```
https://recovery-companion-app-omega.vercel.app/sponsor#1.<aid>.<ak>
```

Sponsor link (the sponsor's own backup, never shown as a QR, never shown to the member), about 212 characters:

```
https://recovery-companion-app-omega.vercel.app/sponsor#1.<aid>.<ak>.<nwt>.<nk>
```

- The leading `1` is the link format version.
- Parts are separated by `.`, which is not in the base64url alphabet.
- Three parts is a pair link. Five parts is a sponsor link. Anything else is a bad link.
- Everything after `#` stays in the browser. Browsers do not send the fragment to the server.
- The origin is `API_BASE` on native and `window.location.origin` on web, so local development works.

## 6. Endpoint contract

One file: `api/sponsor-link.ts`. Same handler style as `api/ai-sponsor/chat.ts`.

```
/api/sponsor-link?box=answers|notes&id=<22 chars>[&for=<22 chars>]
```

Blob pathname: `sponsor-link/<box>/<id>`. The body is opaque bytes. The function never parses it.

| Method | Headers | Rule | Success | Failures |
|---|---|---|---|---|
| `GET` | none | Anyone who knows the id may read. Reads with `useCache: false`. | 200, `application/octet-stream`, `Cache-Control: no-store` | 400 bad params, 404 no such mailbox, 429, 502 |
| `PUT` | `Authorization: Bearer <write token>`, `Content-Type: application/octet-stream`, and for `answers` `X-Create-Key` | 1. SHA-256(token) must give `id`. 2. Admission, below. 3. Body is 29 bytes to 2 MB. Then overwrite. | 204 | 400, 401 token does not match id, 403 admission failed, 413 body too large, 429, 502 |
| `DELETE` | `Authorization: Bearer <write token>` | SHA-256(token) must give `id`. Deleting a missing mailbox succeeds. | 204 | 400, 401, 429, 502 |
| `OPTIONS` | | CORS preflight | 204 | |

Admission on `PUT` exists because the free plan has 2,000 advanced operations a month, each upload is one, and going over stops Blob for up to 30 days. Without it, a stranger with a loop could switch the feature off for a month.

- `box=answers`: the `X-Create-Key` header must equal `SPONSOR_LINK_CREATE_KEY`. Only the owner's own build carries it. The member's app sends it on every publish.
- `box=notes`: the `for` parameter must be the id of an answers mailbox that exists. Only someone who has scanned the QR knows one. Nothing is stored about the pairing; it is a check at the door.

Other rules:

- Per-IP limit of 60 requests a minute, using the same in-memory pattern as the chat function. It is per warm instance, so it is a speed bump, not a wall.
- Ids and tokens are checked against `^[A-Za-z0-9_-]{22}$` and `^[A-Za-z0-9_-]{43}$` before any blob call.
- CORS: the allow-list from the chat function. Methods `GET, PUT, DELETE, OPTIONS`. Headers `Authorization, Content-Type, X-Create-Key`.
- Log status codes only. Never log ids, tokens or the create key.

Sketch of the parts that matter:

```ts
import { del, get, put } from '@vercel/blob'

const MAX_BYTES = 2 * 1024 * 1024
const MIN_BYTES = 29 // format byte + 12-byte IV + 16-byte tag
const ID_PATTERN = /^[A-Za-z0-9_-]{22}$/
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/

type Box = 'answers' | 'notes'
type Target = { box: Box; id: string; forId: string | null }

const isBox = (value: string | null): value is Box => value === 'answers' || value === 'notes'
const pathFor = (box: Box, id: string) => `sponsor-link/${box}/${id}`

function readTarget(request: Request): Target | null {
  const params = new URL(request.url, 'https://placeholder.invalid').searchParams
  const box = params.get('box')
  const id = params.get('id')
  if (!isBox(box) || !id || !ID_PATTERN.test(id)) return null
  return { box, id, forId: params.get('for') }
}

async function idForToken(token: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', Buffer.from(token, 'base64url'))
  return Buffer.from(digest).subarray(0, 16).toString('base64url')
}

async function ownsMailbox(request: Request, id: string): Promise<boolean> {
  const token = request.headers.get('authorization')?.replace(/^Bearer /, '') ?? ''
  return TOKEN_PATTERN.test(token) && (await idForToken(token)) === id
}

async function admitted(request: Request, target: Target): Promise<boolean> {
  switch (target.box) {
    case 'answers': {
      const createKey = process.env.SPONSOR_LINK_CREATE_KEY
      return Boolean(createKey) && request.headers.get('x-create-key') === createKey
    }
    case 'notes': {
      if (!target.forId || !ID_PATTERN.test(target.forId)) return false
      const answers = await get(pathFor('answers', target.forId), { access: 'private' })
      await answers?.stream?.cancel()
      return answers !== null
    }
    default: {
      const unreachable: never = target.box
      return unreachable
    }
  }
}

// GET:    get(path, { access: 'private', useCache: false }) -> stream the body, or 404 when null
// PUT:    put(path, body, { access: 'private', allowOverwrite: true,
//                           contentType: 'application/octet-stream', cacheControlMaxAge: 60 })
// DELETE: del(path)
```

## 7. Data shapes

### 7.1 Plaintext

```ts
// Reuses StepAnswer from src/store/types.ts: { questionId, stepNumber, answer, updatedAtISO }
export interface AnswersPayload {
  v: 1
  publishedAtISO: string
  answers: StepAnswer[] // only answers whose text is not blank
}

export interface SponsorNote {
  text: string // '' means deleted
  updatedAtISO: string
}

// Key is `${stepNumber}:${questionId}` for a question, `${stepNumber}:step` for a whole step.
export interface NotesPayload {
  v: 1
  savedAtISO: string
  notes: Record<string, SponsorNote>
}
```

- Question text does not travel. The sponsor page loads `/content/steps/N.json` from its own origin with the existing `loadAllSteps`.
- Current step, answered count and total are worked out on the sponsor's side with the same rule as `Steps.tsx`: the first step where answered is less than total. Count only answers whose `stepNumber` matches and whose `questionId` is in that step's file.
- Last activity is the newest `updatedAtISO` in `answers`.
- Parsed JSON is typed `unknown` and narrowed by `isAnswersPayload` and `isNotesPayload` type guards. No casts.

### 7.2 Sealed format (both mailboxes)

```
byte 0        format version, 0x01
bytes 1..12   IV, 12 fresh random bytes on every seal
bytes 13..    AES-256-GCM ciphertext with its 16-byte tag
```

- Key: the 32 raw bytes, imported with `crypto.subtle.importKey('raw', bytes, 'AES-GCM', false, ['encrypt', 'decrypt'])`.
- Additional authenticated data: the UTF-8 bytes of `rc-sponsor-link|1|answers|<aid>` or `rc-sponsor-link|1|notes|<nid>`. A blob moved to another mailbox or another box fails to decrypt.
- Sent and stored as raw bytes. No base64, no compression.
- Size: Step 1 with 67 answers of about 1,000 characters each is about 75 KB. All 492 questions at that length is about 550 KB. The cap is 2 MB.

`src/lib/sponsor-link/crypto.ts` exports:

```ts
export function randomToken(): string // 32 random bytes as base64url
export function toBase64Url(bytes: Uint8Array<ArrayBuffer>): string // loop-based, no spread
export function fromBase64Url(text: string): Uint8Array<ArrayBuffer>
export async function mailboxId(writeToken: string): Promise<string>
export async function seal(key: string, context: string, plaintext: string): Promise<Uint8Array<ArrayBuffer>>
export type OpenResult = { ok: true; plaintext: string } | { ok: false; reason: 'version' | 'decrypt' }
export async function open(key: string, context: string, sealed: Uint8Array<ArrayBuffer>): Promise<OpenResult>
```

`mailboxId` must give the same result as `idForToken` in the function. Test this first.

### 7.3 Member's device (persisted Zustand store)

```ts
export type PublishError = 'offline' | 'rejected' | 'too-large' | 'server'

export interface SponsorLink {
  writeToken: string
  key: string
  id: string
  createdAtISO: string
  lastPublishedAtISO: string | null
  dirty: boolean // answers changed since the last successful publish
  lastError: PublishError | null
}

// RecoveryData gains:  sponsorLink: SponsorLink | null
// RecoveryActions gain: setSponsorLink(link: SponsorLink | null): void
//                       patchSponsorLink(patch: Partial<SponsorLink>): void
```

`sponsorLink` is not added to `importData`. A new phone means a new pairing. The sponsor's notes are not affected.

### 7.4 Sponsor's device (one `idb-keyval` entry, key `sponsor-view:v1`)

```ts
export interface SponsorDeviceState {
  v: 1
  link: { id: string; key: string } | null
  notesIdentity: { writeToken: string; key: string; backedUp: boolean } | null
  notes: Record<string, SponsorNote>
  notesDirty: boolean
  snapshot: AnswersPayload | null // last good copy, for offline
}
```

### 7.5 Client results and page state

```ts
export type BoxFailure = 'offline' | 'not-found' | 'unauthorized' | 'forbidden' | 'too-large' | 'server'
export type BoxResult<T> = { ok: true; value: T } | { ok: false; reason: BoxFailure }

export type AnswersView =
  | { kind: 'loading' }
  | { kind: 'no-link' }
  | { kind: 'bad-link' }
  | { kind: 'unsupported' }
  | { kind: 'revoked' }
  | { kind: 'locked' }
  | { kind: 'outdated' }
  | { kind: 'error' }
  | { kind: 'offline'; snapshot: AnswersPayload | null }
  | { kind: 'ready'; snapshot: AnswersPayload }
```

The page renders `AnswersView` through one exhaustive switch with a `never` default.

## 8. Member flow

### 8.1 Pair

1. More, then "Sponsor link". Same route as today, `/sponsor-connection`.
2. Not linked: a card that says "Let your sponsor read your step answers. They scan a code with their phone camera. They can read your answers. They cannot change them." One button: "Create sponsor link". If the build has no `VITE_SPONSOR_LINK_CREATE_KEY`, the button is replaced by the "isn't set up" message from section 12.
3. On tap: make `awt` and `ak`, derive `aid`, build the payload, seal it, `PUT` it. The link is saved to the store only after the `PUT` succeeds. So a QR code always points at a mailbox that exists.
4. Linked: the QR code (`QRCodeSVG`, 240 px, level M, black on a white card with a quiet zone), the line "Hold this up for your sponsor to scan with their camera", and "Turn your brightness up if it won't scan."
5. Below the code: "23 answers shared. Last sent today 9:14." Buttons: "Send now" and "Stop sharing".

There is no "copy link" or "share link" button. Sending the link through a messenger would put the key on a server.

### 8.2 Write

Nothing changes in `Steps.tsx` apart from removing `ShareBadge`. `saveStepAnswer` is untouched.

### 8.3 Publish

`src/lib/sponsor-link/publisher.ts` exports `startSponsorLinkPublisher()`. `App` calls it once. It does nothing while `sponsorLink` is null.

- It subscribes to the store. When `stepAnswers` changes and a link exists, it sets `dirty` (once) and schedules a publish.
- Timer rule: publish 20 seconds after the last change, but no sooner than 5 minutes after the last publish.
- Background rule: on `appStateChange` to inactive (from `@capacitor/app`, already installed), publish now if dirty and the last publish was over 60 seconds ago.
- Retry rule: on start after hydration, on `appStateChange` to active, on the browser `online` event, and on "Send now": publish if dirty.
- A publish builds the payload from the current `stepAnswers`, seals with a fresh IV, and `PUT`s with the bearer token and the create key.
- On success: set `lastPublishedAtISO`, clear `lastError`. Clear `dirty` only if `stepAnswers` is still the same object that was sent. Otherwise schedule again.
- On failure: keep `dirty`, set `lastError`. The answers themselves are never touched.

Cost: at most 12 timer publishes an hour of writing, plus one per trip to the background. One hour a day is roughly 500 advanced operations a month against 2,000. If usage runs high, raise the 5-minute gap.

### 8.4 Stop sharing

"Stop sharing" opens a confirm dialog: "Your sponsor's link will stop working. You can make a new one at any time." On confirm, `DELETE` the answers mailbox. Only when that succeeds, set `sponsorLink` to null. If it fails, the link stays and the message in section 12 shows.

`clearAllData` sends the same `DELETE` first, without waiting, so wiping the app does not leave a readable mailbox behind.

### 8.5 Re-pair and new phone

Stop sharing, then create a link again. This makes a new token, id and key. The sponsor scans the new code. His notes stay, because they belong to his notes identity and are keyed by step and question.

## 9. Sponsor flow

### 9.1 First scan

1. He points his phone camera at the QR code and taps the link. His browser opens `/sponsor#1.<aid>.<ak>`.
2. The page reads the fragment and loads its saved state.
3. If the device has no link, it saves this one at once, so a scan made offline is not lost. If the device already has a different link, the new one replaces it only when a fetch shows its mailbox exists; the old cached copy is then dropped and notes are kept. The address is replaced with `/sponsor` using `history.replaceState`.
4. It decrypts, loads the question files, and shows the dashboard.

### 9.2 Dashboard

- Header: "Step work", a Refresh button, and one line: "Private link. Readable only on this phone."
- Summary card: "Working on Step 1". A progress bar with "23 of 67 answered". "Last wrote 2 days ago". "Updated today 9:14". When answered equals total: a "Step 1 complete" badge.
- Two tabs: "Answers" and "My notes (4)".
- Answers tab:
  - A step picker, shown only when more than one step has answers.
  - A note box for the whole step: "Note on Step 1".
  - Questions in file order, under their section headings. Each shows the prompt, the answer with line breaks kept, and the date it was last changed. Unanswered questions show the prompt in muted text with "Not answered yet".
  - Under each question: "Add note". It opens a text box labelled "Only you can see this". A saved note shows in a tinted box under the answer.
- He returns by reopening the tab, a bookmark of `/sponsor`, or his saved sponsor link. The page prompts no "Add to Home Screen", because on an iPhone that may open with empty storage.

### 9.3 Notes review ("My notes" tab)

This is the view for the conversation when the member finishes Step 1.

- One list, in question order, for the chosen step. The step note comes first.
- Each item: question number and prompt, the member's answer cut to three lines (tap to expand), then the note in larger text.
- Notes can be edited here with the same editor as the Answers tab.
- Empty: "No notes yet. Add one under any answer."

### 9.4 Notes: storage, backup and recovery

Writing a note:

1. On the first note, the page makes `nwt` and `nk` and saves them as the notes identity. Nothing is created on the server until the first upload.
2. Each edit goes into the device state straight away (written to IndexedDB 400 ms after the last keystroke). Typing never waits on the network.
3. Upload: 15 seconds after the last edit, and when the page is hidden. Seal the whole notes document with a fresh IV and `PUT` it to `box=notes&id=<nid>&for=<aid>`.
4. The page also calls `navigator.storage.persist()` once, to ask the browser not to evict its storage.

Opening the page with a notes identity:

1. `GET` the notes mailbox.
2. 200: decrypt, then merge with the local notes one key at a time; the newer `updatedAtISO` wins. If the result differs from the server copy, upload it.
3. 404: nothing on the server yet. Upload the local notes if there are any.

Backup. After the first note, a banner stays until he acts: "Back up your notes. Save your sponsor link somewhere only you can see, such as your password manager. Without it, clearing this browser loses your notes." The button "Save my sponsor link" builds the five-part link and passes it to `navigator.share`, or copies it if sharing is not available. Then `backedUp` is set. A second line says: "This link is for you only. Do not send it to your sponsee."

Recovery paths:

| Situation | What happens | Notes |
|---|---|---|
| Browser cleared, sponsor link saved | He opens the sponsor link. The page restores the notes identity, fetches and decrypts the notes. | Full recovery. |
| New phone, sponsor link saved | Same. | Full recovery. |
| Two devices | Both hold the same identity. Notes merge by newest edit on open. | Works. |
| Browser cleared, only the QR link | He scans the QR again. Answers return. The page has no notes identity, so it cannot find or read the old notes mailbox. It shows the "notes key missing" card. He taps "Start writing". | Old notes are lost. The old mailbox stays on the server as unreadable bytes. |
| Member re-pairs | He scans the new QR. The answers link is replaced. Notes identity and notes stay. `backedUp` is reset, so the banner asks him to save the link again. | No loss. |
| Old sponsor link opened after a re-pair | The notes identity is restored. The old answers link is not adopted, because its mailbox is gone. If the device has no working link, the "link no longer works" screen shows. | Scan the new QR. |
| Notes on the server will not decrypt | Local notes are kept. The page offers "Start notes afresh". | See below. |

"Start notes afresh" is also in the page menu. It makes a new `nwt` and `nk`, keeps whatever notes are on the device, uploads them to the new mailbox, deletes the old mailbox if the old token is still held, and resets `backedUp`.

What the member can and cannot do:

- He can show the QR code again at any time. That restores the sponsor's view of the answers. It cannot restore notes.
- His app never asks for the notes mailbox and holds neither `nid` nor `nk`.
- As the owner of the Vercel project he can see that a notes blob exists, its size and when it changed, and he can delete it. He cannot read it.
- He must never be given the sponsor link. It contains `nk`.

## 10. Revoke and unpair

| Action | Who | Effect |
|---|---|---|
| Stop sharing | Member | Deletes the answers mailbox. The sponsor's page shows "This link no longer works" on its next fetch and drops its cached copy. Notes stay on the sponsor's phone. Notes uploads are refused from then on (the admission check fails) until a new link is scanned. |
| Delete my notes and forget this link | Sponsor (page menu, with a confirm) | Deletes the notes mailbox with `nwt`, then clears the device state. The page shows "No sponsor link on this phone". |
| Start notes afresh | Sponsor | New notes mailbox. Old one deleted if possible. |
| Clear all data | Member (Settings) | Also deletes the answers mailbox. |

Honest limit: revoking stops future reads. It cannot unsee what the sponsor has already read.

Leftover blobs (a stranded notes mailbox, or a mailbox whose delete failed) are a few hundred kilobytes at most. There is no expiry job. The owner can delete the `sponsor-link/` folder contents in the Vercel dashboard.

## 11. Files

### Add

| File | Purpose |
|---|---|
| `vercel.json` | `{ "$schema": "https://openapi.vercel.sh/vercel.json", "rewrites": [{ "source": "/sponsor", "destination": "/index.html" }] }` |
| `api/sponsor-link.ts` | The function in section 6. |
| `src/lib/sponsor-link/crypto.ts` | Section 7.2. |
| `src/lib/sponsor-link/protocol.ts` | Payload types and guards, link build and parse, and the three calls `getBox`, `putBox`, `deleteBox` returning `BoxResult`. |
| `src/lib/sponsor-link/publisher.ts` | Member-side publish, section 8.3. |
| `src/lib/sponsor-link/sponsor-device.ts` | Load and save `SponsorDeviceState`, notes merge, notes upload. |
| `src/pages/SponsorView.tsx` | The sponsor page and its state switch. |
| `src/components/sponsor-view/SummaryCard.tsx`, `QuestionList.tsx`, `NoteEditor.tsx`, `NotesReview.tsx`, `StatusScreen.tsx` | Parts of the sponsor page. |

### Change

| File | Change |
|---|---|
| `package.json` | Add `qrcode.react` and `@vercel/blob`. |
| `src/App.tsx` | Lazy-import `SponsorView`. At the top of `AppRouter`, `const [isSponsorRoute] = useRoute('/sponsor')`; when true, return the sponsor page in `Suspense` before the hydration and onboarding checks, with no `BottomNav`. Call `startSponsorLinkPublisher()` in an effect. Do not render `CommandPalette` on the sponsor route. |
| `src/pages/SponsorConnection.tsx` | Replace the body with the member's pairing page (section 8). |
| `src/components/ai-sponsor/api.ts` | Export `API_BASE` so the sponsor-link client uses the same origin rule. |
| `src/store/state.ts`, `src/store/types.ts` | Add `SponsorLink`, `sponsorLink`, `setSponsorLink`, `patchSponsorLink`. Remove the fake sponsor types, fields and actions. `STORE_VERSION` becomes 11. |
| `src/store/slices/connection.ts` | Remove the sponsor actions (from `generateSponsorCode` to `sendSummaryToSponsor`). Add the two new actions. Keep the scene actions. |
| `src/store/migrations.ts` | Migration 11: set `sponsorLink` to null; delete `sponsorRelationships`, `sharedItems`, `sponsorMessages`, `sponsorSummaries`. Declare those four as optional `unknown` fields on `PersistedRecoveryState` so `delete` type-checks without a cast. |
| `src/store/slices/account.ts` | Remove the four fake fields from `importData`. `clearAllData` sends the mailbox delete first. |
| `src/pages/Steps.tsx`, `src/pages/Home.tsx`, `src/components/journal/JournalEntryCard.tsx` | Remove `ShareBadge`. |
| `src/pages/More.tsx`, `src/components/layout/CommandPalette.tsx` | Rename the entry to "Sponsor link", description "Let your sponsor read your step work". |

### Delete

`src/components/sponsor-connection/ConnectionPanel.tsx`, `MessageThread.tsx`, `SponsorDashboard.tsx`, `message-crypto.ts`, and `src/components/share-badge/`.

### Owner's manual steps

1. Vercel dashboard, the project, Storage, Create, Blob. Set access to **Private**. Pick the region nearest the two users. Connect it to the project for all environments. Check that `BLOB_STORE_ID` now appears under Environment Variables. Do not tick "add a read-write token".
2. Settings, Environment Variables: add `SPONSOR_LINK_CREATE_KEY` with a long random value, for Production.
3. Put the same value in the local `.env.local` as `VITE_SPONSOR_LINK_CREATE_KEY`. **Do not add the `VITE_` variable in Vercel.** Vite would bake it into the public web bundle.
4. Deploy the web build to production. Environment variables only apply to new deployments.
5. Check `https://recovery-companion-app-omega.vercel.app/sponsor` returns the app, not a 404.
6. Build and install the APK from the same machine, so it carries the create key.
7. After the first week, open the project's usage page and read the Blob operation counts. Keep dashboard browsing of the store to a minimum; it counts as operations.

Local development: `vercel env pull`, then `vercel dev` for the function. The store is shared between preview and production.

## 12. Unhappy states and their messages

### Sponsor's page

| State | When | On screen |
|---|---|---|
| No link | No fragment and nothing saved | "No sponsor link on this phone. Ask your sponsee to open Sponsor link in their app, then scan the code with your camera. If you saved your own sponsor link, open that." |
| Bad link | Fragment does not parse | "This link is incomplete. Scan the code again. If it was copied or typed, part of it was lost." |
| Revoked | Answers `GET` returns 404 | "This link no longer works. Your sponsee has stopped sharing or made a new link. Ask them to show you a new code. Your notes are still on this phone." The "My notes" tab stays usable. |
| Decryption failure | Answers will not open | "These answers can't be unlocked. The link on this phone doesn't match what was shared. Scan your sponsee's code again." |
| No data yet | Opened fine, zero answers | "You're linked. Nothing has been written yet. Answers will show here as your sponsee writes them." |
| Offline, saved copy | Network error, snapshot saved | Banner: "You're offline. Showing the copy from 9 December, 9:14." Button: "Try again". Notes still work. |
| Offline, no copy | Network error, nothing saved | "You're offline. Connect to the internet and try again." |
| Server trouble | 429 or 5xx | "Couldn't load right now. Try again in a minute." The saved copy shows if there is one. |
| In-app browser | User agent matches a known in-app browser | Banner: "This page is open inside another app. Notes written here may not be kept. Tap the menu and choose 'Open in browser'." The fragment is left in the address in this case, so the real browser gets the whole link. |
| Notes key missing | Link present, no notes identity | Card in the notes area: "No notes on this phone. If you wrote notes before, open your saved sponsor link to bring them back. If not, just start writing." Button: "Start writing". |
| Notes will not unlock | Notes mailbox fails to decrypt | "Your saved notes can't be unlocked with the key on this phone. The notes on this phone are safe." Button: "Start notes afresh". |
| Notes not uploaded | Notes `PUT` fails offline or with 5xx | Small line under the editor: "Saved on this phone. Not backed up yet." Retries on the next edit, on return to the tab, and on `online`. |
| Notes refused | Notes `PUT` returns 403 | "Saved on this phone only. Sharing has stopped, so notes can't be backed up until you scan a new code." |
| Not backed up | A note exists and `backedUp` is false | The backup banner from section 9.4. |
| Out of date | Format byte or `v` is higher than the page knows | "This page is out of date. Refresh it. If that doesn't help, tell your sponsee." |
| No storage | IndexedDB fails (private tab) | Banner: "This is a private tab. The link and your notes will be gone when you close it. Open the link in a normal tab." The page still works for this visit. |
| Old browser | `crypto.subtle` is missing | "This browser can't open the link safely. Try Safari or Chrome." |

### Member's page

| State | When | On screen |
|---|---|---|
| Offline at create | First `PUT` fails with a network error | "You're offline. Connect to the internet to create the link." No link is saved. |
| Not set up | The build has no create key, or the first `PUT` returns 403 | "Sponsor link isn't set up in this build." |
| Not sent | Publish failed, will retry | "Not sent yet. It will send when you're back online." Button: "Send now". |
| Too large | 413 | "Your answers are too big to share (over 2 MB). Tell the developer." |
| Server trouble | 429 or 5xx | "Couldn't send right now. It will try again." |
| Stop failed | `DELETE` fails | "Couldn't reach the server, so sharing is still on. Try again when you're online." |

## 13. Threat model

| Threat | What the attacker gets | Defence | What remains |
|---|---|---|---|
| Pair link leaks (photo of the QR, shoulder-surfing, the sponsor's unlocked phone) | Read access to all shared answers, now and later | Shown only in person. No copy or share button. The fragment is removed from the address after first load. | Until the member taps "Stop sharing" and re-pairs. He must do this if he suspects a leak. |
| Sponsor link leaks | Answers and notes; the power to overwrite or delete the notes | It is made only when the sponsor asks, goes only where he puts it, and is labelled as for him alone | Sponsor taps "Start notes afresh" (new notes key), and asks the member to re-pair. |
| Hostile or breached host (Vercel, or anyone with the dashboard) | Ciphertext, blob sizes, write times, ids, IP addresses, and which notes mailbox goes with which answers mailbox | Keys exist only on the two phones and in the fragment. The function never receives them. | Metadata: when the member writes, roughly how much, and when the sponsor takes notes. |
| Host serves changed page code | Everything, since the page handles the keys | None in this design | True of any web page that decrypts. The sponsor trusts the deployed build. |
| Tampering with a blob | Nothing readable | AES-GCM rejects any change. The context string rejects a blob moved between mailboxes or boxes. The page shows "can't be unlocked". | The host can put back an older genuine snapshot, or delete a blob. The "Updated" time on the page shows staleness. |
| Stranger guesses an id | Nothing | Ids are 128 random-looking bits. A read also needs the key. | |
| Stranger floods the endpoint | Could use up the free operations and stop Blob for up to 30 days | Creating an answers mailbox needs the create key. Writing a notes mailbox needs a live answers id. Size cap. Per-IP limit. | Read floods on made-up ids still cost simple operations (10,000 a month). The create key is in the owner's APK, so it keeps out drive-by scripts, not a determined person holding that APK. |
| Sponsor tries to change or delete answers | Nothing | A write needs `awt`. The sponsor has `aid`, and a hash cannot be reversed. | |
| Member tries to read the notes through the app | Nothing | The app holds no `nid`, `nwt` or `nk` and never calls `box=notes` | |
| Member tries to read the notes as project owner | Ciphertext, size and timing of the notes blob. He can delete it. | `nk` never leaves the sponsor's browser except inside the sponsor link | He could ship a sponsor page that leaks `nk`. This is a trust limit of a two-person app where one person is the developer. It is stated, not solved. |
| Member is handed the sponsor link | The notes | The page warns against it | Human error. |
| Sponsor's phone is taken | Answers and notes, if the phone is unlocked | Phone lock | Keys are stored as plain values in IndexedDB so the sponsor link can be rebuilt. |

## 14. Build checklist

Each item leaves the app working.

1. **Thin slice, end to end.**
   - Create the private Blob store, set the two env values, add the two dependencies.
   - `vercel.json`.
   - `api/sponsor-link.ts` with `GET`, `PUT`, `OPTIONS` and the answers admission check.
   - `crypto.ts` and `protocol.ts`. Check that `mailboxId` matches the function's `idForToken`.
   - Member page: "Create sponsor link", first publish, QR code, "Send now".
   - `App.tsx`: the `/sponsor` route ahead of the gates.
   - `SponsorView.tsx`: parse the fragment, fetch, decrypt, list answers as plain text.
   - Deploy. Scan the code with a real phone. Answers appear. This is a working link.
2. Automatic publish with the dirty flag, timers, background and retry rules.
3. Sponsor dashboard: summary card, sections, both timestamps, step picker, saved copy for offline, fragment removal, refresh on return.
4. Notes on the device: editor per question and per step, saved in `SponsorDeviceState`.
5. Notes mailbox: `box=notes` with its admission check, upload, fetch and merge.
6. "My notes" review tab.
7. Backup banner, "Save my sponsor link", five-part link handling, "Start notes afresh", notes-key-missing card.
8. Revoke and unpair: `DELETE` in the function, "Stop sharing", "Delete my notes and forget this link", `clearAllData`.
9. Every state in section 12, with its text.
10. Remove the fake feature: files, store fields and actions, `ShareBadge`, migration 11, menu labels.
11. Test on real phones: Android Chrome and iPhone Safari as sponsor; flight mode on each side; cleared browser with and without the sponsor link; re-pair; a stale sponsor link.
12. Outside this feature, before Step 2: fix the `stepAnswers` key collision from section 3.

## 15. Self-check

**Q1. Can the sponsor, or anyone with the QR link, change or delete the member's answers?**
No. `PUT` and `DELETE` need a token whose hash is the id. The link carries the id and the read key only. `PUT` on answers also needs the create key.

**Q2. Does anything the member holds decrypt the notes?**
No. Walking through every value on the member's side: `awt`, `aid`, `ak`, the create key. None is `nk`. The check did show one gap: the sponsor link holds `nk`, and a helpful sponsor might send it to his sponsee. Fix made: the warning line next to "Save my sponsor link", and a row in the threat table.

**Q3. Will normal use stay inside 2,000 advanced operations a month?**
The first draft uploaded 5 seconds after each pause in typing, and uploaded notes on every blur. A thoughtful hour of writing could be 180 uploads. Fix made: 20-second debounce with a 5-minute floor, a 60-second floor on background publishes, and notes upload on a 15-second debounce and page hide only. Estimate now: about 500 a month for an hour of writing a day. The same check is why uploads need admission at all: an open `PUT` could be drained by anyone in a minute.

**Q4. Does a re-pair or a cleared browser ever lose or cross-wire notes?**
Re-pair: no; the notes identity is separate. Cleared browser with the sponsor link: no. Cleared browser without it: yes, by design, with a clear path forward. The check found one bug: a sponsor link saved before a re-pair carries the old answers id, and opening it later would have replaced the working link with a dead one. Fix made: an incoming answers link is adopted only if its mailbox exists, and `backedUp` resets after a re-pair so he saves a current link.

**Q5. Does the sponsor see the latest upload straight away?**
Yes, as far as the docs go. The function reads with `useCache: false`, which the Blob docs say returns the latest write. The response is `no-store`. There is no service worker on the web build (`/sw.js` is a 404).

**Q6. Does anything depend on question ids being unique?**
This check found the store defect in section 3. In this design: no. Counts filter by `stepNumber`, and note keys include the step.

## 16. Changes from proposal A3, and why

| A3 as written | This design | Why |
|---|---|---|
| "A blob or key-value store", unnamed | Vercel Blob, private store | Judge feedback. Same vendor and project. Private reads and consistent reads are documented. The key-value option (Upstash) deletes idle free databases. |
| Version counter and 30-second polling | Removed | Judge feedback. Nothing fails without them. |
| Token hash recorded on first write | Id is the hash of the token; nothing recorded | No stored state, no first-write race, no read before each write. |
| Notes mailbox addressed by the pairing id | Notes id made by the sponsor's browser | Judge feedback. Notes survive a re-pair. |
| Notes key and token made on first open | Made on the first note | No empty mailboxes. Gives the "notes key missing" state a clear meaning. |
| Recovery link offered once | Banner stays until used; resets after a re-pair or a fresh start | Recovery is the whole point of this approach. |
| No answer for a sponsor without the link | "Start writing" and "Start notes afresh" paths | Judge feedback. |
| Compression with `CompressionStream` | None | Payload is well under the cap. One less part. |
| Open creation of mailboxes, with a rate limit | Create key for answers, live answers id for notes | The 30-day lockout on the free plan makes open writes too risky. |
| Dynamic route `api/sponsor-link/<id>` | Query parameters on one file | Avoids relying on dynamic segments outside a framework. |
| Adapt `message-crypto.ts` | New small helper; old file deleted | Section 4, last row. |
| Notes keyed by `questionId` | Keyed by step and question | Question ids repeat across steps. |
| "Add to Home Screen" hint (from A1) | Not offered | It may open with separate, empty storage on an iPhone. |
| From B3: local-first notes, last write wins | Kept, with a per-note merge on open | Two devices do not wipe each other. |
| From B3: sponsor URL rewritten to hold all secrets | Not done; secrets live in IndexedDB and the address is cleaned | Keeps keys out of history and the address bar. |

## 17. Still marked "verify"

Service and platform:

1. Vercel Blob never deletes or pauses an idle store on the Hobby plan. The docs are silent.
2. The Hobby plan's terms and function quota allow this use.
3. Whether a `get()` that finds nothing, and every `useCache: false` read, counts as a simple operation.
4. `get`, `put` and `del` by pathname with OIDC work from a plain `api/` function in a Vite project. The docs' examples are mostly Next.js.
5. `request.url` is absolute in this handler style. The sketch parses it either way.
6. A rewrite with the narrow source `/sponsor` behaves like the documented catch-all rewrite.
7. Which Blob region is nearest, and that it can be chosen on Hobby.
8. Mailbox ids in the query string appear in Vercel request logs, and for how long.

Member's phone:

9. `appStateChange` fires in the Capacitor 9 Android app when it goes to the background, and a `fetch` started then completes.
10. The Android WebView origin is `https://localhost`. The chat function's allow-list assumes so.

Sponsor's phone:

11. Whether the sponsor uses an iPhone or Android. Not known.
12. The stock camera opens the link in the default browser with the fragment intact, on both platforms.
13. iPhone Safari may clear site storage after 7 days without a visit, and whether `navigator.storage.persist()` prevents it.
14. A page added to the iPhone Home Screen gets storage separate from Safari.
15. `navigator.share({ url })` passes the fragment through to the chosen app.
16. `history.replaceState` removes the fragment from browser history and history sync.
17. The user-agent test for in-app browsers catches the common ones.

Estimates:

18. Payload sizes (75 KB for Step 1, 550 KB for all steps) against real answers.
19. About 500 advanced operations a month. Check the usage page after the first week.
