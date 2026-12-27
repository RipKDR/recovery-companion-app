import { earnedKeytags, type KeytagSpec } from '@/components/home/keytags'
import type { RecoveryData } from '@/store/state'
import { grown } from './tree'
import { everyStepAnswer } from '@/store/step-books'
import { parseCleanDate } from '@/lib/time'

// Step answers are counted from every book, here and below: starting a new one takes nothing out of the garden.
type Records = Pick<RecoveryData, 'profile' | 'meetings' | 'fellowshipContacts' | 'stepAnswers' | 'stepBooks' | 'journalEntries' | 'reflections' | 'garden'>

export interface Visitor {
  id: string
  name: string
  /** What brings it. Shown while it has not turned up. */
  hint: string
  /** Said when it is tapped. */
  says: string
  when: 'day' | 'night' | 'any'
  /** Middle and feet, in scene units, on a full-grown tree if it perches. */
  spot: { x: number; y: number }
  perch?: true
}

export const VISITORS: readonly Visitor[] = [
  { id: 'magpie', name: 'Magpie', hint: 'Log a meeting', says: 'Turned up after your first meeting. Won’t swoop you. Knows your face now.', when: 'day', spot: { x: 270, y: 354 } },
  { id: 'lorikeet', name: 'Lorikeet', hint: 'Save someone’s number', says: 'Loud, bright and always with a mate. Came when you saved a number.', when: 'day', spot: { x: 300, y: 228 }, perch: true },
  { id: 'bee', name: 'Bee', hint: 'Plant three things', says: 'Three things in the ground and word got around.', when: 'day', spot: { x: 118, y: 350 } },
  { id: 'bluetongue', name: 'Blue-tongue', hint: 'Answer a step question', says: 'Not in a hurry. One step answer, one warm rock.', when: 'day', spot: { x: 66, y: 354 } },
  { id: 'frog', name: 'Green tree frog', hint: 'Log 5 meetings', says: 'Five meetings. It only sits where the water’s good.', when: 'any', spot: { x: 138, y: 356 } },
  { id: 'possum', name: 'Ringtail possum', hint: 'Log 10 meetings, then look after dark', says: 'Up at the same stupid hours you used to be. Just eating leaves, though.', when: 'night', spot: { x: 146, y: 262 }, perch: true },
  { id: 'echidna', name: 'Echidna', hint: 'Write 10 things down', says: 'Prickly, keeps digging, finds what it’s after. You’ve written ten things down.', when: 'day', spot: { x: 326, y: 354 } },
  { id: 'kookaburra', name: 'Kookaburra', hint: 'Get a line in room bingo', says: 'It was at the back of that meeting. It saw your card.', when: 'any', spot: { x: 100, y: 246 }, perch: true },
  { id: 'cockatoo', name: 'Cockatoo', hint: 'Log 25 meetings', says: 'Twenty-five meetings. Here for the biscuits.', when: 'day', spot: { x: 252, y: 188 }, perch: true },
  { id: 'wombat', name: 'Wombat', hint: 'Log 50 meetings, then look after dark', says: 'Fifty. It has moved in under the tree, and that’s that.', when: 'night', spot: { x: 236, y: 354 } },
]

const wrote = (records: Records) =>
  Object.keys(records.journalEntries).length + Object.keys(records.reflections).length + everyStepAnswer(records).filter((answer) => answer.answer.trim()).length

/** Who the member's record has brought so far. The store only ever adds to it. */
export function visitorsReached(records: Records): string[] {
  const been = records.meetings.filter((meeting) => meeting.date).length
  const reached: Record<string, boolean> = {
    magpie: been >= 1,
    lorikeet: Object.keys(records.fellowshipContacts).length > 0,
    bee: Object.keys(records.garden.plots).length >= 3,
    bluetongue: everyStepAnswer(records).some((answer) => answer.answer.trim()),
    frog: been >= 5,
    possum: been >= 10,
    echidna: wrote(records) >= 10,
    // The room adds this one itself.
    kookaburra: false,
    cockatoo: been >= 25,
    wombat: been >= 50,
  }
  return VISITORS.filter(({ id }) => reached[id]).map(({ id }) => id)
}

