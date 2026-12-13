// The store types RecoveryScene and SafetyPlan omit fields the original app persists
// (label, actions, contacts[].relationship, crisisResources, ...). These readers narrow the
// persisted objects into complete view models without casts.
import type { NewRecoveryScene, RecoveryScene, SafetyPlan } from '@/store/types'

export type SceneActionType = 'call' | 'text' | 'tool' | 'reminder' | 'custom' | 'meeting' | 'safety-plan'

export interface SceneAction {
  id: string
  type: SceneActionType
  label: string
  data: string
  contactId?: string
  order: number
}

export interface SceneView {
  id: string
  label: string
  description?: string
  triggers: string[]
  earlyWarningSigns: string[]
  actions: SceneAction[]
  messageFromSoberMe: string
  active: boolean
  timeTriggers?: RecoveryScene['timeTriggers']
  usageCount: number
}

/** What the scene editor writes. Extends the store input so it can be passed straight to createRecoveryScene. */
export interface SceneDraft extends NewRecoveryScene {
  label: string
  description?: string
  earlyWarningSigns: string[]
  actions: SceneAction[]
  messageFromSoberMe: string
}

export interface SafetyPlanContactView {
  id: string
  name: string
  phone?: string
  relationship: string
}

export interface SafetyPlanActionView {
  id: string
  label: string
  type: string
}

export interface CrisisResourceView {
  id: string
  name: string
  description?: string
  phone?: string
  text?: string
}

export interface SafetyPlanView {
  messageFromSoberMe: string
  reasonsNotToUse: string[]
  contacts: SafetyPlanContactView[]
  actionsBeforeUsing: SafetyPlanActionView[]
  crisisResources: CrisisResourceView[]
}

export interface SceneTool {
  id: string
  /** Where the step goes, as the player says it: "Opens Breathe". */
  label: string
  /** The step's own words when the member writes none. */
  stepLabel: string
  route: string
}

/** Tools a scene step can open. The id is what a step stores in its data. */
export const SCENE_TOOLS: SceneTool[] = [
  { id: 'breathing', label: 'Breathe', stepLabel: 'Slow my breathing', route: '/emergency?tool=breathing' },
  { id: 'grounding', label: 'Ground yourself', stepLabel: 'Ground myself', route: '/emergency?tool=grounding' },
  { id: 'meditation', label: 'Meditation', stepLabel: 'Sit for a few minutes', route: '/resources?tool=meditation' },
  { id: 'journal', label: 'Write it down', stepLabel: 'Write it down', route: '/journal?quick=true' },
  {
    id: 'affirmations',
    label: 'Affirmations',
    stepLabel: 'Read my affirmations',
    route: '/resources?tool=affirmations',
  },
]

export function findSceneTool(id: string): SceneTool | undefined {
  return SCENE_TOOLS.find((tool) => tool.id === id)
}

const ACTION_TYPES: readonly SceneActionType[] = ['call', 'text', 'tool', 'reminder', 'custom', 'meeting', 'safety-plan']

function readField(source: unknown, key: string): unknown {
  return typeof source === 'object' && source !== null && key in source ? Reflect.get(source, key) : undefined
}

function readString(source: unknown, key: string): string | undefined {
  const value = readField(source, key)
  return typeof value === 'string' ? value : undefined
}

function readStringArray(source: unknown, key: string): string[] {
  const value = readField(source, key)
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : []
}

function readArray(source: unknown, key: string): unknown[] {
  const value = readField(source, key)
  return Array.isArray(value) ? value : []
}

export function isSceneActionType(value: string): value is SceneActionType {
  return ACTION_TYPES.some((type) => type === value)
}

function toSceneAction(raw: unknown, index: number): SceneAction {
  const type = readString(raw, 'type') ?? 'custom'
  const order = readField(raw, 'order')
  return {
    id: readString(raw, 'id') ?? `action_${index}`,
    type: isSceneActionType(type) ? type : 'custom',
    label: readString(raw, 'label') ?? '',
    data: readString(raw, 'data') ?? '',
    contactId: readString(raw, 'contactId'),
    order: typeof order === 'number' ? order : index + 1,
  }
}

export function toSceneView(scene: RecoveryScene): SceneView {
  return {
    id: scene.id,
    label: readString(scene, 'label') ?? scene.name ?? '',
    description: readString(scene, 'description'),
    triggers: scene.triggers,
    earlyWarningSigns: readStringArray(scene, 'earlyWarningSigns'),
    actions: readArray(scene, 'actions').map(toSceneAction),
    messageFromSoberMe: readString(scene, 'messageFromSoberMe') ?? '',
    active: scene.active,
    timeTriggers: scene.timeTriggers,
    usageCount: scene.usageCount,
  }
}

export function toSafetyPlanView(plan: SafetyPlan): SafetyPlanView {
  return {
    messageFromSoberMe: plan.messageFromSoberMe ?? '',
    reasonsNotToUse: plan.reasonsNotToUse ?? [],
    contacts: (plan.contacts ?? []).map((contact, index) => ({
      id: readString(contact, 'id') ?? `contact_${index}`,
      name: contact.name,
      phone: contact.phone,
      relationship: readString(contact, 'relationship') ?? '',
    })),
    actionsBeforeUsing: (plan.actionsBeforeUsing ?? []).map((action, index) => ({
      id: readString(action, 'id') ?? `action_${index}`,
      label: action.label,
      type: readString(action, 'type') ?? '',
    })),
    crisisResources: readArray(plan, 'crisisResources').map((resource, index) => ({
      id: readString(resource, 'id') ?? `resource_${index}`,
      name: readString(resource, 'name') ?? '',
      description: readString(resource, 'description'),
      phone: readString(resource, 'phone'),
      text: readString(resource, 'text'),
    })),
  }
}
