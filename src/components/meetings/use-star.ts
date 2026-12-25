import { useCallback, useMemo } from 'react'
import { haptics } from '@/lib/haptics'
import { useRecoveryStore } from '@/store'
import type { MeetingRecord } from './types'

/** Which meetings are starred, and a way to star one straight from NA's list. */
export function useStar(): { starred: ReadonlySet<string>; toggleStar: (meeting: MeetingRecord) => void } {
  const meetings = useRecoveryStore((state) => state.meetings)
  const cache = useRecoveryStore((state) => state.meetingCache)
  const starred = useMemo(
    () => new Set([...meetings, ...(cache?.meetings ?? [])].filter((meeting) => meeting.isFavorite && !meeting.date).map(({ id }) => id)),
    [meetings, cache],
  )
  const toggleStar = useCallback((meeting: MeetingRecord) => {
    const { isFavoriteMeeting, keepMeeting, addFavoriteMeeting, removeFavoriteMeeting } = useRecoveryStore.getState()
    if (isFavoriteMeeting(meeting.id)) {
      removeFavoriteMeeting(meeting.id)
      haptics.light()
      return
    }
    keepMeeting(meeting)
    addFavoriteMeeting(meeting.id)
    haptics.success()
  }, [])
  return { starred, toggleStar }
}
