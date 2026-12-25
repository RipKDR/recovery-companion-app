// Brings waiting voices onto the phone, and retries closing links that could not be closed. Member app only.
import { deleteMedia, putMedia } from '@/lib/media'
import { base64UrlToBytes, bytesToBuffer } from '@/lib/sponsor-link/format'
import { earnedKeytags } from '@/components/home/keytags'
import { parseCleanDate } from '@/lib/time'
import { saveOrRevert, useRecoveryStore } from '@/store'
import type { VoiceLink } from '@/store/types'
import { closeMailbox, deleteNote, fetchNote, listNotes } from './client'
import { openNote } from './format'

const EVERY_MS = 60_000
/** Names already brought in. Outlives the note itself, so one the member removed is never fetched back. */
const COLLECTED = 'rc-voice-collected'
let lastRun = 0
let running = false

function collected(): string[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(COLLECTED) ?? '[]')
    return Array.isArray(value) ? value.filter((name): name is string => typeof name === 'string') : []
  } catch {
    return []
  }
}

function remember(name: string) {
  try {
    localStorage.setItem(COLLECTED, JSON.stringify([...collected(), name].slice(-200)))
  } catch {
    // The note record names it too; only a removed note could then come back.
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

async function collectLink(link: VoiceLink) {
  const key = base64UrlToBytes(link.key)
  if (!key) return
  for (const name of (await listNotes(link)) ?? []) {
    if (!current(link)) return
    const have = collected().includes(name) || Object.values(useRecoveryStore.getState().voiceNotes).some((note) => note.remoteName === name)
    if (have) {
      await deleteNote(link, name)
      continue
    }
    const sealed = await fetchNote(link, name)
    if (sealed === null) return
    const note = sealed === 'missing' ? null : await openNote(key, link.id, sealed)
    if (!note) {
      await deleteNote(link, name)
      continue
    }
    const mediaId = await putMedia(new Blob([bytesToBuffer(note.audio)], { type: note.type }))
    if (!current(link)) {
      await deleteMedia(mediaId)
      return
    }
    let added = ''
    const saved = await saveOrRevert(() => {
      added = useRecoveryStore.getState().addVoiceNote({
        from: link.name,
        contactId: link.contactId || undefined,
        tagId: newestTagId(),
        mediaId,
        duration: note.duration,
        source: 'link',
        remoteName: name,
      })
    })
    // Not kept, so it stays on the server for next time.
    if (!saved) {
      // saveOrRevert keeps a record that others changed meanwhile. It must not outlive its recording.
      useRecoveryStore.getState().removeVoiceNote(added)
      await deleteMedia(mediaId)
      return
    }
    remember(name)
    await deleteNote(link, name)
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
  const links = Object.values(useRecoveryStore.getState().voiceLinks)
  if (!links.length || running || !navigator.onLine || Date.now() - lastRun < EVERY_MS) return
  lastRun = Date.now()
  running = true
  const run = async () => {
    for (const link of links) {
      if (link.stopRequested) await stopVoiceLink(link)
      else await collectLink(link)
    }
  }
  try {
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
  }
}
