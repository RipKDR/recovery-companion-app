import { useMemo } from 'react'
import { useRecoveryStore, type VoiceNote } from '@/store'
import type { Look } from '@/store/types'
import { friendsFrom, sameLook, type Friend } from './friends'

/** Settles on one look for a friend, on every voice that has it, so removing one of those voices does not change their face. */
export function keepLook(friend: Friend, look: Look | undefined) {
  const lookKeptAtISO = new Date().toISOString()
  for (const note of friend.notes) if (note.look && sameLook(note.look, look)) useRecoveryStore.getState().updateVoiceNote(note.id, { lookKeptAtISO })
}

/** Everyone whose voice is kept here, and how each of them looks. Nobody in discreet mode. */
export function useFriends() {
  const voiceNotes = useRecoveryStore((state) => state.voiceNotes)
  const discreet = useRecoveryStore((state) => state.settings.discreetMode)
  return useMemo(() => {
    const friends: Friend[] = discreet ? [] : friendsFrom(voiceNotes)
    const byNote = new Map(friends.flatMap((friend) => friend.notes.map((note) => [note.id, friend] as const)))
    return {
      friends,
      friendOf: (note: VoiceNote) => byNote.get(note.id),
      lookOfContact: (contactId: string) => friends.find((friend) => friend.key === contactId)?.look,
    }
  }, [voiceNotes, discreet])
}
