import { useCallback, useEffect, useMemo, useState } from 'react'
import { format, isValid } from 'date-fns'
import { Footprints, LifeBuoy, NotebookPen, Sparkles, Sunrise, Users, type LucideIcon } from 'lucide-react'
import { useRecoveryStore } from '@/store'
import type { UnlockedAchievement } from '@/store/types'
import { Section } from '@/components/ui/section'
import { MilestoneDialog } from '@/components/MilestoneDialog'
import { useAchievementUnlocks } from '@/hooks/use-achievement-unlocks'
import { AheadAchievementRow, DoneAchievementRow } from '@/components/achievements/AchievementRow'
import {
  achievementPoints,
  achievementText,
  getAchievementProgress,
  isTrackedAchievement,
  loadAchievements,
  type Achievement,
  type Milestone,
} from '@/lib/achievements'

interface Category {
  id: string
  label: string
  icon: LucideIcon
}

const CATEGORIES: Category[] = [
  { id: 'sobriety', label: 'Clean time', icon: Sunrise },
  { id: 'step-work', label: 'Steps', icon: Footprints },
  { id: 'community', label: 'Fellowship', icon: Users },
  { id: 'self-care', label: 'Self-care', icon: NotebookPen },
  { id: 'crisis', label: 'Hard days', icon: LifeBuoy },
]
const OTHER: Category = { id: 'other', label: 'Other', icon: Sparkles }

type LoadState = 'loading' | 'ready' | 'failed'

interface Opened {
  achievement: Achievement
  category: Category
  doneLabel: string
}

function doneLabel(unlocked: UnlockedAchievement): string {
  const iso = unlocked.unlockedAtISO
  if (typeof iso !== 'string') return 'Done'
  const date = new Date(iso)
  return isValid(date) ? `Done ${format(date, 'd MMMM yyyy')}` : 'Done'
}

function unlockedTime(unlocked: UnlockedAchievement | undefined): number {
  const iso = unlocked?.unlockedAtISO
  const time = typeof iso === 'string' ? new Date(iso).getTime() : Number.NaN
  return Number.isNaN(time) ? 0 : time
}

const HEADING = 'font-serif text-[2.5rem] font-medium leading-none tracking-[-0.025em] text-foreground [font-optical-sizing:auto]'

/**
 * Achievements, in More. A record of what the member has done, one section per part of recovery, with what is still
 * ahead beside it, and the points each is worth. Achievements nothing in the app can record yet are left out until
 * they are unlocked.
 */
