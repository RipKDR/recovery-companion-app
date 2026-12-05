import { useRecoveryStore } from '@/store'
import { getTodayDateKey } from '@/lib/time'
import type { ToolContext } from '@/store/types'

// Fix: the original keyed today's card by the UTC date, but daily cards are written under the
// profile-timezone date (getTodayDateKey), so the lookup missed for part of every day in Australia.
function todayKey(timezone?: string): string {
  return getTodayDateKey(timezone || undefined)
}

/** Today's midday pulse (mood, craving) as a coping-tool context. */
export function useTodayPulse(): ToolContext {
  const timezone = useRecoveryStore((s) => s.profile?.timezone)
  const mood = useRecoveryStore((s) => s.dailyCards[todayKey(timezone)]?.middayPulseCheck?.mood)
  const craving = useRecoveryStore((s) => s.dailyCards[todayKey(timezone)]?.middayPulseCheck?.craving)
  return { mood, craving }
}

/** Same as useTodayPulse, read once outside render. */
export function readTodayPulse(): ToolContext {
  const state = useRecoveryStore.getState()
  const pulse = state.dailyCards[todayKey(state.profile?.timezone)]?.middayPulseCheck
  return { mood: pulse?.mood, craving: pulse?.craving }
}