/** A seed for every keytag reached, every black one included. */
export function seedsReached({ profile }: Pick<Records, 'profile'>, now: Date): string[] {
  const clean = parseCleanDate(profile?.cleanDate, now.getTime())
  if (!clean) return []
  const ids = earnedKeytags(clean, now).map((tag) => tag.id)
  const years = Math.max(0, ...ids.map((id) => (/^\d+y$/.test(id) ? Number.parseInt(id, 10) : 0)))
  return [...new Set([...ids, ...Array.from({ length: Math.max(0, years - 1) }, (_, index) => `${index + 2}y`)])]
}

/** Two at most, a different pair every few hours, and the night ones only at night. */
export function visitorsNow(found: Record<string, string>, now: Date, hour: number): Visitor[] {
  const night = hour >= 19 || hour < 6
  const about = VISITORS.filter(({ id, when }) => Object.hasOwn(found, id) && (when === 'any' || (when === 'night') === night))
  if (about.length === 0) return []
  const turn = Math.floor(now.getTime() / (3 * 3_600_000))
  const first = about[turn % about.length]
  const second = about.find((other) => other !== first && Math.abs(other.spot.x - first.spot.x) > 100)
  return second ? [first, second] : [first]
}

/** Gold for a meeting, coral for something written, by calendar day. */
export type DayMark = 'meeting' | 'wrote'
export function dayMarks(records: Pick<Records, 'meetings' | 'journalEntries' | 'reflections' | 'stepAnswers' | 'stepBooks'>): Map<string, DayMark> {
  const marks = new Map<string, DayMark>()
  const local = (iso: string | undefined) => {
    const at = new Date(iso ?? '')
    return Number.isNaN(at.getTime()) ? '' : `${at.getFullYear()}-${String(at.getMonth() + 1).padStart(2, '0')}-${String(at.getDate()).padStart(2, '0')}`
  }
  for (const entry of Object.values(records.journalEntries)) marks.set(local(entry.date), 'wrote')
  for (const answer of everyStepAnswer(records)) if (answer.answer.trim()) marks.set(local(answer.updatedAtISO), 'wrote')
  for (const reflection of Object.values(records.reflections)) marks.set(reflection.date, 'wrote')
  for (const meeting of records.meetings) if (meeting.date) marks.set(meeting.date.slice(0, 10), 'meeting')
  marks.delete('')
  return marks
}

/** Ground visitors stay above y 356, clear of the planting spots. A perched visitor goes up with the tree, and waits on the lawn while there is nothing to sit on. */
export const spotOf = ({ spot, perch }: Visitor, scale: number): { x: number; y: number } =>
  !perch ? spot : scale < 0.75 ? { x: spot.x, y: 354 } : grown(spot.x, spot.y, scale)

/** Where things can be planted: the middle of each mound, and how near it is. Four at the back, six in front. */
export const PLOTS: readonly { x: number; y: number; scale: number }[] = [
  ...[68, 131, 258, 321].map((x) => ({ x, y: 404, scale: 0.74 })),
  ...[37, 100, 163, 226, 289, 352].map((x) => ({ x, y: 453, scale: 0.94 })),
]

export const seedLabel = (tag: KeytagSpec) => (tag.id === 'welcome' ? 'your first day' : `${tag.figure} ${tag.unit.toLowerCase()}`)
/** "1 year" from a seed id, for seeds that are already found. */
export function seedFrom(id: string): string {
  if (id === 'welcome') return 'your first day'
  const amount = Number.parseInt(id, 10)
  const unit = id.endsWith('d') ? 'day' : id.endsWith('m') ? 'month' : 'year'
  return `${amount} ${unit}${amount === 1 ? '' : 's'}`
}
