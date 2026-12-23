import { isDialable } from '@/lib/phone'
import type { FellowshipContact } from '@/store/types'

export type Reachable = FellowshipContact & { phone: string }

/**
 * One person a day, in turn, from everyone with a number the member can call. It follows the calendar and nothing
 * else: no record of who was called, so nothing to fall behind on.
 */
export function oneToCall(contacts: readonly FellowshipContact[], dateKey: string, skip = 0): Reachable | null {
  const people = contacts.filter((person): person is Reachable => isDialable(person.phone)).sort((a, b) => a.id.localeCompare(b.id))
  const day = Math.floor(Date.parse(`${dateKey}T00:00:00Z`) / 86_400_000)
  return people[(day + skip) % people.length] ?? null
}
