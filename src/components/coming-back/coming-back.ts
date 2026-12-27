import { readStayedClean, type StayedCleanAnswer } from '@/components/home/check-in-data'
import type { DailyCard } from '@/store/types'

/** What the member just did. Without one, the page was opened from Resources. */
export type ComingBackFrom = 'date' | 'day'
export const comingBack = (from: ComingBackFrom) => `/coming-back?from=${from}`

const YEAR_MS = 365 * 86_400_000

/**
 * A later clean date is someone starting again. A new date more than a year old is someone fixing an old date, and
 * nothing about it is news. `YYYY-MM-DD` days, so a changed hour is never a new start.
 */
export function startsAgain(before: string, after: string, today: string): boolean {
  return Boolean(before) && after > before && Date.parse(today) - Date.parse(after) <= YEAR_MS
}

/** The evening's answer became "No" with this save. Saving that evening again later says nothing new. */
export const newlyUsed = (saved: DailyCard | undefined, answer: StayedCleanAnswer) =>
  answer === 'no' && !(saved?.eveningCompleted && readStayedClean(saved) === 'no')
