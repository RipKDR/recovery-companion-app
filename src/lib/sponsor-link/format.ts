export const LINK_VERSION = '1'
export const BLOB_FORMAT_VERSION = 1
export const MAX_BLOB_BYTES = 1_048_576
export const MIN_BLOB_BYTES = 29
export const ID_PATTERN = /^[A-Za-z0-9_-]{22}$/
export const KEY_PATTERN = /^[A-Za-z0-9_-]{43}$/

export interface ParsedLink {
  id: string
  key: string
}

export interface SnapshotAnswer {
  questionId: string
  stepNumber: number
  answer: string
  updatedAtISO: string
  /** A later pass at the same question. Absent means the first. */
  round?: number
  /** The wording that was answered. Absent in links made before wording travelled with answers. */
  questionText?: string
}

export interface SnapshotV1 {
  v: 1
  publishedAtISO: string
  lastActivityISO: string | null
  memberName: string | null
  answers: SnapshotAnswer[]
}

export type OpenResult =
  | { ok: true; snapshot: SnapshotV1 }
  | { ok: false; reason: 'format' | 'auth' | 'version' }

/** Changes whenever a non-empty answer is added, edited or removed. Compared with the one saved at last upload. */
export function answersFingerprint(answers: readonly SnapshotAnswer[]): string {
  let count = 0
  let newest = ''
  let chars = 0
  for (const answer of answers) {
    if (!answer.answer.trim()) continue
    count++
    chars += answer.answer.length
    if (answer.updatedAtISO > newest) newest = answer.updatedAtISO
  }
  return `${count}:${newest}:${chars}`
}

export const SEND_DEBOUNCE_MS = 20_000
export const SEND_MIN_GAP_MS = 5 * 60_000

/** Wait before the next automatic upload: latest of change + 20 s, last upload + 5 min, end of retry wait. */
export function sendDelayMs(now: number, changedAt: number, publishedAt: number, retryAt: number): number {
  return Math.max(0, changedAt + SEND_DEBOUNCE_MS - now, publishedAt + SEND_MIN_GAP_MS - now, retryAt - now)
}

export function blobPath(id: string): string {
  return `sponsor-link/${id}.bin`
}

export function buildLinkUrl(origin: string, id: string, key: string): string {
  return `${origin}/sponsor#${LINK_VERSION}.${id}.${key}`
}

export function parseLinkFragment(hash: string): ParsedLink | null {
  const raw = hash.startsWith('#') ? hash.slice(1) : hash
  const parts = raw.split('.')
  const version = parts[0]
  const id = parts[1]
  const key = parts[2]
  if (parts.length !== 3 || version !== LINK_VERSION || id === undefined || key === undefined) return null
  if (!ID_PATTERN.test(id) || !KEY_PATTERN.test(key)) return null
  return { id, key }
}

export function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')
}

export function base64UrlToBytes(text: string): Uint8Array | null {
  if (!/^[A-Za-z0-9_-]+$/.test(text)) return null
  const padded = text + '='.repeat((4 - (text.length % 4)) % 4)
  const binary = atob(padded.replaceAll('-', '+').replaceAll('_', '/'))
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return bytes
}

/** Copy into a plain ArrayBuffer. WebCrypto and Blob reject a SharedArrayBuffer view. */
export function bytesToBuffer(bytes: Uint8Array): Uint8Array<ArrayBuffer> {
  const copy = new Uint8Array(bytes.byteLength)
  copy.set(bytes)
  return copy
}

export async function deriveLinkId(token: Uint8Array): Promise<string> {
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytesToBuffer(token)))
  return bytesToBase64Url(digest.slice(0, 16))
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isSnapshotAnswer(value: unknown): value is SnapshotAnswer {
  return (
    isRecord(value) &&
    typeof value.questionId === 'string' &&
    typeof value.stepNumber === 'number' &&
    typeof value.answer === 'string' &&
    typeof value.updatedAtISO === 'string' &&
    (value.round === undefined || (typeof value.round === 'number' && Number.isInteger(value.round) && value.round >= 1)) &&
    (value.questionText === undefined || typeof value.questionText === 'string')
  )
}

export function readSponsorLink(value: unknown): {
  id: string
  key: string
  writeToken: string
  createdAtISO: string
  publishedAtISO?: string
} | undefined {
  if (!isRecord(value)) return undefined
  if (typeof value.id !== 'string' || !ID_PATTERN.test(value.id)) return undefined
  if (typeof value.key !== 'string' || !KEY_PATTERN.test(value.key)) return undefined
  if (typeof value.writeToken !== 'string' || !KEY_PATTERN.test(value.writeToken)) return undefined
  if (typeof value.createdAtISO !== 'string') return undefined
  const publishedAtISO = typeof value.publishedAtISO === 'string' ? value.publishedAtISO : undefined
  return {
    id: value.id,
    key: value.key,
    writeToken: value.writeToken,
    createdAtISO: value.createdAtISO,
    publishedAtISO,
  }
}

export function isSnapshotV1(value: unknown): value is SnapshotV1 {
  return (
    isRecord(value) &&
    value.v === 1 &&
    typeof value.publishedAtISO === 'string' &&
    (value.lastActivityISO === null || typeof value.lastActivityISO === 'string') &&
    (value.memberName === null || typeof value.memberName === 'string') &&
    Array.isArray(value.answers) &&
    value.answers.every(isSnapshotAnswer)
  )
}

/** Sponsor's private notes. Key is "<step>:<questionId>", or "<step>:step" for the whole-step note. Never uploaded. */
export interface SponsorNote {
  text: string
  updatedAtISO: string
  questionText?: string
}
export type SponsorNotes = Record<string, SponsorNote>

export interface NotesBackupV1 {
  v: 1
  kind: 'sponsor-notes'
  exportedAtISO: string
  notes: SponsorNotes
}

export function isSponsorNotes(value: unknown): value is SponsorNotes {
  return (
    isRecord(value) &&
    Object.values(value).every(
      (note) => isRecord(note) && typeof note.text === 'string' && typeof note.updatedAtISO === 'string' &&
        (note.questionText === undefined || typeof note.questionText === 'string'),
    )
  )
}

export function isNotesBackupV1(value: unknown): value is NotesBackupV1 {
  return isRecord(value) && value.v === 1 && value.kind === 'sponsor-notes' && isSponsorNotes(value.notes)
}

/** Newer note wins per key. Never deletes. */
export function mergeNotes(current: SponsorNotes, incoming: SponsorNotes): SponsorNotes {
  const merged: SponsorNotes = { ...current }
  for (const [key, note] of Object.entries(incoming)) {
    const existing = merged[key]
    if (!existing || existing.updatedAtISO < note.updatedAtISO) merged[key] = note
  }
  return merged
}

/** Built-in browsers of other apps often have separate or short-lived storage. The list will miss some apps. */
export function isInAppBrowser(userAgent: string): boolean {
  if (/FBAN|FBAV|FB_IAB|Instagram|Messenger|Line\/|MicroMessenger|WhatsApp|Telegram|; wv\)/.test(userAgent)) return true
  return /iPhone|iPad|iPod/.test(userAgent) && /AppleWebKit/.test(userAgent) && !/Safari\//.test(userAgent)
}
