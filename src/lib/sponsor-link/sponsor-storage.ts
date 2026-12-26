import { del, delMany, get, set, update } from 'idb-keyval'
import {
  ID_PATTERN,
  KEY_PATTERN,
  isSnapshotV1,
  isSponsorNotes,
  type ParsedLink,
  type SnapshotV1,
  type SponsorNotes,
} from './format'

/**
 * Sponsor side only. Everything here lives in the sponsor's browser and is never uploaded.
 * Copies, notes and backup dates are kept per link id, so one person's never show under another's link.
 */
const LINK_KEY = 'sponsor-view:link'
const snapshotKey = (id: string) => `sponsor-view:snapshot:${id}`
const notesKey = (id: string) => `sponsor-view:notes:${id}`
const pendingNotesKey = (id: string) => `sponsor-view:pending-notes:${id}`
const backupKey = (id: string) => `sponsor-view:last-backup:${id}`
/** Written before storage was per link. Whose they are is unknown, so they are never read into a link. */
const LEGACY_SNAPSHOT_KEY = 'sponsor-view:snapshot'
const LEGACY_NOTES_KEY = 'sponsor-view:notes'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export async function loadLink(): Promise<ParsedLink | undefined> {
  const value: unknown = await get(LINK_KEY)
  if (!isRecord(value) || typeof value.id !== 'string' || typeof value.key !== 'string') return undefined
  if (!ID_PATTERN.test(value.id) || !KEY_PATTERN.test(value.key)) return undefined
  return { id: value.id, key: value.key }
}

/** The id of a link that stopped working, kept without its key so its notes can still be reached. */
export async function loadRevokedId(): Promise<string | undefined> {
  const value: unknown = await get(LINK_KEY)
  if (!isRecord(value) || typeof value.id !== 'string' || value.key !== undefined) return undefined
  return ID_PATTERN.test(value.id) ? value.id : undefined
}

export function saveLink(link: ParsedLink): Promise<void> {
  return set(LINK_KEY, { id: link.id, key: link.key, addedAtISO: new Date().toISOString() })
}

/** Notes are kept. The saved link loses its key only if it is still this one: another tab may have opened another. */
export async function clearLinkAndSnapshot(id: string): Promise<void> {
  await update<unknown>(LINK_KEY, (value) => (isRecord(value) && value.id === id ? { id } : value))
  await delMany([snapshotKey(id), LEGACY_SNAPSHOT_KEY])
}

export async function loadSnapshot(id: string): Promise<SnapshotV1 | undefined> {
  const value: unknown = await get(snapshotKey(id))
  return isSnapshotV1(value) ? value : undefined
}

export async function saveSnapshot(id: string, snapshot: SnapshotV1): Promise<void> {
  await set(snapshotKey(id), snapshot)
  await del(LEGACY_SNAPSHOT_KEY)
}

export async function loadNotes(id: string): Promise<SponsorNotes> {
  // A synchronous hand-off survives a reload or close before IndexedDB finishes committing.
  const pending = pendingNotesKey(id)
  let held: unknown
  try {
    const text = localStorage.getItem(pending)
    if (text) held = JSON.parse(text)
  } catch {
    // Storage may be unavailable; IndexedDB below is still tried.
  }
  if (isSponsorNotes(held)) {
    void set(notesKey(id), held)
      .then(() => { try { if (localStorage.getItem(pending) === JSON.stringify(held)) localStorage.removeItem(pending) } catch { /* stay in the pending copy */ } })
      .catch(() => {})
    return held
  }
  const value: unknown = await get(notesKey(id))
  return isSponsorNotes(value) ? value : {}
}

export function saveNotes(id: string, notes: SponsorNotes): Promise<void> {
  const pending = pendingNotesKey(id)
  let text: string | undefined
  try {
    text = JSON.stringify(notes)
    localStorage.setItem(pending, text)
  } catch {
    // Quota or a blocked local store: the IndexedDB write is still the primary copy.
  }
  return set(notesKey(id), notes).then(() => {
    try {
      if (text !== undefined && localStorage.getItem(pending) === text) localStorage.removeItem(pending)
    } catch {
      // A new edit or blocked storage can leave the hand-off for the next open.
    }
  })
}

/** Only for saving to a file. Never shown, never merged by itself, never deleted. */
export async function loadLegacyNotes(): Promise<SponsorNotes> {
  const value: unknown = await get(LEGACY_NOTES_KEY)
  return isSponsorNotes(value) ? value : {}
}

export async function loadLastBackupISO(id: string): Promise<string | undefined> {
  const value: unknown = await get(backupKey(id))
  return typeof value === 'string' ? value : undefined
}

export function saveLastBackupISO(id: string, iso: string): Promise<void> {
  return set(backupKey(id), iso)
}
