import { dial, firstName, isDialable } from '@/lib/phone'
import type { FellowshipContact } from '@/store/types'

export type Reachable = FellowshipContact & { phone: string }

/** A record with a name and a number that can be dialled. Older backups can hold records that are neither. */
export function canReach(person: FellowshipContact): person is Reachable {
  return typeof person?.id === 'string' && typeof person.name === 'string' && isDialable(person.phone)
}

/**
 * The one order of people, wherever the app lists them: the person the member put first, then sponsors, then anyone
 * marked "First to call", then everyone else. The newest comes first within each.
 */
export function inOrder<T extends FellowshipContact>(contacts: readonly T[], firstId?: string): T[] {
  const place = (person: T) =>
    person.id === firstId ? 0 : person.relationshipType === 'sponsor' ? 1 : person.isEmergencyContact ? 2 : 3
  const added = (person: T) => Date.parse(person.createdAtISO) || 0
  return [...contacts].sort((a, b) => place(a) - place(b) || added(b) - added(a) || a.id.localeCompare(b.id))
}

/** Who to call, in that order. A number saved twice is one call, not two. */
export function toCall(contacts: Record<string, FellowshipContact> | undefined, firstId?: string): Reachable[] {
  const people = inOrder(Object.values(contacts ?? {}).filter(canReach), firstId)
  return people.filter((person, i) => people.findIndex((other) => dial(other.phone) === dial(person.phone)) === i)
}

/** First name only, as said in the rooms. Two Daves get a last initial each. */
export function callName(person: FellowshipContact, everyone: readonly FellowshipContact[] = []): string {
  const first = firstName(person.name)
  if (!first) return 'a saved contact'
  const last = person.name.trim().split(/\s+/).slice(1).pop()
  const shared = everyone.some((other) => other.id !== person.id && firstName(other.name).toLowerCase() === first.toLowerCase())
  return shared && last ? `${first} ${[...last][0].toUpperCase()}.` : first
}

export function relationshipLabel(relationship: string) {
  if (typeof relationship !== 'string' || !relationship) return 'Contact'
  return relationship.charAt(0).toUpperCase() + relationship.slice(1).replace('-', ' ')
}
