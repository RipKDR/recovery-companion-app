# Sponsor link MVP: design B (no server, encrypted hand-over)

Date: 2026-12-12. Based on proposal C3 in `.specs/research/sponsor-link-2026-12-12.proposals.c.md`, with details merged from A4 and B4.

This is a design only. No code has been written.

Claims marked **(verify)** are about third-party apps, browsers or phones and were not tested. They are collected in section 14. Repo facts were read from the files named. Two facts were checked today: `qrcode.react` 4.2.0 lists React 19 as a supported peer (npm registry), and the installed `@capacitor/share` Android source rejects with `"Share canceled"` when the share sheet is dismissed.

## 1. Summary

- The member's app makes a random key and shows it as a QR code. The sponsor scans it once with his camera. His browser keeps the key.
- When the member taps **Send update**, the app encrypts all his answers into one self-contained update and opens the Android share sheet. He sends it in the chat he already has with his sponsor.
- The update is a link. The encrypted answers ride in the link's fragment, so they are never sent to the web server. If the update is too long for a message, the app sends the same text as a small file instead.
- The sponsor taps the link. The page decrypts it and shows current step, answered out of total, last activity, the answers, and a large "As of" time.
- Notes live only in the sponsor's browser. He can back them up to a file and restore them.
- There is no server-side storage, no function, no database, no account. The only hosting is the static site that already exists.

## 2. What the proposal decided, and what it left open

**Core insight.** The two phones already share a private channel: the chat the two men use. The app only has to make the content unreadable to that channel. Then nothing needs to be built, hosted or kept alive in the middle.

**Already decided by C3, kept here.**

- No backend. The QR's only job is to put the key into the sponsor's browser.
- The member decides when to send. Each send is the whole snapshot, so there is no sync state.
- The sponsor page caches the latest snapshot and always shows "as of".
- Notes are local to the sponsor's browser, with a file backup.

**Gaps this document fills.**

| Gap | Section |
|---|---|
| Sending depends on memory | 5.3, 5.4 |
| The sponsor's receive path was untested and file-only | 4, 6.2 |
| "As of" prominence | 6.3 |
| Storage loss on the sponsor's phone, notes review | 6.5, 6.6, 9 |
| Revoke | 8 |
| Fake feature removal | 10.3 |
| `vercel.json`, route outside the onboarding gate | 10.1 |
| Unhappy states | 7 |
| Crypto helper: reuse or replace | 3.1 |

## 3. Formats

### 3.1 Key and crypto

- Key: 32 random bytes from `crypto.getRandomValues`. Written as base64url without padding: 43 characters.
- Cipher: AES-GCM, 256-bit key, imported directly with `crypto.subtle.importKey('raw', keyBytes, 'AES-GCM', false, ['encrypt', 'decrypt'])`.
- IV: 12 fresh random bytes for every update.
- Key id (`kid`): the first 4 bytes of SHA-256 over the UTF-8 text `rc-sponsor-link-kid-v1` followed by the key bytes. It is sent in clear. It lets the page tell "this update is for a different link" from "this update is damaged". Four bytes of a hash of a 256-bit key reveal nothing useful.
- Additional authenticated data: the 5 header bytes (version and `kid`), so the header cannot be altered.

**Decision: do not reuse `src/components/sponsor-connection/message-crypto.ts`. Delete it.** Reasons:

1. PBKDF2 exists to stretch weak secrets such as passphrases. The key here is already 256 random bits. Stretching it adds 100,000 hash rounds per operation and no security.
2. The helper reads and writes its secret and salt in `localStorage` under a relationship id. That storage model is the fake feature. Here the key lives in the member's persisted store and in the sponsor's IndexedDB.
3. It returns ciphertext and nonce as two separate base64 strings. This design needs one compact byte envelope.
4. Its base64 helper spreads the byte array into `String.fromCharCode(...bytes)`, which can overflow the stack on a 100 KB payload. The loop version in `src/lib/export.ts` is the safe pattern.

The replacement is about 50 lines of WebCrypto in one new file. `encryptData` and `decryptData` in `src/lib/export.ts` stay as they are; they serve the passphrase backup and are the right tool there.

### 3.2 Pairing URL (the QR code)

```
https://recovery-companion-app-omega.vercel.app/sponsor#k=<43 base64url characters>
```

- 101 characters. That fits a version 6 QR code (41 by 41 modules) at error correction level M. It scans quickly from a phone screen.
- The fragment is not sent in the HTTP request. Vercel sees `GET /sponsor` and nothing else.
- The origin comes from one new constant: on the native app it is the deployed origin already hard-coded in `src/components/ai-sponsor/api.ts` (overridable with the existing `VITE_API_BASE`); on the web build it is `window.location.origin`.
- The pairing URL is never offered through the share sheet. Sending it through a messenger would put the key through a server. It is shown as a QR only, in person.

### 3.3 Update envelope

Bytes:

| Offset | Length | Content |
|---|---|---|
| 0 | 1 | Format version, `0x01` |
| 1 | 4 | `kid` |
| 5 | 12 | IV |
| 17 | rest | AES-GCM ciphertext and 16-byte tag |

The plaintext is `deflate-raw(UTF-8(JSON.stringify(snapshot)))`, using the platform `CompressionStream`. No library.

Text form, used everywhere:

```
https://recovery-companion-app-omega.vercel.app/sponsor#u=<base64url of the envelope>
```

The same string is used three ways: as a tappable link in a message, as text to copy and paste, and as the content of a `.txt` file. The sponsor page has one decoder for all three.

Message text handed to the share sheet:

```
Step work update, 12 Dec 9:14 pm. Tap to open:
https://recovery-companion-app-omega.vercel.app/sponsor#u=AbCd...
```

File form: the same text in a file named `step-work-2026-12-12-2114.txt`, type `text/plain`. A `.txt` file is used because every messenger and mail app accepts and stores it. Unknown extensions are sometimes blocked or renamed.

### 3.4 Snapshot (the decrypted content)

```ts
// src/lib/sponsor-link/snapshot.ts
import type { StepAnswer } from '@/store/types'

export interface StepProgress {
  step: number
  answered: number
  total: number
}

export interface Snapshot {
  v: 1
  madeAtISO: string            // when the member tapped Send. This is the "as of" time.
  memberName: string           // profile.name
  currentStep: number          // first step with answered < total; same rule as Steps.tsx
  lastActivityISO: string | null  // newest updatedAtISO among the answers
  progress: StepProgress[]     // all 12 steps, counted on the member's phone
  answers: StepAnswer[]        // every non-empty answer, existing shape
}
```

