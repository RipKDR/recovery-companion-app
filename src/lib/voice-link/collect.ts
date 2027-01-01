// Brings waiting voices onto the phone, and retries closing links that could not be closed. Member app only.
import { deleteMedia, getMedia, putMedia } from '@/lib/media'
import { base64UrlToBytes, bytesToBuffer } from '@/lib/sponsor-link/format'
import { readLook } from '@/components/avatar/catalogue'
import { earnedKeytags } from '@/components/home/keytags'
import { parseCleanDate } from '@/lib/time'
import { storageManager } from '@/lib/storage'
import { wipeCount } from '@/lib/wipe'
import { saveOrRevert, useRecoveryStore } from '@/store'
import { STORE_NAME } from '@/store/state'
import type { VoiceLink, VoiceNote } from '@/store/types'
import { closeMailbox, deleteNote, fetchNote, listNotes } from './client'
import { NOTE_NAME_PATTERN, openNote } from './format'

const EVERY_MS = 60_000
/** A recovery index, not a skip list. It puts a note back if a stale tab overwrites the main store. */
const KEPT = 'rc-voice-kept'
/** Only voices the member removed. These are never fetched back. */
const REMOVED = 'rc-voice-removed'
const removedNow = new Set<string>()
let lastRun = 0
let running = false
let followUp: number | undefined

function removedNames(): string[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(REMOVED) ?? '[]')
    return Array.isArray(value) ? value.filter((name): name is string => typeof name === 'string' && NOTE_NAME_PATTERN.test(name)) : []
  } catch {
    return []
  }
}

function isRemoved(name: string): boolean {
  return removedNow.has(name) || removedNames().includes(name)
}

function isVoiceNote(value: unknown): value is VoiceNote {
  if (typeof value !== 'object' || value === null) return false
  const note = value as Partial<VoiceNote>
  return typeof note.id === 'string' && typeof note.from === 'string' && typeof note.tagId === 'string' &&
    typeof note.mediaId === 'string' && typeof note.duration === 'number' && typeof note.remoteName === 'string' &&
    NOTE_NAME_PATTERN.test(note.remoteName) && (note.source === 'link' || note.source === 'here' || note.source === 'file') &&
    typeof note.receivedAtISO === 'string' && typeof note.updatedAtISO === 'string'
}

function keptVoices(): Record<string, VoiceNote> {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(KEPT) ?? '{}')
    if (typeof value !== 'object' || value === null || Array.isArray(value)) return {}
    return Object.fromEntries(Object.entries(value).filter(([, note]) => isVoiceNote(note)))
  } catch {
    return {}
  }
}

function forgetKept(name: string) {
  try {
    const all = keptVoices()
    delete all[name]
    localStorage.setItem(KEPT, JSON.stringify(all))
  } catch {
    // The removed name still stops a fetch in this session.
  }
}

/** Written before the store, so an interrupted save can be put back without another recording or an orphan. */
function keepForRecovery(note: VoiceNote): boolean {
  const name = note.remoteName
  if (!name) return false
  try {
    const all = keptVoices()
    const old = all[name]
    if (old?.updatedAtISO === note.updatedAtISO && old.mediaId === note.mediaId) return true
    all[name] = note
    localStorage.setItem(KEPT, JSON.stringify(all))
    return true
  } catch {
    // Without the recovery index a stale tab could erase the only copy after the server one goes.
    return false
  }
}

/** Called only after the local removal has been saved. */
export function markVoiceRemoved(note: Pick<VoiceNote, 'remoteName'>) {
  if (!note.remoteName) return
  removedNow.add(note.remoteName)
  forgetKept(note.remoteName)
  try {
    localStorage.setItem(REMOVED, JSON.stringify([...new Set([...removedNames(), note.remoteName])].slice(-200)))
  } catch {
    // The in-memory tombstone still covers this session.
  }
}

