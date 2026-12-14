import type { SafetyPlan } from '@/store/types'
import { isRegion, type CrisisResource, type Region } from './crisis-resources'

// ponytail: store/types.ts types these SafetyPlan fields loosely (index signatures, `unknown`),
// so the viewer narrows them here instead of casting. Drop once the store types are tightened.

export interface PlanContact {
  id: string
  name: string
  phone?: string
  relationship: string
}

/** Who a person on the plan is to the member. Values are what plans already store. */
export const RELATIONSHIPS: { value: string; label: string }[] = [
  { value: 'sponsor', label: 'Sponsor' },
  { value: 'recovery-friend', label: 'Recovery friend' },
  { value: 'family', label: 'Family' },
  { value: 'crisis-line', label: 'Crisis line' },
  { value: 'other', label: 'Other' },
]

export function relationshipLabel(value: string): string | undefined {
  return RELATIONSHIPS.find((relationship) => relationship.value === value)?.label
}

const digits = (phone: string) => phone.replace(/\D/g, '')

/**
 * Whether two ways of writing a number reach the same phone: "+61 412 345 678" and "0412 345 678" do. Like a phone's
 * own contact matching, long numbers compare on their last eight digits; short ones (988, 131114) must match whole.
 */
export function samePhone(a: string, b: string): boolean {
  const x = digits(a)
  const y = digits(b)
  if (!x || !y) return false
  if (x.length < 8 || y.length < 8) return x === y
  return x.slice(-8) === y.slice(-8)
}

/** Crisis lines are stored as bare digits. Shows them grouped the way each country writes them. */
export function formatLineNumber(number: string, region: Region): string {
  const d = digits(number)
  if (region === 'AU') {
    if (/^13\d{4}$/.test(d)) return `${d.slice(0, 2)} ${d.slice(2, 4)} ${d.slice(4)}`
    if (/^1[38]00\d{6}$/.test(d)) return `${d.slice(0, 4)} ${d.slice(4, 7)} ${d.slice(7)}`
  }
  if (region === 'US' && /^1?8\d{9}$/.test(d)) {
    const n = d.slice(-10)
    return `1-${n.slice(0, 3)}-${n.slice(3, 6)}-${n.slice(6)}`
  }
  if (region === 'UK') {
    if (/^0\d{10}$/.test(d)) return `${d.slice(0, 4)} ${d.slice(4, 7)} ${d.slice(7)}`
  }
  if (region === 'NZ' && /^0800\d{6}$/.test(d)) return `${d.slice(0, 4)} ${d.slice(4, 7)} ${d.slice(7)}`
  if (region === 'IE' && /^1800\d{6}$/.test(d)) return `${d.slice(0, 4)} ${d.slice(4, 7)} ${d.slice(7)}`
  // The EU-wide emotional support number, used in the UK and Ireland too.
  if (/^116\d{3}$/.test(d)) return `${d.slice(0, 3)} ${d.slice(3)}`
  return number
}

/** What a tel: or sms: link needs: digits and a leading plus. */
export const dial = (phone: string) => phone.replace(/[^\d+]/g, '')

export interface PlanAction {
  id: string
  label: string
  type: string
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function optionalString(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined
}

export function readContacts(plan: SafetyPlan): PlanContact[] {
  return (plan.contacts ?? []).map((contact, index) => ({
    id: optionalString(contact.id) ?? `contact-${index}`,
    name: contact.name,
    phone: contact.phone,
    relationship: optionalString(contact.relationship) ?? '',
  }))
}

export function readActions(plan: SafetyPlan): PlanAction[] {
  return (plan.actionsBeforeUsing ?? []).map((action, index) => ({
    id: optionalString(action.id) ?? `action-${index}`,
    label: action.label,
    type: optionalString(action.type) ?? '',
  }))
}

export function readCrisisResources(plan: SafetyPlan): CrisisResource[] {
  const resources = plan.crisisResources
  if (!Array.isArray(resources)) return []
  return resources.filter(isRecord).map((resource, index) => ({
    id: optionalString(resource.id) ?? `resource-${index}`,
    name: optionalString(resource.name) ?? '',
    phone: optionalString(resource.phone),
    text: optionalString(resource.text),
    description: optionalString(resource.description),
    region: isRegion(resource.region) ? resource.region : 'US',
  }))
}
