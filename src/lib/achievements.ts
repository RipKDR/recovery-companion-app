import type { RecoveryData } from '@/store/state'
import type { CelebratedMilestone, StreakType } from '@/store/types'
import { getCleanDays } from './time.ts'

const SOBRIETY_MILESTONE_DAYS = [1, 7, 30, 60, 90, 180, 365]
const STREAK_MILESTONE_DAYS = [3, 7, 14, 30, 90]

export type MilestoneType = 'sobriety' | 'streak' | 'achievement' | 'step'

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

type MilestoneStreakType = Exclude<StreakType, 'recoveryRhythm'>

export function daysSince(dateISO: string, nowMs: number = Date.now()): number {
  return getCleanDays(dateISO, nowMs) ?? 0
}

function sobrietyTitle(days: number): string {
  switch (days) {
    case 1:
      return 'One Day Clean!'
    case 7:
      return 'One Week Clean!'
    case 30:
      return 'One Month Clean!'
    case 60:
      return 'Two Months Clean!'
    case 90:
      return '90 Days Clean!'
    case 180:
      return 'Six Months Clean!'
    case 365:
      return 'One Year Clean!'
    default:
      return `${days} Days Clean!`
  }
}

function sobrietyMessage(days: number): string {
  switch (days) {
    case 1:
      return 'You did it! The first 24 hours are the hardest, and you made it through. That takes real courage.'
    case 7:
      return "A full week of recovery! You're building momentum. Each day gets a little easier."
    case 30:
      return "Thirty days is a huge accomplishment! You're proving to yourself that recovery is possible. Keep going!"
    case 60:
      return "Two months clean! You're developing new habits and patterns. Your future self will thank you."
    case 90:
      return "Ninety days is a major milestone! You've built a foundation. Now it's time to keep building on it."
    case 180:
      return "Half a year clean! Look how far you've come. You're not just surviving—you're thriving."
    case 365:
      return "ONE YEAR CLEAN! 🎉 You've shown incredible strength and perseverance. This is just the beginning of your new life."
    default:
      return `${days} days of choosing recovery, one day at a time. You're doing amazing!`
  }
}

const STREAK_LABELS: Record<MilestoneStreakType, string> = {
  journaling: 'Journaling',
  dailyCards: 'Daily Practice',
  meetings: 'Meeting Attendance',
  stepWork: 'Step Work',
}

function streakTitle(type: MilestoneStreakType, days: number): string {
  const label = STREAK_LABELS[type]
  switch (days) {
    case 7:
      return `Week-Long ${label} Streak!`
    case 14:
      return `Two-Week ${label} Streak!`
    case 30:
      return `Month-Long ${label} Streak!`
    case 90:
      return `90-Day ${label} Streak!`
    default:
      return `${days}-Day ${label} Streak!`
  }
}

const STREAK_MESSAGES: Record<MilestoneStreakType, string[]> = {
  journaling: [
    "You're building a powerful habit of self-reflection. Keep it up!",
    'Consistent journaling helps you understand yourself better. Great work!',
    'Your commitment to writing is paying off. Each entry is progress.',
  ],
  dailyCards: [
    'Your daily practice is building a strong foundation for recovery.',
    "Showing up every day makes all the difference. You're doing it!",
    'Consistency is the key to lasting change. Keep going!',
  ],
  meetings: [
    'Regular meeting attendance keeps you connected and supported.',
    "You're showing up for yourself and the fellowship. That's powerful!",
    "Connection is the opposite of addiction. You're doing the work!",
  ],
  stepWork: [
    'Your dedication to step work is transforming your life.',
    'Working the steps consistently is how real change happens.',
    "You're putting in the work and it shows. Keep going!",
  ],
}

function streakMessage(type: MilestoneStreakType, days: number): string {
  const messages = STREAK_MESSAGES[type]
  return messages[Math.min(Math.floor(days / 30), messages.length - 1)]
}

/** Highest uncelebrated sobriety milestone reached, if any. */
export function checkSobrietyMilestone(
  cleanDateISO: string,
  celebrated: Record<string, CelebratedMilestone>,
  nowMs: number = Date.now(),
): Milestone | null {
  const days = getCleanDays(cleanDateISO, nowMs)
  if (days === null) return null
  for (let index = SOBRIETY_MILESTONE_DAYS.length - 1; index >= 0; index--) {
    const milestoneDays = SOBRIETY_MILESTONE_DAYS[index]
    const id = `sobriety-${milestoneDays}d`
    if (days >= milestoneDays && !celebrated[id]) {
      return {
        id,
        type: 'sobriety',
        milestone: `${milestoneDays}d`,
        title: sobrietyTitle(milestoneDays),
        message: sobrietyMessage(milestoneDays),
      }
    }
  }
  return null
}

/** Highest uncelebrated streak milestone reached, if any. */
export function checkStreakMilestone(
  currentStreak: number,
  type: MilestoneStreakType,
  celebrated: Record<string, CelebratedMilestone>,
): Milestone | null {
  for (let index = STREAK_MILESTONE_DAYS.length - 1; index >= 0; index--) {
    const milestoneDays = STREAK_MILESTONE_DAYS[index]
    const id = `streak-${type}-${milestoneDays}d`
    if (currentStreak >= milestoneDays && !celebrated[id]) {
      return {
        id,
        type: 'streak',
        milestone: `${milestoneDays}d`,
        title: streakTitle(type, milestoneDays),
        message: streakMessage(type, milestoneDays),
      }
    }
  }
  return null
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