/** Read the durable record, never the Zustand snapshot another tab may have overwritten. */
async function savedVoice(name: string): Promise<VoiceNote | null> {
  const stored = await storageManager.getItem(STORE_NAME)
  if (stored === null) return null
  const record = JSON.parse(stored) as { state?: { voiceNotes?: Record<string, VoiceNote> } } | null
  return Object.values(record?.state?.voiceNotes ?? {}).find((note) => note?.remoteName === name) ?? null
}

async function hasRecording(note: VoiceNote): Promise<boolean> {
  return ((await getMedia(note.mediaId))?.size ?? 0) > 0
}

async function saveVoice(note: VoiceNote): Promise<boolean> {
  return saveOrRevert(() => {
    useRecoveryStore.setState((state) => {
      const voiceNotes = Object.fromEntries(Object.entries(state.voiceNotes).filter(([, other]) => other.remoteName !== note.remoteName))
      voiceNotes[note.id] = note
      return { voiceNotes }
    })
  })
}

/** A server delete is not the end of recovery: an old tab can still write its old whole-store snapshot afterwards. */
async function restoreKeptVoices() {
  // The index was read before any wait. If member data was deleted since, none of it belongs to whoever is here now.
  const before = wipeCount()
  for (const note of Object.values(keptVoices())) {
    const name = note.remoteName
    if (!name || isRemoved(name) || !useRecoveryStore.getState().onboardingComplete) continue
    const saved = await savedVoice(name)
    if (wipeCount() !== before) return
    if (saved) {
      keepForRecovery(saved)
      continue
    }
    if (!useRecoveryStore.getState().onboardingComplete) return
    await saveVoice(note)
  }
}

/** Where a new voice hangs unless the member says otherwise. */
export function newestTagId(): string {
  const cleanDate = useRecoveryStore.getState().profile?.cleanDate
  const clean = cleanDate ? parseCleanDate(cleanDate) : null
  return (clean && earnedKeytags(clean, new Date()).at(-1)?.id) || 'welcome'
}

/** Still wanted? Turned off, or everything deleted, while a request was out: then nothing from it is kept. */
function current(link: VoiceLink): boolean {
  const now = useRecoveryStore.getState().voiceLinks[link.id]
  return now !== undefined && !now.stopRequested
}

function laterPass() {
  if (followUp !== undefined) return
  followUp = window.setTimeout(() => {
    followUp = undefined
    if (document.hidden) return
    lastRun = 0
    void collectVoices()
  }, EVERY_MS)
}

