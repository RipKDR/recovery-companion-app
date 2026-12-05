import { useRecoveryStore } from '@/store'
import type { Meeting } from '@/store/types'

// ponytail: the store has no addMeeting/deleteMeeting action yet, so the meeting log writes `meetings` directly,
// as the original did. Replace both with store actions once they exist.
export function appendLoggedMeeting(meeting: Meeting) {
  useRecoveryStore.setState((state) => ({ meetings: [...(state.meetings || []), meeting] }))
}

export function removeLoggedMeeting(meetingId: string) {
  useRecoveryStore.setState((state) => ({ meetings: (state.meetings || []).filter((meeting) => meeting.id !== meetingId) }))
}
