import { useMemo } from 'react'
import { useRecoveryStore } from '@/store'
import { toMeetingRecord, type MeetingRecord } from './types'

/**
 * Favourite meetings (saved first, then cached BMLT results).
 * The original selected `getFavoriteMeetings()` directly, which returns a new array each render and
 * crashed the page with React error #185; this derives from the raw fields instead.
 */
export function useFavoriteMeetings(): MeetingRecord[] {
  const meetings = useRecoveryStore((s) => s.meetings)
  const meetingCache = useRecoveryStore((s) => s.meetingCache)
  const getFavoriteMeetings = useRecoveryStore((s) => s.getFavoriteMeetings)
  return useMemo(
    () => getFavoriteMeetings().map(toMeetingRecord),
    // meetings and meetingCache are the getter's inputs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [meetings, meetingCache, getFavoriteMeetings],
  )
}

/** All saved or cached meetings with a reminder on, derived the same way. */
export function useMeetingsWithReminders(): MeetingRecord[] {
  const meetings = useRecoveryStore((s) => s.meetings)
  const meetingCache = useRecoveryStore((s) => s.meetingCache)
  const getMeetingsWithReminders = useRecoveryStore((s) => s.getMeetingsWithReminders)
  return useMemo(
    () => getMeetingsWithReminders().map(toMeetingRecord),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [meetings, meetingCache, getMeetingsWithReminders],
  )
}

/**
 * The meeting as the store holds it now, so a sheet opened from a search result shows the star and reminder set since;
 * the record passed in when the store has no copy.
 */
export function useLiveMeeting(meeting: MeetingRecord | null): MeetingRecord | null {
  const meetings = useRecoveryStore((s) => s.meetings)
  const meetingCache = useRecoveryStore((s) => s.meetingCache)
  return useMemo(() => {
    if (!meeting) return null
    const stored =
      (meetings || []).find((candidate) => candidate.id === meeting.id) ??
      meetingCache?.meetings.find((candidate) => candidate.id === meeting.id)
    return stored ? { ...meeting, ...toMeetingRecord(stored) } : meeting
  }, [meeting, meetings, meetingCache])
}