async function collectLink(link: VoiceLink) {
  const key = base64UrlToBytes(link.key)
  if (!key) return
  // Checked after every wait and before every write: a wipe mid-pass must not rebuild the recovery index or the notes.
  const before = wipeCount()
  const live = () => wipeCount() === before && current(link)
  for (const name of (await listNotes(link)) ?? []) {
    if (!live()) return
    if (isRemoved(name)) {
      // Forgetting rewrites the index, so a wipe during the delete must leave it gone.
      if ((await deleteNote(link, name)) && live()) forgetKept(name)
      continue
    }

    const saved = await savedVoice(name)
    const savedHasRecording = saved !== null && (await hasRecording(saved))
    if (!live()) return
    if (saved && savedHasRecording) {
      // Never on the pass that first saves. This read-back and the recording must both be real.
      if (keepForRecovery(saved)) await deleteNote(link, name)
      continue
    }

    const previous = keptVoices()[name]
    const local = Object.values(useRecoveryStore.getState().voiceNotes).find((note) => note.remoteName === name)
    const existing = saved ?? previous ?? local
    if (!saved && existing && (await hasRecording(existing))) {
      if (!live()) return
      // A stale tab erased the record, not the sound. Put the same record and media id back.
      if (keepForRecovery(existing)) await saveVoice(existing)
      continue
    }

    const sealed = await fetchNote(link, name)
    if (sealed === null) return
    const opened = sealed === 'missing' ? null : await openNote(key, link.id, sealed)
    if (!opened) {
      if (sealed !== 'missing') await deleteNote(link, name)
      continue
    }
    if (isRemoved(name)) {
      await deleteNote(link, name)
      continue
    }

    const mediaId = await putMedia(new Blob([bytesToBuffer(opened.audio)], { type: opened.type }))
    if (!live()) {
      await deleteMedia(mediaId)
      return
    }
    // Another tab may have finished while this one was fetching. Its copy wins and this new media is not orphaned.
    const latest = await savedVoice(name)
    const latestHasRecording = latest !== null && (await hasRecording(latest))
    if (!live()) {
      await deleteMedia(mediaId)
      return
    }
    if (latest && latestHasRecording) {
      keepForRecovery(latest)
      await deleteMedia(mediaId)
      continue
    }

    const base = latest ?? existing
    const nowISO = new Date().toISOString()
    const look = readLook(opened.look)
    const note: VoiceNote = base ? { ...base, look: base.look ?? look, mediaId, updatedAtISO: nowISO } : {
      id: `voice_${crypto.randomUUID()}`,
      from: link.name,
      contactId: link.contactId || undefined,
      tagId: newestTagId(),
      mediaId,
      duration: opened.duration,
      source: 'link',
      remoteName: name,
      look,
      receivedAtISO: nowISO,
      updatedAtISO: nowISO,
    }
    if (!keepForRecovery(note)) {
      await deleteMedia(mediaId)
      return
    }
    if (!(await saveVoice(note))) {
      if (!live()) {
        await deleteMedia(mediaId)
        return
      }
      if (previous) keepForRecovery(previous)
      else forgetKept(name)
      await deleteMedia(mediaId)
      return
    }
    // The next open, visibility change, or this timer does the read-back and frees the waiting slot.
    laterPass()
  }
}

/** Asks the server to close; keeps the link, marked, until it has. */
export async function stopVoiceLink(link: VoiceLink): Promise<boolean> {
  const { setVoiceLink, removeVoiceLink } = useRecoveryStore.getState()
  // Marked first: closing the app mid-request must not leave it looking live.
  if (!link.stopRequested) setVoiceLink({ ...link, stopRequested: true })
  const closed = await closeMailbox(link)
  if (closed && useRecoveryStore.getState().voiceLinks[link.id]) removeVoiceLink(link.id)
  return closed
}

export function stopVoiceLinksFor(contactId: string) {
  for (const link of Object.values(useRecoveryStore.getState().voiceLinks)) {
    if (link.contactId === contactId) void stopVoiceLink(link)
  }
}

export async function collectVoices(): Promise<void> {
  if (running) return
  running = true
  try {
    await restoreKeptVoices()
    const links = Object.values(useRecoveryStore.getState().voiceLinks)
    if (!links.length || !navigator.onLine || Date.now() - lastRun < EVERY_MS) return
    lastRun = Date.now()
    const run = async () => {
      for (const link of links) {
        if (link.stopRequested) await stopVoiceLink(link)
        else await collectLink(link)
      }
    }
    // Another tab already collecting is enough.
    if (navigator.locks) await navigator.locks.request('rc-voice-collect', { ifAvailable: true }, async (lock) => (lock ? run() : undefined))
    else await run()
  } catch {
    // Tried again the next time the app is looked at.
  } finally {
    running = false
  }
}

/** On open and whenever the app comes back into view. Sends nothing while there are no links. */
export function startVoiceCollector(): () => void {
  const wake = () => {
    if (!document.hidden && useRecoveryStore.persist.hasHydrated()) void collectVoices()
  }
  const unsubscribe = useRecoveryStore.persist.onFinishHydration(wake)
  document.addEventListener('visibilitychange', wake)
  window.addEventListener('online', wake)
  wake()
  return () => {
    unsubscribe()
    document.removeEventListener('visibilitychange', wake)
    window.removeEventListener('online', wake)
    if (followUp !== undefined) window.clearTimeout(followUp)
    followUp = undefined
  }
}
