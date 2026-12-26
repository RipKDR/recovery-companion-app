import { useEffect } from 'react'
import { useLocalClock } from '@/hooks/use-local-clock'
import { useRecoveryStore } from '@/store'
import { seedsReached, visitorsReached } from './garden'

/** Puts a seed or a visitor in the garden as soon as it is reached, so nothing later can take it back. Shows nothing. */
export function GardenWatcher() {
  const profile = useRecoveryStore((state) => state.profile)
  const meetings = useRecoveryStore((state) => state.meetings)
  const fellowshipContacts = useRecoveryStore((state) => state.fellowshipContacts)
  const stepAnswers = useRecoveryStore((state) => state.stepAnswers)
  const stepBooks = useRecoveryStore((state) => state.stepBooks)
  const journalEntries = useRecoveryStore((state) => state.journalEntries)
  const reflections = useRecoveryStore((state) => state.reflections)
  const garden = useRecoveryStore((state) => state.garden)
  const addToGarden = useRecoveryStore((state) => state.addToGarden)
  const now = useLocalClock()

  useEffect(() => {
    addToGarden({
      seeds: seedsReached({ profile }, now),
      visitors: visitorsReached({ profile, meetings, fellowshipContacts, stepAnswers, stepBooks, journalEntries, reflections, garden }),
    })
  }, [profile, meetings, fellowshipContacts, stepAnswers, stepBooks, journalEntries, reflections, garden, now, addToGarden])

  return null
}