- The existing `StepAnswer` shape is reused unchanged: `questionId`, `stepNumber`, `answer`, `updatedAtISO`.
- Question text is not included. The sponsor page loads `/content/steps/N.json` from the same origin with the existing `loadStepContent` and `isStepData`.
- `progress` is computed on the member's phone so the numbers are his truth even if the sponsor's copy of the questions differs.
- `isSnapshot(value: unknown): value is Snapshot` is a hand-written guard in the same file, in the style of `isStepData`. `JSON.parse` output is assigned to `unknown` and only used after the guard passes.

### 3.5 Member-side state

```ts
// added to src/store/types.ts
export interface SponsorLink {
  key: string              // base64url, 43 characters
  createdAtISO: ISODateString
  lastSentAtISO?: ISODateString   // madeAtISO of the last update handed to the share sheet
}
```

`RecoveryData` gains `sponsorLink: SponsorLink | undefined`, with `sponsorLink: undefined` in `initialRecoveryData` so "Reset data" clears it.

Three new actions:

```ts
createSponsorLink: () => void                    // makes the key if none exists
markSponsorUpdateSent: (madeAtISO: string) => void
removeSponsorLink: () => void
```

`exportData` returns the whole store, so the link key is already in the member's backup file. `importData` gains one line: `sponsorLink: data.sponsorLink ?? state.sponsorLink`. Restoring a backup on a new phone keeps the same key, so the sponsor notices nothing.

### 3.6 Sponsor-side state

Four `idb-keyval` keys in the default store. The names cannot collide with the app's own `recovery-companion-storage` key on the same origin.

| Key | Value |
|---|---|
| `sponsor:key` | `string`, the 43-character key |
| `sponsor:snapshot` | `Snapshot`, the latest one |
| `sponsor:notes` | `Record<string, SponsorNote>` |
| `sponsor:meta` | `SponsorMeta` |

```ts
// src/lib/sponsor-link/sponsor-store.ts
export interface SponsorNote {
  text: string
  updatedAtISO: string
}

export interface SponsorMeta {
  previousMadeAtISO?: string     // "as of" of the snapshot that was replaced; drives the "New" badge
  notesBackedUpAtISO?: string
}
```

Note keys: `"1"` for a note on Step 1, `"1:q12"` for a note on Step 1 question q12. Notes are not tied to the link key. A new pairing keeps them.

Every read uses `get<unknown>(key)` followed by a type guard. No casts.

Notes backup file, `sponsor-notes-2026-12-12.json`:

```json
{ "type": "recovery-companion-sponsor-notes", "v": 1, "exportedAtISO": "...", "notes": { "1": { "text": "...", "updatedAtISO": "..." }, "1:q12": { "text": "...", "updatedAtISO": "..." } } }
```

### 3.7 Result types

These drive the messages in section 7. Every `switch` over them ends with a `never` check.

```ts
export type OpenResult =
  | { kind: 'ok'; snapshot: Snapshot }
  | { kind: 'not-an-update' }
  | { kind: 'newer-version' }
  | { kind: 'other-link' }
  | { kind: 'damaged' }

export type ApplyResult = 'applied' | 'same' | 'older'

export type SendResult = 'shared' | 'cancelled' | 'copied' | 'failed'

export type SponsorViewState =
  | { kind: 'loading' }
  | { kind: 'unsupported' }
  | { kind: 'bad-pairing-link' }
  | { kind: 'unlinked'; cameWithUpdate: boolean }
  | { kind: 'waiting' }
  | { kind: 'ready'; snapshot: Snapshot }
```

## 4. Can the answers travel in a link? Size arithmetic

Yes for a typical Step 1. Not for a very long one. So the link is the normal path and the file is the automatic overflow.

**Formula.** `P` is the snapshot JSON in bytes. Each answer costs its text plus about 82 bytes of JSON; the summary costs about 250 bytes. Compressed size is `0.40 × P`, an assumed ratio for English prose **(verify by measuring real answers)**. The envelope adds 33 bytes. Base64url multiplies by 4/3. The URL prefix is 58 characters.

```
link length = 58 + ceil((0.40 × P + 33) × 4 / 3)
```

| Case | P | Encrypted | Link length |
|---|---|---|---|
| 10 answers of 600 characters | 7.0 KB | 2.8 KB | 3,840 |
| 67 answers of 300 characters | 25.8 KB | 10.4 KB | 13,890 |
| 67 answers of 800 characters (typical) | 59.3 KB | 23.8 KB | 31,750 |
| 67 answers of 1,500 characters | 106.2 KB | 42.5 KB | 56,770 |
| 67 answers of 2,500 characters | 173.2 KB | 69.3 KB | 92,500 |
| 67 answers of 800 characters, no compression | 59.3 KB | 59.4 KB | 79,170 |

**Limits that matter.**

