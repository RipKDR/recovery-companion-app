import type { RecoveryData } from '@/store/state'
import type { CelebratedMilestone } from '@/store/types'
import { getCleanDays } from './time.ts'

/** Clean-time milestones are keytags on the Home keyring now; the dialog shows unlocked achievements. */
export type MilestoneType = 'achievement'

export interface Milestone extends CelebratedMilestone {
  id: string
  type: MilestoneType
  milestone: string
  title: string
  message: string
}

export type AchievementRarity = 'common' | 'uncommon' | 'rare' | 'epic'

export interface Achievement {
  id: string
  category: string
  rarity: AchievementRarity
  criteria: { type: string; target: number }
  [key: string]: unknown
}

export function daysSince(dateISO: string, nowMs: number = Date.now()): number {
  return getCleanDays(dateISO, nowMs) ?? 0
}

let achievementsCache: Achievement[] | null = null

export async function loadAchievements(): Promise<Achievement[]> {
  if (achievementsCache) return achievementsCache
  try {
    const response = await fetch('/content/achievements.json')
    const json: { achievements?: Achievement[] } | null = await response.json()
    const achievements = json?.achievements || []
    achievementsCache = achievements
    return achievements
  } catch (error) {
    console.error('Failed to load achievements:', error)
    return []
  }
}

type AchievementState = Pick<
  RecoveryData,
  'profile' | 'stepAnswers' | 'journalEntries' | 'streaks' | 'dailyCards' | 'meetings' | 'fellowshipContacts' | 'unlockedAchievements'
>

function countDailyCards(state: AchievementState, predicate: (card: RecoveryData['dailyCards'][string]) => boolean) {
  return Object.values(state.dailyCards).filter(predicate).length
}

export function getAchievementProgress(achievement: Achievement, state: AchievementState): number {
  const { criteria } = achievement
  switch (criteria.type) {
    case 'sobriety_days':
      return state.profile?.cleanDate ? daysSince(state.profile.cleanDate) : 0
    case 'step_completed': {
      const step = criteria.target
      const answered = Object.values(state.stepAnswers).filter(
        (answer) => answer.stepNumber === step && answer.answer.trim(),
      ).length
      return answered > 0 ? step : step - 1
    }
    case 'journal_count':
      return Object.keys(state.journalEntries).length
    case 'journal_streak':
      return state.streaks.journaling.current
    case 'daily_card_count':
      return Object.keys(state.dailyCards).length
    case 'daily_card_streak':
      return state.streaks.dailyCards.current
    case 'gratitude_count': {
      let total = 0
      Object.values(state.dailyCards).forEach((card) => {
        if (card.gratitudeItems) total += card.gratitudeItems.length
      })
      return total
    }
    case 'meeting_count':
      return state.meetings?.length || 0
    case 'has_sponsor':
      return Object.values(state.fellowshipContacts).some((contact) => contact.relationshipType === 'sponsor') ? 1 : 0
    case 'contact_count':
      return Object.keys(state.fellowshipContacts).length
    case 'morning_card_count':
      return countDailyCards(state, (card) => card.morningCompleted)
    case 'evening_card_count':
      return countDailyCards(state, (card) => card.eveningCompleted)
    case 'any_streak':
      return Math.max(
        state.streaks.journaling.longest,
        state.streaks.dailyCards.longest,
        state.streaks.meetings.longest,
        state.streaks.stepWork.longest,
      )
    // crisis_mode_used, emergency_contact_used, meditation_count are not tracked yet.
    default:
      return 0
  }
}

function isAchievementUnlocked(achievement: Achievement, state: AchievementState): boolean {
  return getAchievementProgress(achievement, state) >= achievement.criteria.target
}

/** Achievements whose criteria are met but which are not yet in unlockedAchievements. */
export async function checkNewAchievements(state: AchievementState): Promise<Achievement[]> {
  const achievements = await loadAchievements()
  const unlocked = state.unlockedAchievements || {}
  return achievements.filter((achievement) => !unlocked[achievement.id] && isAchievementUnlocked(achievement, state))
}

export function getRarityColor(rarity: string): string {
  switch (rarity) {
    case 'common':
      return 'text-gray-600 dark:text-gray-400'
    case 'uncommon':
      return 'text-green-600 dark:text-green-400'
    case 'rare':
      return 'text-blue-600 dark:text-blue-400'
    case 'epic':
      return 'text-purple-600 dark:text-purple-400'
    default:
      return 'text-gray-600'
  }
}

export function getRarityBgColor(rarity: string): string {
  switch (rarity) {
    case 'common':
      return 'bg-gray-100 dark:bg-gray-800'
    case 'uncommon':
      return 'bg-green-100 dark:bg-green-900'
    case 'rare':
      return 'bg-blue-100 dark:bg-blue-900'
    case 'epic':
      return 'bg-purple-100 dark:bg-purple-900'
    default:
      return 'bg-gray-100'
  }
}

export function getCategoryIcon(category: string): string {
  switch (category) {
    case 'sobriety':
      return '🌟'
    case 'step-work':
      return '📖'
    case 'community':
      return '👥'
    case 'self-care':
      return '💝'
    case 'crisis':
      return '💪'
    default:
      return '✨'
  }
}
