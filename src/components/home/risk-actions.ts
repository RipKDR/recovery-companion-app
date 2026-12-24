import type { InterventionActionType } from '@/store/types'

/**
 * The actions the app can still carry out. Signals saved before the safety plan, coping tools and scenes were taken
 * out may still name those, so they are filtered here rather than shown as buttons that go nowhere.
 */
const OFFERED: InterventionActionType[] = ['suggest-meeting', 'send-message']

export function offeredActions(actions: InterventionActionType[]): InterventionActionType[] {
  return actions.filter((action) => OFFERED.includes(action))
}

/** What a suggested action says on its button, on Home and in the suggestions sheet. */
export function riskActionLabel(action: InterventionActionType): string {
  switch (action) {
    case 'suggest-meeting':
      return 'Find a meeting'
    case 'send-message':
      return 'Message someone'
    default:
      return action
  }
}
