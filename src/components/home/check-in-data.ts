import type { DailyCard, StayedCleanAnswer, StayedConnected } from '@/store/types'

export type { StayedCleanAnswer, StayedConnected }

export function partOfDay(hour: number): 'morning' | 'midday' | 'evening' {
  if (hour < 12) return 'morning'
  if (hour < 17) return 'midday'
  return 'evening'
}

export const NOT_CONNECTED: StayedConnected = { meetings: false, sponsor: false, recoveryFriends: false }

export const INTENTIONS: readonly { value: string; label: string }[] = [
  { value: 'stay-clean', label: 'Stay clean' },
  { value: 'stay-connected', label: 'Stay connected' },
  { value: 'be-gentle', label: 'Be gentle with myself' },
]

export const MOOD_LABELS: readonly string[] = ['Low', 'Okay', 'Good', 'Great', 'Excellent']

function isStayedCleanAnswer(value: unknown): value is StayedCleanAnswer {
  return value === 'yes' || value === 'no' || value === 'close-call'
}

/** Accepts the original's string answer, or the store's current boolean. */
export function readStayedClean(card: DailyCard | undefined): StayedCleanAnswer | undefined {
  const value: unknown = card?.eveningStayedClean
  if (isStayedCleanAnswer(value)) return value
  if (value === true) return 'yes'
  if (value === false) return 'no'
  return undefined
}

/** Accepts the original's { meetings, sponsor, recoveryFriends } object; the store's boolean maps to "not set". */
export function readStayedConnected(card: DailyCard | undefined): StayedConnected {
  const value: unknown = card?.eveningStayedConnected
  if (typeof value !== 'object' || value === null) return NOT_CONNECTED
  const flag = (key: keyof StayedConnected) => key in value && Reflect.get(value, key) === true
  return { meetings: flag('meetings'), sponsor: flag('sponsor'), recoveryFriends: flag('recoveryFriends') }
}

/** One line for a finished morning, as it reads on Home: the intention in the member's words. */
export function morningSummary(card: DailyCard | undefined): string | undefined {
  if (!card?.morningCompleted || !card.morningIntention) return undefined
  if (card.morningIntention === 'custom') return card.morningIntentionCustom?.trim() || 'In my own words'
  return INTENTIONS.find((item) => item.value === card.morningIntention)?.label
}

export function middaySummary(card: DailyCard | undefined): string | undefined {
  const pulse = card?.middayPulseCheck
  if (!card?.middayCompleted || !pulse) return undefined
  const mood = pulse.mood === undefined ? undefined : MOOD_LABELS[pulse.mood - 1]
  const craving = pulse.craving === undefined ? undefined : pulse.craving === 0 ? 'No cravings' : `Cravings ${pulse.craving} of 10`
  if (!mood) return craving ?? 'Check-in saved'
  return `Mood ${mood.toLowerCase()}${craving ? `, ${craving.toLowerCase()}` : ''}`
}

export function eveningSummary(card: DailyCard | undefined): string | undefined {
  if (!card?.eveningCompleted) return undefined
  const clean = readStayedClean(card)
  const connected = readStayedConnected(card)
  const day = clean === 'yes' ? 'Stayed clean' : clean === 'close-call' ? 'A close call' : clean === 'no' ? 'A hard day' : 'Done'
  const people = [connected.meetings && 'a meeting', connected.sponsor && 'my sponsor', connected.recoveryFriends && 'friends']
    .filter(Boolean)
    .join(', ')
  return people ? `${day}, with ${people}` : day
}
