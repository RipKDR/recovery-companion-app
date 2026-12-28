import type { Look, VoiceNote } from '@/store/types'

/** Someone whose voice the member keeps. */
export interface Friend {
  key: string
  name: string
  /** Newest first. */
  notes: VoiceNote[]
  /** The look the member goes by for them. Absent when they have never chosen one. */
  look?: Look
  /** One note for each different look they have sent, oldest first. */
  looks: VoiceNote[]
}

/** Matched by the contact it came through. A typed name is only ever the same as the same typed name. */
const friendKey = (note: VoiceNote) => note.contactId || `name:${note.from.trim().toLowerCase()}`

export const sameLook = (a: Look | undefined, b: Look | undefined) => JSON.stringify(a) === JSON.stringify(b)

/**
 * Everyone who has left a voice, whoever came first leading, so a patch keeps its place. A look can be sent by anyone
 * holding the link, so a new one never replaces the one already there by itself: the member chooses.
 */
export function friendsFrom(voiceNotes: Record<string, VoiceNote>): Friend[] {
  const byPerson = new Map<string, VoiceNote[]>()
  for (const note of Object.values(voiceNotes).sort((a, b) => a.receivedAtISO.localeCompare(b.receivedAtISO))) {
    const key = friendKey(note)
    byPerson.set(key, [...(byPerson.get(key) ?? []), note])
  }
  return [...byPerson].map(([key, oldestFirst]) => {
    const withLook = oldestFirst.filter((note) => note.look)
    const kept = withLook.filter((note) => note.lookKeptAtISO).sort((a, b) => (a.lookKeptAtISO ?? '').localeCompare(b.lookKeptAtISO ?? '')).at(-1)
    const look = (kept ?? withLook[0])?.look
    const looks = withLook.filter((note, i) => withLook.findIndex((other) => sameLook(other.look, note.look)) === i)
    const notes = [...oldestFirst].reverse()
    return { key, name: notes[0]?.from ?? '', notes, look, looks }
  })
}

export const initialsOf = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => [...part][0]?.toUpperCase() ?? '')
    .join('')
