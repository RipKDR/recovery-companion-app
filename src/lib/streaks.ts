import type { Streak, StreakType } from '@/store/types'

/** Streaks are no longer tracked or shown. The empty shape stays, so older records and backups keep opening. */
export function createStreak(type: StreakType): Streak {
  return { type, current: 0, longest: 0, lastActivityDate: '', startDate: '', history: [] }
}
