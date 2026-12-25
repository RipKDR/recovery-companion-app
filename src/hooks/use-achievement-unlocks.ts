import { useEffect } from 'react'
import { checkNewAchievements } from '@/lib/achievements'
import { useRecoveryStore } from '@/store'

/**
 * Records achievements whose criteria are met. Runs on Home and on Achievements, so the record is right whichever the
 * member opens first (after an import, say).
 */
export function useAchievementUnlocks() {
  const cleanDate = useRecoveryStore((state) => state.profile?.cleanDate)
  const stepAnswers = useRecoveryStore((state) => state.stepAnswers)
  const stepBooks = useRecoveryStore((state) => state.stepBooks)
  const journalEntries = useRecoveryStore((state) => state.journalEntries)
  const dailyCards = useRecoveryStore((state) => state.dailyCards)
  const meetings = useRecoveryStore((state) => state.meetings)
  const fellowshipContacts = useRecoveryStore((state) => state.fellowshipContacts)
  const streaks = useRecoveryStore((state) => state.streaks)
  const unlockAchievement = useRecoveryStore((state) => state.unlockAchievement)
  const trackAnalyticsEvent = useRecoveryStore((state) => state.trackAnalyticsEvent)

  useEffect(() => {
    let cancelled = false
    checkNewAchievements(useRecoveryStore.getState()).then((achievements) => {
      if (cancelled) return
      achievements.forEach((achievement) => {
        // Another check may have finished while this one waited for the content file; don't record twice.
        if (useRecoveryStore.getState().unlockedAchievements?.[achievement.id]) return
        unlockAchievement({
          id: `unlock_${achievement.id}_${Date.now()}`,
          achievementId: achievement.id,
          unlockedAtISO: new Date().toISOString(),
        })
        trackAnalyticsEvent('achievement_unlocked', {
          achievementCategory: achievement.category,
          rarity: achievement.rarity,
        })
      })
    })
    return () => {
      cancelled = true
    }
  }, [
    cleanDate,
    stepAnswers,
    stepBooks,
    journalEntries,
    dailyCards,
    meetings,
    fellowshipContacts,
    streaks,
    unlockAchievement,
    trackAnalyticsEvent,
  ])
}