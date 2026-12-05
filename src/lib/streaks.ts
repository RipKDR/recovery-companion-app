import type { Streak, StreakType } from '@/store/types'

function todayDateString(): string {
  return new Date().toISOString().split('T')[0]
}

function yesterdayDateString(): string {
  const date = new Date()
  date.setDate(date.getDate() - 1)
  return date.toISOString().split('T')[0]
}

function datePart(isoString: string): string {
  return isoString.split('T')[0]
}

export function createStreak(type: StreakType): Streak {
  return { type, current: 0, longest: 0, lastActivityDate: '', startDate: '', history: [] }
}

/** Records activity at `activityISO`; only activity dated today changes the streak. */
export function recordStreakActivity(streak: Streak, activityISO: string): Streak {
  const today = todayDateString()
  const yesterday = yesterdayDateString()
  const lastActivity = datePart(streak.lastActivityDate)

  if (datePart(activityISO) !== today) return streak

  if (lastActivity === yesterday) {
    const current = streak.current + 1
    return {
      ...streak,
      current,
      longest: Math.max(current, streak.longest),
      lastActivityDate: activityISO,
      history: [...streak.history, { date: today, completed: true }],
    }
  }
  if (lastActivity === today) return streak
  return {
    ...streak,
    current: 1,
    longest: streak.longest,
    lastActivityDate: activityISO,
    startDate: activityISO,
    history: [...streak.history, { date: today, completed: true }],
  }
}

export function isStreakBroken(streak: Streak): boolean {
  if (streak.current === 0) return false
  const lastActivity = datePart(streak.lastActivityDate)
  return lastActivity !== todayDateString() && lastActivity !== yesterdayDateString()
}

export function resetStreak(streak: Streak): Streak {
  return { ...streak, current: 0, startDate: '' }
}
