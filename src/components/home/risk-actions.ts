import type { InterventionActionType } from '@/store/types'

/** What a suggested action says on its button, on Home and in the suggestions sheet. */
export function riskActionLabel(action: InterventionActionType): string {
  switch (action) {
    case 'show-safety-plan':
      return 'Open your safety plan'
    case 'suggest-meeting':
      return 'Find a meeting'
    case 'open-scene':
      return 'Open a scene'
    case 'suggest-tool':
      return 'Try a coping tool'
    default:
      return action
  }
}
