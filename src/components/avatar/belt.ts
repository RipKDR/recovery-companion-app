import { earnedKeytags, keytagsFromIds, type KeytagSpec } from '@/components/home/keytags'
import { parseCleanDate } from '@/lib/time'

/** The latest years only, as on the keyring. */
const YEARS_SHOWN = 3

/** Every keytag ever reached. The garden's seeds are the record of that: they are only added to, so a new clean date takes none off. */
export function beltTags(cleanDate: string | undefined, seeds: Record<string, unknown>, now: Date): KeytagSpec[] {
  const clean = parseCleanDate(cleanDate, now.getTime())
  const ids = new Set([...Object.keys(seeds), ...(clean ? earnedKeytags(clean, now).map((tag) => tag.id) : [])])
  const start = new Date(2000, 0, 1)
  const tags = keytagsFromIds([...ids].filter((id) => /^(welcome|\d+[dmy])$/.test(id)).join(',')).sort((a, b) => a.due(start).getTime() - b.due(start).getTime())
  const years = tags.filter((tag) => tag.unit === 'YEARS')
  return [...tags.filter((tag) => tag.unit !== 'YEARS'), ...years.slice(-YEARS_SHOWN)]
}
