import { earnedKeytags } from '@/components/home/keytags'
import { parseCleanDate } from '@/lib/time'
import type { RecoveryData } from '@/store/state'
import { everyStepAnswer } from '@/store/step-books'

export interface KeepsakeSpec {
  id: string
  label: string
  /** Where it came from, said once beside it. */
  from: string
  /** Where it goes. The figure has one of each, so putting one on takes the other off. */
  slot: 'head' | 'neck' | 'over' | 'lapel' | 'hand'
  /** The part of the figure's drawing that holds it. */
  view: string
}

/**
 * Things found along the way. Each marks a keytag reached or something done once. Never a streak, a total, how often the
 * app is opened, or anything from a hard day.
 */
export const KEEPSAKES: readonly KeepsakeSpec[] = [
  { id: 'pin', label: 'Enamel pin', from: 'From your first day', slot: 'lapel', view: '146 346 52 52' },
  { id: 'tote', label: 'Canvas tote', from: 'From the first meeting you logged', slot: 'hand', view: '76 430 116 140' },
  { id: 'notebook', label: 'Notebook', from: 'From your first step answer', slot: 'hand', view: '100 412 92 116' },
  { id: 'sprig', label: 'Sprig of wattle', from: 'From the first person you saved', slot: 'lapel', view: '142 330 66 76' },
  { id: 'scarf', label: 'Wool scarf', from: 'From 30 days', slot: 'neck', view: '146 254 146 214' },
  { id: 'beanie', label: 'Beanie', from: 'From 90 days', slot: 'head', view: '116 6 200 142' },
  { id: 'jacket', label: 'Work jacket', from: 'From one year', slot: 'over', view: '76 246 284 306' },
]

type KeepsakeSources = Pick<RecoveryData, 'profile' | 'meetings' | 'fellowshipContacts' | 'stepAnswers' | 'stepBooks'>

/** Every keepsake the member's record reaches today. The store adds these to what was found before and never takes one away. */
export function keepsakesReached({ profile, meetings, fellowshipContacts, stepAnswers, stepBooks }: KeepsakeSources, now: Date): string[] {
  const clean = parseCleanDate(profile?.cleanDate, now.getTime())
  const tags = new Set(clean ? earnedKeytags(clean, now).map((tag) => tag.id) : [])
  const reached: Record<string, boolean> = {
    pin: tags.has('welcome'),
    // A starred listing has no date; a meeting they went to does.
    tote: meetings.some((meeting) => Boolean(meeting.date)),
    notebook: everyStepAnswer({ stepAnswers, stepBooks }).some((answer) => Boolean(answer.answer.trim())),
    sprig: Object.keys(fellowshipContacts).length > 0,
    scarf: tags.has('30d'),
    beanie: tags.has('90d'),
    jacket: tags.has('1y'),
  }
  return KEEPSAKES.filter(({ id }) => reached[id]).map(({ id }) => id)
}

/** Puts a found keepsake on, in place of whatever was in that spot, or takes it off. */
export function toggleWearing(wearing: readonly string[], id: string): string[] {
  if (wearing.includes(id)) return wearing.filter((other) => other !== id)
  const slotOf = (other: string) => KEEPSAKES.find((item) => item.id === other)?.slot
  return [...wearing.filter((other) => slotOf(other) !== slotOf(id)), id]
}
