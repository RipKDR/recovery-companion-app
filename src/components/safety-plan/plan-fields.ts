import type { SafetyPlan } from '@/store/types'
import type { CrisisResource, Region } from './crisis-resources'

// ponytail: store/types.ts types these SafetyPlan fields loosely (index signatures, `unknown`),
// so the viewer narrows them here instead of casting. Drop once the store types are tightened.

export interface PlanContact {
  id: string
  name: string
  phone?: string
  relationship: string
}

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

function isRegion(value: unknown): value is Region {
  return value === 'US' || value === 'AU' || value === 'UK'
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
