import { lazy, Suspense, useEffect, useState } from 'react'
import { useLocation } from 'wouter'
import { earnedKeytags } from '@/components/home/keytags'
import { useLocalClock } from '@/hooks/use-local-clock'
import { checkNewAchievements } from '@/lib/achievements'
import { sceneKeysReached } from '@/lib/scenes'
import { getCleanDays, parseCleanDate } from '@/lib/time'
import { BASELINE, baselined, freshItems, reachedItems, seenKey, type UnlockItem } from '@/lib/unlocks'
import { useRecoveryStore, useStorageStatus } from '@/store'

const loadStage = () => import('./UnlockStage')
const UnlockStage = lazy(loadStage)

/** Long enough for Home to be there first, short enough to come before the member starts something. */
const SETTLE_MS = 450

const keep = (id: string, type: string) =>
  useRecoveryStore.getState().celebrateMilestone({ id, type, celebratedAtISO: new Date().toISOString() })

async function recordAchievements() {
  const found = await checkNewAchievements(useRecoveryStore.getState())
  const { unlockedAchievements, unlockAchievement } = useRecoveryStore.getState()
  for (const achievement of found) {
    if (unlockedAchievements?.[achievement.id]) continue
    unlockAchievement({ id: `unlock_${achievement.id}_${Date.now()}`, achievementId: achievement.id, unlockedAtISO: new Date().toISOString() })
  }
}

function reached() {
  const { profile, celebratedMilestones, unlockedAchievements } = useRecoveryStore.getState()
  const now = new Date()
  const clean = parseCleanDate(profile?.cleanDate, now.getTime())
  return {
    keytag: clean ? earnedKeytags(clean, now).at(-1)?.id : undefined,
    records: celebratedMilestones ?? {},
    achievements: unlockedAchievements ?? {},
  }
}

/**
 * Keeps what has been unlocked, for good, and shows the new of it once. Only on arriving at Home with nothing open, so it
 * never lands on writing, recording, Talk or a visitor's page; and never in discreet mode.
 */
export function UnlockKeeper() {
  const [location] = useLocation()
  const now = useLocalClock()
  const readable = useStorageStatus((status) => status !== 'loading' && status !== 'unreadable')
  const onboarded = useRecoveryStore((s) => s.onboardingComplete)
  const discreet = useRecoveryStore((s) => s.settings.discreetMode)
  const cleanDate = useRecoveryStore((s) => s.profile?.cleanDate)
  const ready = readable && useRecoveryStore.persist.hasHydrated() && onboarded
  const days = getCleanDays(cleanDate, now.getTime()) ?? 0
  const [moment, setMoment] = useState<UnlockItem[] | null>(null)

  useEffect(() => {
    if (!ready || !days) return
    const records = useRecoveryStore.getState().celebratedMilestones ?? {}
    for (const key of sceneKeysReached(days)) if (!records[key]) keep(key, 'scene')
  }, [ready, days])

  useEffect(() => {
    if (!ready) return
    let left = false
    let touched = false
    const touch = () => {
      touched = true
    }
    window.addEventListener('pointerdown', touch, true)
    window.addEventListener('keydown', touch, true)
    const timer = window.setTimeout(async () => {
      const { celebratedMilestones, profile, celebrateMilestone } = useRecoveryStore.getState()
      const counting = baselined(celebratedMilestones ?? {}, profile?.cleanDate)
      // Away from Home there is nothing to do once counting has begun: looking around writes nothing.
      if (counting && (location !== '/' || discreet)) return
      await recordAchievements()
      if (left) return
      if (!counting) {
        for (const item of reachedItems(reached())) keep(seenKey(item), 'seen')
        celebrateMilestone({ id: BASELINE, type: 'seen', cleanDate: profile?.cleanDate })
        return
      }
      // On a slow phone Home's code may still be coming: there is no stage until there is a Home under it.
      for (let tries = 0; tries < 100 && !left && !document.querySelector('[data-testid="button-arrange-top"]'); tries++) {
        await new Promise((done) => window.setTimeout(done, 100))
      }
      // The stage's own code too, so nothing can be opened between deciding to show it and showing it.
      if (left || !(await loadStage().catch(() => null)) || left) return
      const items = freshItems(reached())
      if (!items.length) return
      if (touched || document.hidden || document.querySelector('[role="dialog"], [role="alertdialog"]')) {
        // No stage while the member is doing something, but a keytag must not be left waiting off the ring for one.
        for (const item of items) {
          if (item.kind !== 'keytag') continue
          celebrateMilestone({ id: `keytag-${item.id}`, type: 'keytag', milestone: item.id, celebratedAtISO: new Date().toISOString() })
        }
        return
      }
      // Seen as it is shown, so closing the app part way never brings it back.
      for (const item of items) keep(seenKey(item), 'seen')
      setMoment(items)
    }, SETTLE_MS)
    return () => {
      left = true
      window.clearTimeout(timer)
      window.removeEventListener('pointerdown', touch, true)
      window.removeEventListener('keydown', touch, true)
    }
    // Not on a new day: the moment greets an arrival, it never lands on a Home already in use.
  }, [ready, location, discreet, cleanDate])

  // Leaving Home, or turning discreet on, takes it away for good: it has been seen.
  if (moment && (location !== '/' || discreet)) setMoment(null)
  if (!moment || location !== '/' || discreet) return null
  return (
    <Suspense fallback={null}>
      <UnlockStage items={moment} onClose={() => setMoment(null)} />
    </Suspense>
  )
}
