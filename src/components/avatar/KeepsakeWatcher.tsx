import { useEffect } from 'react'
import { useLocalClock } from '@/hooks/use-local-clock'
import { useRecoveryStore } from '@/store'
import { keepsakesReached } from './keepsakes'

/** Puts a keepsake in the drawer as soon as it is reached, so a later change of clean date finds it already there. Shows nothing. */
export function KeepsakeWatcher() {
  const profile = useRecoveryStore((state) => state.profile)
  const meetings = useRecoveryStore((state) => state.meetings)
  const fellowshipContacts = useRecoveryStore((state) => state.fellowshipContacts)
  const stepAnswers = useRecoveryStore((state) => state.stepAnswers)
  const stepBooks = useRecoveryStore((state) => state.stepBooks)
  const findKeepsakes = useRecoveryStore((state) => state.findKeepsakes)
  const now = useLocalClock()

  useEffect(() => {
    findKeepsakes(keepsakesReached({ profile, meetings, fellowshipContacts, stepAnswers, stepBooks }, now))
  }, [profile, meetings, fellowshipContacts, stepAnswers, stepBooks, now, findKeepsakes])

  return null
}
