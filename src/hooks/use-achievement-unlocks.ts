import { useEffect } from 'react'
import { achievementText, checkNewAchievements, type Achievement } from '@/lib/achievements'
import { useRecoveryStore } from '@/store'

function achievementPoints(achievement: Achievement) {
  const points = achievement.recoveryPoints
  if (typeof points !== 'object' || points === null || !('amount' in points) || typeof points.amount !== 'number') {
    return null
  }
  return {
    amount: points.amount,
    behavior: 'behavior' in points ? points.behavior : undefined,
    trigger: 'trigger' in points ? points.trigger : undefined,
  }
}

/**
 * Records achievements whose criteria are met. Runs on Home and on Achievements, so the record is right whichever the
 * member opens first (after an import, say). Points still accrue in the data, as before; nothing announces them.
 */
export function useAchievementUnlocks() {
  const cleanDate = useRecoveryStore((state) => state.profile?.cleanDate)
  const stepAnswers = useRecoveryStore((state) => state.stepAnswers)
  const journalEntries = useRecoveryStore((state) => state.journalEntries)
  const dailyCards = useRecoveryStore((state) => state.dailyCards)
  const meetings = useRecoveryStore((state) => state.meetings)
  const fellowshipContacts = useRecoveryStore((state) => state.fellowshipContacts)
  const streaks = useRecoveryStore((state) => state.streaks)
  const unlockAchievement = useRecoveryStore((state) => state.unlockAchievement)
  const awardPoints = useRecoveryStore((state) => state.awardPoints)
  const trackAnalyticsEvent = useRecoveryStore((state) => state.trackAnalyticsEvent)

  useEffect(() => {
    let cancelled = false
    checkNewAchievements(useRecoveryStore.getState()).then((achievements) => {
      if (cancelled) return
      achievements.forEach((achievement) => {
        // Another check may have finished while this one waited for the content file; don't record or award twice.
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
        const points = achievementPoints(achievement)
        if (points) {
          awardPoints({
            amount: points.amount,
            reason: `Achievement unlocked: ${achievementText(achievement, 'title')}`,
            source: 'achievement',
            relatedId: achievement.id,
            metadata: { behavior: points.behavior, trigger: points.trigger },
          })
        }
      })
    })
    return () => {
      cancelled = true
    }
  }, [
    cleanDate,
    stepAnswers,
    journalEntries,
    dailyCards,
    meetings,
    fellowshipContacts,
    streaks,
    unlockAchievement,
    awardPoints,
    trackAnalyticsEvent,
  ])
}
