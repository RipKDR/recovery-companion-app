import { del, get, set } from 'idb-keyval'
import {
  ID_PATTERN,
  KEY_PATTERN,
  isSnapshotV1,
  isSponsorNotes,
  type ParsedLink,
  type SnapshotV1,
  type SponsorNotes,
} from './format'

/** Sponsor side only. Everything here lives in the sponsor's browser and is never uploaded. */
const LINK_KEY = 'sponsor-view:link'
const SNAPSHOT_KEY = 'sponsor-view:snapshot'
const NOTES_KEY = 'sponsor-view:notes'
const BACKUP_KEY = 'sponsor-view:last-backup'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export async function loadLink(): Promise<ParsedLink | undefined> {
  const value: unknown = await get(LINK_KEY)
  if (!isRecord(value) || typeof value.id !== 'string' || typeof value.key !== 'string') return undefined
  if (!ID_PATTERN.test(value.id) || !KEY_PATTERN.test(value.key)) return undefined
  return { id: value.id, key: value.key }
}

export function saveLink(link: ParsedLink): Promise<void> {
  return set(LINK_KEY, { id: link.id, key: link.key, addedAtISO: new Date().toISOString() })
}

/** Notes are kept: they are keyed by question, not by link. */
export async function clearLinkAndSnapshot(): Promise<void> {
  await del(LINK_KEY)
  await del(SNAPSHOT_KEY)
}

export function clearSnapshot(): Promise<void> {
  return del(SNAPSHOT_KEY)
}

export async function loadSnapshot(): Promise<SnapshotV1 | undefined> {
  const value: unknown = await get(SNAPSHOT_KEY)
  return isSnapshotV1(value) ? value : undefined
}

export function saveSnapshot(snapshot: SnapshotV1): Promise<void> {
  return set(SNAPSHOT_KEY, snapshot)
}

export async function loadNotes(): Promise<SponsorNotes> {
  const value: unknown = await get(NOTES_KEY)
  return isSponsorNotes(value) ? value : {}
}

export function saveNotes(notes: SponsorNotes): Promise<void> {
  return set(NOTES_KEY, notes)
}

export async function loadLastBackupISO(): Promise<string | undefined> {
  const value: unknown = await get(BACKUP_KEY)
  return typeof value === 'string' ? value : undefined
}

export function saveLastBackupISO(iso: string): Promise<void> {
  return set(BACKUP_KEY, iso)
}
