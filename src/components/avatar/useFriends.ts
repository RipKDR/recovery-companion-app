import { useMemo } from 'react'
import { useRecoveryStore, type VoiceNote } from '@/store'
import { friendsFrom, type Friend } from './friends'

/** Everyone whose voice is kept here, and how each of them looks. Nobody in discreet mode. */
export function useFriends() {
  const voiceNotes = useRecoveryStore((state) => state.voiceNotes)
  const discreet = useRecoveryStore((state) => state.settings.discreetMode)
  return useMemo(() => {
    const friends: Friend[] = discreet ? [] : friendsFrom(voiceNotes)
    const byNote = new Map(friends.flatMap((friend) => friend.notes.map((note) => [note.id, friend] as const)))
    return {
      friends,
      lookOf: (note: VoiceNote) => byNote.get(note.id)?.look,
      lookOfContact: (contactId: string) => friends.find((friend) => friend.key === contactId)?.look,
    }
  }, [voiceNotes, discreet])
}