export default function Achievements() {
  const [achievements, setAchievements] = useState<Achievement[]>([])
  const [loadState, setLoadState] = useState<LoadState>('loading')
  const [attempt, setAttempt] = useState(0)
  const [opened, setOpened] = useState<Opened | null>(null)
  const [sheetOpen, setSheetOpen] = useState(false)

  const profile = useRecoveryStore((s) => s.profile)
  const stepAnswers = useRecoveryStore((s) => s.stepAnswers)
  const journalEntries = useRecoveryStore((s) => s.journalEntries)
  const streaks = useRecoveryStore((s) => s.streaks)
  const dailyCards = useRecoveryStore((s) => s.dailyCards)
  const meetings = useRecoveryStore((s) => s.meetings)
  const fellowshipContacts = useRecoveryStore((s) => s.fellowshipContacts)
  const unlockedAchievements = useRecoveryStore((s) => s.unlockedAchievements)

  // Record anything already met, so a goal never sits here at "7 of 7" waiting for Home to be opened.
  useAchievementUnlocks()

  useEffect(() => {
    let cancelled = false
    loadAchievements().then((loaded) => {
      if (cancelled) return
      setAchievements(loaded)
      // The content file always has entries; an empty list means the fetch failed (loadAchievements doesn't throw).
      setLoadState(loaded.length > 0 ? 'ready' : 'failed')
    })
    return () => {
      cancelled = true
    }
  }, [attempt])

  const sections = useMemo(() => {
    const progressState = {
      profile,
      stepAnswers,
      journalEntries,
      streaks,
      dailyCards,
      meetings,
      fellowshipContacts,
      unlockedAchievements,
    }
    const unlocked = unlockedAchievements || {}
    const known = new Set(CATEGORIES.map((category) => category.id))
    return [...CATEGORIES, OTHER]
      .map((category) => {
        const items = achievements
          .filter((achievement) =>
            category === OTHER ? !known.has(achievement.category) : achievement.category === category.id,
          )
          .filter((achievement) => isTrackedAchievement(achievement) || unlocked[achievement.id])
        const done = items
          .filter((achievement) => unlocked[achievement.id])
          .map((achievement) => ({ achievement, unlocked: unlocked[achievement.id] }))
          .sort((a, b) => unlockedTime(b.unlocked) - unlockedTime(a.unlocked))
        const ahead = items
          .filter((achievement) => !unlocked[achievement.id])
          .map((achievement) => ({ achievement, progress: getAchievementProgress(achievement, progressState) }))
        return { category, done, ahead, total: items.length }
      })
      .filter((section) => section.total > 0)
  }, [achievements, profile, stepAnswers, journalEntries, streaks, dailyCards, meetings, fellowshipContacts, unlockedAchievements])

  const doneCount = sections.reduce((sum, section) => sum + section.done.length, 0)
  const totalCount = sections.reduce((sum, section) => sum + section.total, 0)
  const pointsEarned = sections.reduce(
    (sum, section) => sum + section.done.reduce((inner, { achievement }) => inner + achievementPoints(achievement), 0),
    0,
  )

  const open = useCallback((next: Opened) => {
    setOpened(next)
    setSheetOpen(true)
  }, [])

  const milestone: Milestone | null = opened
    ? {
        id: opened.achievement.id,
        type: 'achievement',
        milestone: opened.achievement.id,
        title: achievementText(opened.achievement, 'title'),
        message: achievementText(opened.achievement, 'description'),
      }
    : null

  return (
    <div className="mx-auto max-w-2xl px-6 pb-[calc(7rem+env(safe-area-inset-bottom))] pt-8">
      <h1 className={HEADING}>Achievements</h1>

      {loadState === 'loading' && (
        <p className="mt-3 text-base text-muted-foreground" aria-busy="true" data-testid="achievements-loading">
          Loading…
        </p>
      )}

      {loadState === 'failed' && (
        <div className="mt-3" data-testid="achievements-failed">
          <p className="font-serif text-[1.875rem] font-medium leading-[1.1] tracking-[-0.02em] [font-optical-sizing:auto]">The list didn't load</p>
          <p className="mt-2 text-base text-muted-foreground">
            What you've done is still saved on this phone. Try again in a moment.
          </p>
          <button
            type="button"
            onClick={() => {
              setLoadState('loading')
              setAttempt((value) => value + 1)
            }}
            className="mt-5 flex min-h-12 items-center justify-center rounded-full bg-foreground px-6 text-[0.9375rem] font-semibold text-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            data-testid="button-retry-achievements"
          >
            Try again
          </button>
        </div>
      )}

      {loadState === 'ready' && (
        <>
          <div className="mt-7 rounded-[2rem] border border-border/80 bg-card px-5 pb-5 pt-6" data-testid="achievements-summary">
            <p className="flex items-baseline gap-2" data-testid="text-achievements-points">
              <span className="font-serif text-[3.5rem] font-medium leading-none tracking-[-0.03em] tabular-nums text-foreground [font-optical-sizing:auto]">
                {pointsEarned.toLocaleString()}
              </span>{' '}
              <span className="text-[0.9375rem] font-semibold text-muted-foreground">points</span>
            </p>
            <p className="mt-4 text-[1.0625rem] font-semibold tracking-[-0.01em] text-foreground" data-testid="text-achievements-done">
              {doneCount === 0 ? 'The first ones are close' : `${doneCount} done so far`}
            </p>
            <p className="mt-1 text-sm leading-snug text-muted-foreground">
              {doneCount === 0
                ? 'Write a journal entry or do a check-in, and it shows up here.'
                : 'Once something is done here, it stays done.'}
            </p>
            {totalCount > 0 && (
              <div className="mt-4 flex items-center gap-3">
                <span aria-hidden="true" className="h-1.5 flex-1 overflow-hidden rounded-full bg-foreground/[0.08]">
                  <span
                    className="block h-full rounded-full bg-foreground"
                    style={{ width: `${Math.max(doneCount > 0 ? 3 : 0, (doneCount / totalCount) * 100)}%` }}
                  />
                </span>
                <span className="shrink-0 text-[0.8125rem] font-medium tabular-nums text-muted-foreground">
                  {doneCount} of {totalCount}
                </span>
              </div>
            )}
          </div>

          <div className="mt-9 space-y-8">
            {sections.map(({ category, done, ahead, total }) => (
              <Section
                card
                key={category.id}
                id={`achievements-${category.id}`}
                label={category.label}
                meta={<span data-testid={`count-${category.id}`}>{`${done.length} of ${total}`}</span>}
                testId={`section-${category.id}`}
              >
                <ul className="[&>li+li]:border-t [&>li+li]:border-border/60">
                  {done.map(({ achievement, unlocked }) => {
                    const label = doneLabel(unlocked)
                    return (
                      <li key={achievement.id}>
                        <DoneAchievementRow
                          achievement={achievement}
                          icon={category.icon}
                          doneLabel={label}
                          onOpen={() => open({ achievement, category, doneLabel: label })}
                        />
                      </li>
                    )
                  })}
                  {ahead.map(({ achievement, progress }) => (
                    <li key={achievement.id}>
                      <AheadAchievementRow achievement={achievement} icon={category.icon} progress={progress} />
                    </li>
                  ))}
                </ul>
              </Section>
            ))}
          </div>
        </>
      )}

      <MilestoneDialog
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        milestone={milestone}
        eyebrow={opened ? `${opened.category.label}, ${opened.doneLabel}` : undefined}
      />
    </div>
  )
}
