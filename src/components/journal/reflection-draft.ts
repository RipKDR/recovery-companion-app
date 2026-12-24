import { useRecoveryStore } from '@/store'
import type { Reflection, ReflectionDraft } from '@/store/types'
import { getTodayDateKey } from '@/lib/time'
import { toMeetingRecord } from '@/components/meetings/types'

export const hasWords = (draft: ReflectionDraft | undefined) =>
  [draft?.spoke, draft?.share, draft?.label].some((text) => text?.trim())

export const draftFrom = ({ date, spoke, share, label, meetingId, meetingName }: Reflection): ReflectionDraft => ({
  date,
  spoke,
  share,
  label,
  meetingId,
  meetingName,
})

/**
 * Gets the "new" draft ready, from a meeting when one is named. The id can come from the address, so it is only ever
 * looked up. Words already in the draft stay as they are: a meeting is added only when the draft has none. True when
 * they belong to a different meeting.
 */
export function startReflection(meetingId: string | null): boolean {
  const { reflectionDrafts, setReflectionDraft, meetings, meetingCache, profile } = useRecoveryStore.getState()
  const found = meetingId ? [...(meetings || []), ...(meetingCache?.meetings ?? [])].find((meeting) => meeting.id === meetingId) : undefined
  const meeting = found && toMeetingRecord(found)
  const link = meeting && { meetingId: meeting.id, meetingName: meeting.name || 'Meeting' }
  const draft = reflectionDrafts.new
  if (!draft || !hasWords(draft)) {
    const today = getTodayDateKey(profile?.timezone)
    // A logged meeting carries the day it was on. A listing carries none.
    const date = /^\d{4}-\d{2}-\d{2}$/.test(meeting?.date ?? '') && meeting!.date <= today ? meeting!.date : today
    setReflectionDraft('new', { date, spoke: '', ...link })
    return false
  }
  if (link && !draft.meetingId) setReflectionDraft('new', { ...draft, ...link })
  return Boolean(link && draft.meetingId && draft.meetingId !== link.meetingId)
}