| Carrier | Limit | Effect |
|---|---|---|
| QR code | 2,953 bytes at best, about 1 KB in practice | Key only. Never the answers. |
| SMS | 160 characters per part | Not usable for updates. See 6.2. |
| WhatsApp message | 65,536 characters **(verify)** | Sets the cut-over. |
| Chrome URL | 2 MB (Chromium's documented cap) | No issue. |
| Safari URL | No documented cap; tens of thousands of characters reported to work **(verify)** | Test on the sponsor's iPhone if he has one. |
| Android share intent | About 1 MB for the whole transaction; a 60,000-character string is 120 KB in memory **(verify)** | No issue expected. |

**Decision.** One constant, `TEXT_MAX = 60_000` characters for the whole message. At or under it, the update is shared as text. Over it, the same text is shared as a `.txt` file. With compression, a full Step 1 stays a link until answers average about 1,580 characters (roughly 270 words) across all 67 questions. Without compression a typical Step 1 would already be over the limit, which is why compression is in.

Whether WhatsApp makes a link of 30,000 characters tappable is unknown **(verify)**. This does not block the design: if the link is not tappable, the sponsor copies the message and pastes it into the page (6.2). The first real test (checklist item 2) settles which path the two men use. `TEXT_MAX` can be lowered after that test with a one-line change.

**Why not send only the changes?** Smaller links, but the sponsor would then need every update in order, and a missed one would leave silent gaps. With whole snapshots, the latest message alone is always enough. That property is worth more than short links.

## 5. Member flow

### 5.1 Pair (once, in person)

1. More, then **Sponsor**. The page is the rewritten `src/pages/SponsorConnection.tsx` at the existing `/sponsor-connection` path.
2. Unlinked state. Text: "Show your sponsor a QR code. He scans it with his phone camera. After that, you choose when to send him your step work. Your answers are locked on this phone before they leave it. Only his phone can open them." Button: **Create QR code**.
3. The app calls `createSponsorLink()` and shows the QR with the line "Ask your sponsor to point his phone camera at this, then tap the link that appears."
4. The sponsor scans. His page says "Linked" (6.1).
5. The member taps **Done**. The page now shows the linked state: status line, **Send update**, **Send as file instead**, **Show QR code again**, **Unlink sponsor**.

The same QR can be shown again at any time. The key does not change until the member unlinks.

### 5.2 Send an update

1. The member taps **Send update** (on the Sponsor page, or on the bar described in 5.3).
2. The app loads the question counts with the existing `loadAllSteps()`, builds the snapshot, compresses, encrypts, and builds the message. This takes well under a second.
3. If the message is at most `TEXT_MAX` characters, the app calls `Share.share({ text, dialogTitle: 'Send update to your sponsor' })`.
4. Otherwise it writes the `.txt` file to `Directory.Cache` with `Filesystem.writeFile` and calls `Share.share({ title, url: uri, dialogTitle })`. This is the pattern `shareFileNatively` in `src/lib/export.ts` already uses. A toast says "This update is too long for a message, so it is going as a file."
5. The Android share sheet opens. He picks the chat with his sponsor and presses send in that app.
6. When `Share.share` resolves, the app calls `markSponsorUpdateSent(snapshot.madeAtISO)` and shows the toast "Update handed to your messaging app."
7. If `Share.share` rejects with "Share canceled", nothing is recorded and nothing is shown.

**Send as file instead** runs the same steps but always takes step 4. It is there for email and for any chat app that mangles long messages.

On the web build (used for development; the member's real device is the Android app), `Share.share` uses the browser's share feature. If that is missing, the app copies the message to the clipboard and shows "Copied. Paste it into a message to your sponsor."

### 5.3 Making sending close to effortless

One small component, `SendUpdateBar`, is the whole mechanism. It reads two things from the store: the link, and the count of answers with `updatedAtISO` later than `lastSentAtISO`. It renders nothing when there is no link.

| Where | What it shows |
|---|---|
| Step detail (while answering), above the question card | When there are unsent answers: "3 answers not sent to your sponsor" and a **Send update** button. One tap opens the share sheet. |
| Step list | The same bar. When nothing is unsent: "Sponsor is up to date. Last sent today, 9:14 pm." |
| Home | The same bar, only when there are unsent answers. This catches the case where he closed the app without sending. |
| Sponsor page | Status line: "Last sent: today, 9:14 pm. 3 answers changed since." or "Not sent yet." |

Two prompts, both a small dialog with **Send update** and **Not now**:

- **Section finished.** When he moves off a question (Next, Previous or Back) and every question in that question's section is now answered and at least one of them is unsent: "You have finished Powerlessness. Send it to your sponsor?" Step 1 has 9 sections, so this fires at most 9 times over the step. The last one is the "Step 1 finished" moment.
- **Leaving the step.** When he taps the back arrow in the step detail with unsent answers: "Send today's work to your sponsor?"

After **Not now**, neither prompt appears again until another answer changes.

Tap count for a normal send, after the first time: **Send update**, the sponsor's chat in the share sheet, the send arrow in the chat app. Android usually lists a recently used chat at the top of the share sheet **(verify)**.

### 5.4 What remains manual, stated plainly

- The app cannot send by itself. There is no server to send to. Every update needs the member to tap Send and then press send in his chat app.
- If he ignores the bar and both prompts, the sponsor's view stays as it was. The sponsor cannot pull.
- "Last sent" means "handed to the share sheet". The app cannot know that he pressed send in the chat app, or that the message arrived. If he backs out of the chat app, the status is wrong until he sends again. **Send update** is always available, so the fix is one tap.
- The sponsor has to open the message. Until he does, his page shows the older "as of".

This is a deliberate hand-over, made cheap. It is not sync.

## 6. Sponsor flow

### 6.1 Pair

1. He points his stock camera at the QR and taps the link banner. It opens in his default browser: Safari on iPhone, usually Chrome on Android.
2. The page reads `k` from the fragment, checks it is 43 base64url characters that decode to 32 bytes, saves it under `sponsor:key`, then removes the fragment with `history.replaceState(null, '', '/sponsor')`. The key is then not in the address bar, the history or any bookmark.
3. The page shows: "Linked. When your sponsee sends you an update, tap the link in his message and his step work will open here. Updates only open in this browser on this phone."
4. If a different key is already stored, the page asks first: "Link to this new QR code? Your notes are kept." **Link** or **Cancel**.

Nothing else is needed. He does not need to bookmark the page, because every update message opens it. A bookmark is still useful for reading his notes later; the page suggests it once.

### 6.2 Receive an update: exact paths

The page takes an update three ways. All three feed the same decoder.

- **Tap**: the page opens with `#u=...`. It also listens for `hashchange`, because a browser may reuse an open tab and only change the fragment.
- **Paste**: menu, **Paste update**, a text box. Pasting anything that contains an update opens it.
- **File**: menu, **Open update file**, a plain `<input type="file">` with no `accept` filter, so renamed files stay selectable. Files over 2 MB are refused without being read.

**WhatsApp (recommended), sponsor on Android or iPhone**

1. The message arrives. Long messages are shown collapsed with "Read more".
2. He taps the link. It opens in his default browser. The page shows the new "as of" time.
3. If the link is not tappable, or opens to an error: long-press the message, **Copy**, open the sponsor page (the tab from last time, or a bookmark), menu, **Paste update**, paste.

**Email, sponsor on Android (Gmail)**

1. Member side: **Send update**, pick Gmail. The link is the body.
2. He taps the link. Gmail on Android opens it in a Chrome tab that shares Chrome's storage **(verify)**, so it works as above.
3. Fallback, and the path when the member used **Send as file instead**: tap the attachment's download arrow, open the sponsor page, menu, **Open update file**, pick the file under Recent or Downloads.

**Email, sponsor on iPhone (Apple Mail or Gmail)**

1. He taps the link. Apple Mail opens Safari. Gmail on iPhone may open its own built-in browser, which has separate storage **(verify)**. In that case the page shows the "not linked in this browser" message (7.1, row 4) and he taps the Safari icon to reopen it in Safari.
2. Fallback for an attachment: tap the attachment, tap Share, **Save to Files**, **Save**. Open the sponsor page in Safari, menu, **Open update file**, **Choose File**, Recents, tap the file.

**SMS: not supported for updates**

- A typical update is 30,000 characters. That is about 200 SMS parts. Phones either refuse it or convert it to MMS, and MMS does not reliably carry text of that size or `.txt` attachments **(verify)**.
- If both phones use RCS chat in Google Messages, a file attachment may work like WhatsApp **(verify)**. Do not rely on it.
- If the two men only use SMS with each other, they use email for updates. The Sponsor page says so under the Send button: "Works best with WhatsApp or email. Text messages are too short for this."

**Order of fallbacks, the same on every phone:** tap the link; copy and paste the message; open the file. The copy-and-paste path uses nothing but text and a text box, so it is the dependable one.

### 6.3 Read

The page header, in this order, largest first:

1. "**As of Sat 12 Dec, 9:14 pm**" with "2 days ago" beside it. This is the largest text on the page after the name.
2. If the snapshot is more than 7 days old, an amber line under it: "This may be out of date. Ask Harri for an update."
3. "Harri's step work".
4. A summary card: "Working on Step 1", "23 of 67 answered" with a progress bar, "Last wrote: Fri 11 Dec".

Below, two tabs: **Answers** and **My notes (7)**.

**Answers tab.** A step picker listing the steps that have answers, defaulting to the current step. Under it, the questions grouped by section in an accordion (the existing Radix accordion). Each question shows the prompt, then the answer, or "Not answered yet" in muted text. Answers changed since the snapshot he had before carry a small "New" badge (compare each `updatedAtISO` with `previousMadeAtISO`).

### 6.4 Write notes

- At the top of each step: "Your notes on Step 1", a text area.
- Under each question: **Add note**, which opens a text area in place. A filled note shows as a card under the answer.
- Notes save as he types (400 ms after the last keystroke, and on blur and when the page is hidden). Each save is one atomic `update('sponsor:notes', ...)` call from `idb-keyval`, so two open tabs cannot overwrite each other's notes. Clearing a note deletes its key.
- Under the first note field, once: "Only you can see your notes. They are stored on this phone and are never sent anywhere."
- Notes never enter a snapshot, a link, a request or the member's app. There is no code path that sends them. That is how "the member never sees them" is met.

### 6.5 Review notes (for the end-of-Step-1 conversation)

The **My notes** tab, for the selected step:

1. The step note first.
2. Then every question that has a note, in question order: section name, question number and prompt, the member's answer (three lines, tap to expand), and the sponsor's note, editable in place.
3. A header count: "7 notes on Step 1".
4. At the bottom, the backup line (6.6).

This is the screen he holds while they talk.

### 6.6 Keep notes safe

- Line in the My notes tab: "Notes are kept only in this browser on this phone. Last backed up: never." It turns amber when any note is newer than the last backup.
- **Back up notes** downloads the JSON file from 3.6 through the existing `downloadBlob` in `src/lib/export.ts` (to be exported from that module). It then records `notesBackedUpAtISO`.
- **Restore notes** picks a file, checks it with a guard, and merges it: for each key the newer `updatedAtISO` wins. It reports "Restored 7 notes."
- On the first note save the page calls `navigator.storage.persist()` and ignores the answer. Where the browser grants it, the storage is exempt from automatic eviction **(verify per browser)**.
- The backup file is plain readable JSON, not locked. The page says so: "This file is not locked. Keep it somewhere private." It is the same risk as a paper notebook. A passphrase would add a prompt and a way to lose the notes for good; `exportEncrypted` in `src/lib/export.ts` is the upgrade path if wanted later.

## 7. Unhappy states and their messages

### 7.1 Sponsor page

| # | State | Trigger | On-screen message | Actions |
|---|---|---|---|---|
| 1 | Unsupported browser | No `crypto.subtle`, `CompressionStream`, or IndexedDB (iOS before 16.4, very old Android) | "This browser is too old to open step work safely. Update your phone, or open this page in a current version of Safari or Chrome." | None |
| 2 | Bad pairing link | `#k=` present but not a valid key | "That QR code didn't work. Ask your sponsee to show it again and scan it once more." | None |
| 3 | Not linked | No stored key, no fragment | "This page isn't linked yet. Ask your sponsee to open Sponsor in his app and show you the QR code. Scan it with your phone camera." | None |
| 4 | Not linked, arrived with an update. Covers in-app browsers. | No stored key, `#u=` present | "This browser isn't linked to your sponsee. If you scanned his QR code before, this message has opened inside another app's own browser. Use that app's menu to open the page in Safari or Chrome. If you have never scanned his code, or you cleared your browser, ask him to show you the QR code again, then tap this message again." | None |
| 5 | Linked, no data yet | Key stored, no snapshot | "Linked. Waiting for the first update. Ask your sponsee to tap Send update in his app, then tap the link he sends you." | Paste update, Open update file |
| 6 | Not an update | Pasted text or file does not contain a valid update | "That isn't a step work update. Use the message or file your sponsee sent from the app." | Try again |
| 7 | Update for another link | `kid` differs from the stored key's | "This update was made for a different link. Your sponsee has probably made a new QR code. Ask him to show it to you, scan it, then open this update again." | None |
| 8 | Damaged update | `kid` matches, decryption or decoding fails | "This update is damaged or was cut short on the way. Ask your sponsee to send it again using Send as file instead." | None |
| 9 | Newer format | Version byte above 1 | "This update needs a newer version of this page. Reload the page and try again." | Reload |
| 10 | Older than what he has | `madeAtISO` earlier than the cached snapshot's | Toast: "That update is older than the one you already have (as of Sat 12 Dec, 9:14 pm). Nothing was changed." | None |
| 11 | Same as what he has | `madeAtISO` equal | Toast: "Already up to date." | None |
| 12 | Stale | Snapshot older than 7 days | Amber line: "This may be out of date. Ask Harri for an update." | None |
| 13 | Questions failed to load | Fetch of `/content/steps/N.json` fails | "Couldn't load the questions. Check your connection." Answers are shown under their question ids meanwhile. | Retry |
| 14 | Answer with no matching question | The sponsor's copy of the questions lacks an id | The answer is listed under "Other answers" at the end of the step. | None |
| 15 | Cannot save | An IndexedDB write fails (private browsing, storage full) | "Couldn't save on this phone. If you are in private browsing, open this page in a normal tab." | None |
| 16 | Second pairing | `#k=` differs from the stored key | "Link to this new QR code? Your notes are kept." | Link, Cancel |
| 17 | Bad notes file | Restore picks a file that fails the guard | "That isn't a notes backup." | Try again |
| 18 | File too big | Picked file over 2 MB | Same as row 6. | Try again |

In rows 6 to 11 the cached snapshot and the notes are untouched. A failed open never destroys what he already has.

### 7.2 Member app

| # | State | Trigger | Message |
|---|---|---|---|
| 1 | Nothing to send | No non-empty answers | Send is disabled. "Answer a question first. Then you can send your work to your sponsor." |
| 2 | Share cancelled | `Share.share` rejects with "Share canceled" | None. Nothing is recorded. |
| 3 | Sharing unavailable | Any other rejection | "Copied. Paste it into a message to your sponsor." If the clipboard also fails: "Couldn't open sharing. Try again." |
| 4 | Too long for text | Message over `TEXT_MAX` | "This update is too long for a message, so it is going as a file." |
| 5 | Could not build the update | Encryption or content loading throws | "Couldn't prepare the update. Try again." |
| 6 | Unlink | Tap Unlink sponsor | Confirm: "Unlink your sponsor? He keeps what you have already sent. He will not be able to open anything you send after this. To link again you will need to show a new QR code." |
| 7 | Reset data | Settings, Reset data | The link is removed with everything else. No extra message. |

## 8. Revoke

There is no server, so there is nothing to delete remotely. Revoke means the following.

1. **Member: Unlink sponsor.** `removeSponsorLink()` deletes the key. The bar and prompts disappear. No further updates can be made for that key.
2. **Member: link again.** `createSponsorLink()` makes a new key. A browser holding the old key cannot open new updates; it shows row 7 above.
3. **Sponsor: Forget this link.** A menu item on his page. It deletes `sponsor:key` and `sponsor:snapshot`, and asks separately whether to delete his notes as well.
4. **The limit, shown in the confirm text.** What has already been sent cannot be pulled back. The sponsor's browser holds a decrypted copy, and the old messages in the chat stay openable with the old key. The member can delete those messages for both sides in the chat app where it allows that.

Lost or replaced sponsor phone: the member unlinks and links again, then shows the new QR.

## 9. Loss of the sponsor's browser storage

The key, the cached snapshot and the notes share one browser's storage on one phone.

| Event | Key | Snapshot | Notes |
|---|---|---|---|
| Sponsor clears site data or browsing data | Gone. Scan the QR again; the member taps Show QR code again (same key). | Gone. Tap the newest update message again. It is still in the chat. | Gone, unless backed up. Restore notes from the file. |
| Browser evicts the site's storage (Safari can do this for sites not opened for 7 days of browser use **(verify)**) | As above | As above | As above. `persist()` reduces the chance where granted. |
| Sponsor gets a new phone | Scan the QR on the new phone | Tap the newest update message | Back up on the old phone, send the file to himself, Restore notes on the new one |
| Sponsor opens the page in a different browser | Not linked there (row 4). Go back to the first browser, or scan again. | Per browser | Per browser |
| Private browsing | Works until the tab closes, then all gone | Same | Same. Row 15 warns if writes fail. |

Proportionate mitigations, all in section 6.6: a persistent-storage request, a visible "last backed up" line that turns amber, and a backup and restore file. Because every update is a whole snapshot, the answers are never at risk: one re-scan and one tap restore them. Only notes can be lost, and only if he never backed up.

Do not suggest "Add to Home Screen" on iPhone. A home-screen web app can have storage separate from Safari **(verify)**, and links tapped in a chat open in Safari, so the two would not share the key. A normal bookmark is enough.

## 10. Subproblems in dependency order

### 10.1 Prerequisites: routing

**Add `vercel.json`** at the repo root:

```json
{ "rewrites": [{ "source": "/sponsor", "destination": "/index.html" }] }
```

Only `/sponsor` is rewritten. A catch-all is avoided on purpose: `src/lib/service-worker.ts` registers `/sw.js`, which does not exist in `public/`, and a catch-all would answer that request with HTML. Vercel's zero-config Vite deployment does not add a deep-link fallback by itself **(verify)**; if it does, the file is harmless.

**Change `src/App.tsx`.** At the top of `AppRouter`, before the hydration and onboarding checks:

```tsx
const [isSponsorView] = useRoute('/sponsor')
if (isSponsorView) {
  return (
    <Suspense fallback={<PageLoading />}>
      <SponsorView />
    </Suspense>
  )
}
```

`SponsorView` is lazy-loaded like the other pages. It does not read the Zustand store and does not wait for it. It renders no bottom nav. Hooks stay above the early return, as the rules of hooks require.

### 10.2 Codec: `src/lib/sponsor-link/codec.ts` (new)

Pure functions, no React, no storage.

- `toBase64Url(bytes)`, `fromBase64Url(text)`: loop-based, returning `null` on bad input.
- `generateKey(): string`.
- `isKeyText(text): boolean`: 43 base64url characters decoding to 32 bytes.
- `keyId(keyBytes): Promise<Uint8Array<ArrayBuffer>>`.
- `deflate(bytes)`, `inflate(bytes)`: `new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()` and the reverse.
- `encodeUpdate(snapshot, key, origin): Promise<string>`: returns the URL from 3.3.
- `decodeUpdate(text, key): Promise<OpenResult>`:
  1. Remove all whitespace. Messengers may wrap long text.
  2. If the text contains `#u=`, keep what follows the last one. Otherwise keep it all.
  3. Require `^[A-Za-z0-9_-]{48,}$`, else `not-an-update`.
  4. Decode. First byte 1, else `newer-version` if greater, `not-an-update` otherwise.
  5. Compare `kid`, else `other-link`.
  6. Decrypt with the header as additional data, inflate, parse, guard. Any failure is `damaged`.
- `isSupported(): boolean`: checks `crypto.subtle`, `CompressionStream`, `DecompressionStream`, `indexedDB`.

Only authenticated bytes are ever decompressed, so a hostile blob cannot be used as a decompression bomb.

### 10.3 Store changes and removal of the fake feature

**Delete**

- `src/components/sponsor-connection/` (4 files: `ConnectionPanel.tsx`, `MessageThread.tsx`, `SponsorDashboard.tsx`, `message-crypto.ts`)
- `src/components/share-badge/` (2 files)

**Change**

| File | Change |
|---|---|
| `src/pages/SponsorConnection.tsx` | Rewrite as the member's Sponsor page (5.1, 5.2). Path stays `/sponsor-connection`. |
| `src/pages/Steps.tsx` | Remove the `ShareBadge` import and its use. Add `SendUpdateBar` and the two prompt triggers (5.3). |
| `src/pages/Home.tsx` | Remove the `ShareBadge` import and its use. Add `SendUpdateBar`. |
| `src/components/journal/JournalEntryCard.tsx` | Remove the `ShareBadge` import and its use. |
| `src/store/slices/connection.ts` | Remove the 18 sponsor actions (`generateSponsorCode` through `sendSummaryToSponsor`). Keep the recovery scene actions; they share this file. Add the three actions from 3.5. |
| `src/store/state.ts` | Remove `sponsorRelationships`, `sharedItems`, `sponsorMessages`, `sponsorSummaries` from `RecoveryData`, `initialRecoveryData` and the action list. Add `sponsorLink`. `STORE_VERSION` becomes 11. |
| `src/store/types.ts` | Remove `SponsorRelationship`, `SharedItem`, `SponsorMessage`, `SponsorSummary` and their role and status types. Add `SponsorLink`. |
| `src/store/slices/account.ts` | In `importData`, remove the four sponsor merges and add the `sponsorLink` line. |
| `src/store/migrations.ts` | Add migration 11, which drops the four old keys from saved state. |
| `src/pages/More.tsx` | Title "Sponsor", description "Show your sponsor your step work". |
| `src/components/layout/CommandPalette.tsx` | Label and keywords for the same entry. |
| `src/lib/export.ts` | Export `downloadBlob`. |
| `public/privacy.html` | Add a "Sponsor link" section: answers are encrypted on the phone; the key is shown only as a QR code; the update travels through the messaging app the user picks; our server stores nothing. |

Migration 11 without casts:

```ts
type StateWithFakeSponsor = PersistedRecoveryState & {
  sponsorRelationships?: unknown
  sharedItems?: unknown
  sponsorMessages?: unknown
  sponsorSummaries?: unknown
}

11: (state) => {
  const withFake: StateWithFakeSponsor = state
  const { sponsorRelationships: _r, sharedItems: _i, sponsorMessages: _m, sponsorSummaries: _s, ...rest } = withFake
  return rest
},
```

After this, a search of `src` for `sponsorRelationships`, `sharedItems`, `ShareBadge` and `message-crypto` must return nothing.

### 10.4 Snapshot: `src/lib/sponsor-link/snapshot.ts` (new)

- Types from 3.4 and `isSnapshot`.
- `buildSnapshot(answers, memberName, questionCounts, now): Snapshot`. `questionCounts` is the `Map<number, number>` that `Steps.tsx` already builds from `loadAllSteps()`.
- `countUnsent(answers, lastSentAtISO): number`: answers whose `updatedAtISO` is later than `lastSentAtISO`. ISO strings from `toISOString()` compare correctly as text.
- `applySnapshot(current, incoming): ApplyResult`: compares `madeAtISO`.

### 10.5 Member send: `src/lib/sponsor-link/send.ts` (new)

- `WEB_ORIGIN` constant (3.2).
- `sendUpdate(mode: 'auto' | 'file'): Promise<SendResult>` implementing 5.2. It reads the store with `useRecoveryStore.getState()`.
- Imports `Share`, `Filesystem`, `Directory`, `Encoding` and `Capacitor` at the top of the file, as `src/lib/export.ts` does.

### 10.6 Member UI

- `src/pages/SponsorConnection.tsx` (rewritten): unlinked and linked states, the QR (`<QRCodeSVG value={url} level="M" size={240} marginSize={4} />` on a white card), status line, the two send buttons, unlink with the existing `AlertDialog`.
- `src/components/sponsor-link/SendUpdateBar.tsx` (new): the bar and the prompt dialog. `Steps.tsx` calls a small exported function to decide whether to open the prompt when the member moves off a question or taps back.

### 10.7 Sponsor storage: `src/lib/sponsor-link/sponsor-store.ts` (new)

Typed wrappers over `idb-keyval` for the four keys in 3.6, with guards. Also `exportNotes()`, `importNotes(file)` (reusing `readJSONBackup` from `src/components/settings/backup-files.ts`), and `forgetLink(alsoNotes: boolean)`.

### 10.8 Sponsor page

- `src/pages/SponsorView.tsx` (new): reads the fragment on load and on `hashchange`, runs the state machine from 3.7, strips the fragment, renders the header (6.3), tabs and menu.
- `src/components/sponsor-view/AnswersTab.tsx` (new): step picker, accordion, answers, note fields.
- `src/components/sponsor-view/NotesTab.tsx` (new): review list and backup line.
- `src/components/sponsor-view/UpdateInlets.tsx` (new): Paste update dialog and Open update file input.

All of it uses components already in `src/components/ui/`: `card`, `accordion`, `tabs`, `textarea`, `button`, `badge`, `alert-dialog`, `dialog`, `dropdown-menu`, `progress`, `toaster`.

The page loads no analytics and no third-party script. It holds the key, so this is a rule, not a preference.

### 10.9 New dependency

`qrcode.react` 4.2.0. It renders an SVG, has no runtime dependencies of its own, and supports React 19. It is the only addition to `package.json`. It is imported only by the member's Sponsor page, which is already a lazy route, so it does not enter the sponsor's bundle.

## 11. Moving-parts inventory

| Kind | New | Detail |
|---|---|---|
| Services | 0 | The existing Vercel static site. Nothing stores data. |
| Server endpoints or functions | 0 | `api/ai-sponsor/chat.ts` is untouched and unused by this feature. |
| Routes | 1 | `/sponsor`, a static page, through one rewrite in the new `vercel.json`. |
| Dependencies | 1 | `qrcode.react`. |
| Environment variables | 0 | The existing optional `VITE_API_BASE` is reused to find the web origin. |
| Native plugins | 0 | `@capacitor/share` and `@capacitor/filesystem`, already installed. No Android manifest change; the `FileProvider` with `cache-path` is already there. |
| Platform features | 3 | WebCrypto, `CompressionStream`, IndexedDB. |
| Stored state | 5 | Member: one store field. Sponsor: four IndexedDB keys. |
| Outside the app | 1 | Whichever messaging app the two men already use. |
| Files | about 10 new, 13 changed, 6 deleted | Listed in section 10. |

## 12. Threat model

| Threat | What the attacker gets | Result | Mitigation or residual risk |
|---|---|---|---|
| **Update link or file leaks** (forwarded message, messenger server, mail provider, cloud chat backup) | Ciphertext, 4-byte key id, size, time | Cannot read it. Learns that an update of roughly that size was sent. | AES-GCM with a 256-bit random key. Size is not hidden. |
| **Pairing link leaks** (someone photographs the QR, or the member screenshots it and the photo syncs to a cloud) | The key | Can read any update he also obtains. Updates are not public, so he needs the chat too. | Show the QR in person only. No share button for it. The page tells the member not to screenshot it. Unlink and link again if in doubt. |
| **Both leak** to the same party | Key and ciphertext | Reads the answers | Not defended. Same as losing an unlocked phone. |
| **Tampering** with an update in transit (edit, truncate) | Nothing | GCM check fails. Page shows "damaged". The cached snapshot is untouched. | Built in. |
| **Replay** of an old genuine update | Nothing new | Ignored if a newer one is cached. If the cache is empty, the old one is shown with its true "as of" date. | The "as of" line. |
| **Forged update** without the key | Nothing | Fails as "damaged" or "different link". | Built in. |
| **Web host** (Vercel, or anyone who can deploy to the project) | Request logs show `GET /sponsor`. Fragments are never sent. | Passive: sees nothing. Active: could ship altered page code that leaks the key from the sponsor's browser. | True of any web sponsor page. Accepted. The owner is the only deployer. |
| **Link preview fetchers** in chat apps | The URL without its fragment | See only `/sponsor`. | Fragments are not part of HTTP requests. Whether any chat app uploads the full message text for preview is outside the app's control **(verify for the app chosen)**; it would expose ciphertext only. |
| **QR scanner that uploads what it scans** | The pairing URL with key | Third party holds the key, not the updates. | Use the stock camera. Residual. |
| **Sponsor's phone lost or borrowed unlocked** | Decrypted snapshot, key and notes in the browser | Reads everything | Phone lock is the defence. Member unlinks. Stated in the unlink text. |
| **Member tries to read the notes** | Nothing. Notes never leave the sponsor's browser. | Cannot | Unless the sponsor hands him the backup file or his phone. |
| **Notes backup file leaks** | Plain notes | Readable | Stated on the backup button. Sponsor's care. |
| **Member's backup file leaks** | Link key and the answers in clear | Reads everything | Already true of the existing plain backup. Use the existing encrypted backup. |
| **Wrong QR** (sponsor scans someone else's code) | Nothing | He is linked to the wrong key; real updates show "different link". | Row 16 asks before replacing a key. |

## 13. Build checklist

Each item leaves the app working. Item 1 alone gives a real end-to-end hand-over.

1. **End-to-end hand-over, plain.** Add `vercel.json`. Add the `/sponsor` branch in `App.tsx`. Add `codec.ts` and `snapshot.ts`. Add `qrcode.react`. Add `sponsorLink` and its three actions to the store (leave the fake fields in place for now). Rewrite `SponsorConnection.tsx` with Create QR code and Send update (text share only). Add a bare `SponsorView.tsx` that stores the key from `#k=`, opens `#u=` on load and on `hashchange`, strips the fragment, caches the snapshot, and prints "As of", the summary and the answers under their questions. Deploy the web build and install the Android build. Result: scan, send, tap, read.
2. **Test on the real phones.** With the sponsor's actual phone and the chat app the two men use: pair; send a short update; send one padded to about 30,000 characters; send one near 60,000. Record whether each link is tappable and opens whole. Try copy and paste. Set `TEXT_MAX`. Measure the real compression ratio and correct the table in section 4.
3. **The other two inlets and every unhappy state.** Paste update, Open update file, **Send as file instead**, the file overflow, and all rows of 7.1 and 7.2 with their exact text.
4. **Notes.** `sponsor-store.ts`, note fields per step and per question, autosave with atomic updates, the My notes review tab.
5. **Notes safety.** Back up, Restore, the "last backed up" line, `navigator.storage.persist()`.
6. **Effortless sending.** `SendUpdateBar` in Steps, the step list and Home; the two prompts; the "Last sent" status line.
7. **Remove the fake feature.** Everything in 10.3: delete the two component folders, trim the slice, state and types, migration 11, `importData`, More and command palette text, privacy page. Run `pnpm build` and `pnpm lint`.
8. **Revoke.** Unlink with its confirm text, link again, Forget this link, second-pairing confirm.
9. **Polish.** The header layout from 6.3, the amber stale line, "New" badges, the bookmark hint, the "Works best with WhatsApp or email" line under Send.

Items 4 to 9 do not depend on each other except 5 on 4. Item 7 can be done at any point after item 1.

## 14. Claims still marked "verify"

1. Deflate ratio of about 0.40 on real step-work answers. Measure in checklist item 2.
2. WhatsApp's message limit is 65,536 characters.
3. WhatsApp makes a link of 4,000 to 60,000 characters tappable, on Android and on iPhone, and passes the whole link to the browser.
4. Safari on iPhone accepts a URL of up to 60,000 characters.
5. Android accepts a 60,000-character string through the share sheet.
6. Android lists the recently used chat at the top of the share sheet.
7. On a real device, `Share.share` resolves once a target app is chosen and rejects with "Share canceled" on dismiss. The plugin source says so; behaviour on the member's phone was not run.
8. Gmail on Android opens links in a Chrome tab that shares Chrome's storage.
9. Gmail on iPhone opens links in a built-in browser with separate storage, and its "open in Safari" button keeps the fragment.
10. SMS and MMS cannot carry the update; RCS chat can carry the file.
11. A WhatsApp or email `.txt` attachment, once downloaded, appears in the browser's file picker under Recent or Downloads on Android, and under Recents after "Save to Files" on iPhone.
12. Safari's 7-day eviction of script-written storage applies to this page, and `navigator.storage.persist()` prevents it where granted.
13. An iPhone home-screen web app has storage separate from Safari.
14. Vercel's zero-config Vite deployment does not already serve `index.html` for `/sponsor`.
15. No chat app in use uploads full message text to a server to build link previews.
16. `CompressionStream('deflate-raw')` is present in the member's Android WebView and the sponsor's browser (expected from Chrome 103 and Safari 16.4).
17. The stock camera on the sponsor's phone opens the QR link in his default browser, not in a viewer with its own storage.

## 15. Self-verification

**Q1. Does any plaintext or the key ever reach a server?**
Walked through each hop. The key appears only in the QR and in the two phones' storage. The pairing URL's fragment is not sent in the request. The update's fragment is not sent either; it reaches the chat service as message text, which is ciphertext. The page strips fragments from the address bar. The page loads no third-party script. Notes are never serialised into anything that is sent.
*Fix this revealed:* a browser that reuses an open tab changes only the fragment and does not reload. The page now listens for `hashchange` (6.2, 10.8). The pairing URL is also never given a share button (3.2).

**Q2. Can the sponsor always get back to a correct view from one message?**
Yes. Each update is the whole snapshot. After any loss he re-scans the QR and taps the newest message. An older message tapped by mistake is refused if a newer one is cached (row 10), and otherwise shows its true date.
*Fix this revealed:* a failed open must never clear the cache. Stated under table 7.1.

**Q3. Does a real Step 1 fit the chosen transport?**
At 800 characters an answer, a full Step 1 is about 31,750 characters, under `TEXT_MAX`. At 2,500 characters an answer it is about 92,500 and goes as a file automatically. Without compression the typical case would not fit, so compression is required, not optional. The ratio is an assumption and is item 1 in the verify list.
*Fix this revealed:* the cut-over is a single constant set after a real test, not a guess baked into the UI.

**Q4. Does checklist item 1 really work end to end by itself?**
It needs the rewrite, the route outside the gate, the codec, the snapshot builder, the QR and the two bare pages. All are in item 1. It does not need notes, files, prompts or the removal work. The old fake store fields can stay until item 7 because the new field does not touch them.
*Fix this revealed:* the member page rewrite had to move into item 1, since the old page imports the components that item 7 deletes; the rewrite removes those imports.

**Q5. Do the code rules hold at every trust boundary?**
`JSON.parse` results are typed `unknown` and pass `isSnapshot` or the notes guard. `get<unknown>()` from `idb-keyval` is followed by a guard. The fragment is parsed with `URLSearchParams` and checked with a regular expression. `OpenResult`, `ApplyResult`, `SendResult` and `SponsorViewState` are discriminated unions handled by switches with a `never` default. Migration 11 uses a widening assignment and destructuring, not a cast. All imports, including the Capacitor plugins, are at the top of their files.
*Fix this revealed:* `clearAllData` calls `set(initialRecoveryData)`, which leaves optional fields that are absent from the initial data. `sponsorLink` is therefore declared as `SponsorLink | undefined` and listed in the initial data (3.5).

## 16. Known issue outside this design

`saveStepAnswer` stores answers under `questionId` alone (`src/store/slices/daily-practice.ts`). Every step's question ids start at `q1` (checked in all 12 files under `public/content/steps/`). So the first answer saved in Step 2 will overwrite Step 1's `q1`, and so on.

This does not affect the MVP, which ends when Step 1 is finished. It must be fixed before the member starts Step 2. This design does not depend on the fix: the snapshot carries `stepNumber` with every answer, and notes are keyed by step and question together, so both survive it unchanged.

## 17. Changes from proposal C3, and why

| Change | Why |
|---|---|
| The update is a link first, a file only when too long. C3 was file only. | Judges: the save-and-pick path was the likeliest real-world failure. A link needs one tap and no file system. A4 suggested it; the arithmetic in section 4 shows it holds for a typical Step 1. |
| Copy and paste added as a third way in. | It is the one path that behaves the same on every phone and chat app. It costs one text box. |
| The file is a `.txt` holding the same link text. C3 did not name a format; B4 suggested a custom extension. | Custom extensions get blocked or renamed. One format means one decoder. |
| Compression added. | Without it a typical Step 1 exceeds the message limit. It uses a platform feature, not a library. |
| A 4-byte key id in the envelope. | Lets the page say "different link" instead of a vague failure after a re-pair. |
| Send prompts, an unsent bar on three screens, and a "Last sent" line. | Judges: sending depended on memory. Section 5.4 says what is still manual. |
| "As of" is the page's headline, with an amber line after 7 days. | Judges: staleness must be visible. |
| Notes backup, restore, persistent-storage request, and a review tab. | Judges: one browser's storage holds everything; the end-of-Step-1 conversation needs a review view. |
| Revoke defined on both sides, with its limit stated. | Judges: none was defined. |
| The fake feature's removal is listed file by file, with a migration. | Judges: the proposal did not say it is removed. The scene actions in the same slice file are kept. |
| `vercel.json` with one rewrite, and the `/sponsor` branch before the onboarding gate. | Judges: both were missing prerequisites. |
| Eighteen sponsor-side and seven member-side unhappy states with exact text. | Judges: none were defined. |
| `message-crypto.ts` is deleted, not reused. | PBKDF2 over a random 256-bit key adds cost and no security; its storage model is the fake feature. |
| B4's progress summary inside the QR is dropped. | It would make the QR change on every showing and adds a second way to carry progress. The summary is in every update already. |
| File count is about 10 new files, not about 5. | The honest cost of notes safety, three ways in, and the unhappy states. Services, endpoints and environment variables are still zero. |

What did not change: no server-side storage of any kind, one key carried by QR, whole snapshots, a deliberate send by the member, notes that never leave the sponsor's browser.
