import { readStayedClean, type StayedCleanAnswer } from '@/components/home/check-in-data'
import type { DailyCard } from '@/store/types'

/** What the member just did. Without one, the page was opened from Resources. */
export type ComingBackFrom = 'date' | 'day'
export const comingBack = (from: ComingBackFrom) => `/coming-back?from=${from}`

/** The evening's answer became "No" with this save. Saving that evening again later says nothing new. */
export const newlyUsed = (saved: DailyCard | undefined, answer: StayedCleanAnswer) =>
  answer === 'no' && !(saved?.eveningCompleted && readStayedClean(saved) === 'no')
