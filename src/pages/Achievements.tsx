import { useCallback, useEffect, useMemo, useState } from 'react'
import { format, isValid } from 'date-fns'
import { Footprints, LifeBuoy, NotebookPen, Sparkles, Sunrise, Users, type LucideIcon } from 'lucide-react'
import { useRecoveryStore } from '@/store'
import type { UnlockedAchievement } from '@/store/types'
import { Section } from '@/components/ui/section'
import { MilestoneDialog } from '@/components/MilestoneDialog'
import { useAchievementUnlocks } from '@/hooks/use-achievement-unlocks'
import { AheadAchievementRow, DoneAchievementTile } from '@/components/achievements/AchievementRow'
import {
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

const HEADING = 'font-serif text-[min(2.5rem,12vw)] font-medium leading-none tracking-[-0.025em] text-foreground [font-optical-sizing:auto]'

/** Milestones are a record, not a score. */
export default function Achievements() {
  const [achievements, setAchievements] = useState<Achievement[]>([])
  const [loadState, setLoadState] = useState<LoadState>('loading')
  const [attempt, setAttempt] = useState(0)
  const [opened, setOpened] = useState<Opened | null>(null)
  const [sheetOpen, setSheetOpen] = useState(false)

  const profile = useRecoveryStore((s) => s.profile)
  const stepAnswers = useRecoveryStore((s) => s.stepAnswers)
  const stepBooks = useRecoveryStore((s) => s.stepBooks)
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
      stepBooks,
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
        return { category, done, ahead }
      })
      .filter((section) => section.done.length || section.ahead.length)
  }, [achievements, profile, stepAnswers, stepBooks, journalEntries, streaks, dailyCards, meetings, fellowshipContacts, unlockedAchievements])

  // Newest first, whatever they were for.
  const kept = sections
    .flatMap(({ category, done }) => done.map((item) => ({ ...item, category })))
    .sort((a, b) => unlockedTime(b.unlocked) - unlockedTime(a.unlocked))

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
          <p className="mt-3 text-base text-muted-foreground">Your milestones, with the dates you reached them.</p>
          <div className="mt-9 space-y-8">
            {kept.length > 0 && (
              <Section id="achievements-kept" label="Kept" testId="section-kept">
                <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,9rem),1fr))] gap-3">
                  {kept.map(({ achievement, unlocked, category }) => {
                    const label = doneLabel(unlocked)
                    return (
                      <li key={achievement.id}>
                        <DoneAchievementTile achievement={achievement} icon={category.icon} doneLabel={label} onOpen={() => open({ achievement, category, doneLabel: label })} />
                      </li>
                    )
                  })}
                </ul>
              </Section>
            )}
            {sections.filter((section) => section.ahead.length).map(({ category, ahead }) => (
              <Section
                card
                key={category.id}
                id={`achievements-${category.id}`}
                label={category.label}
                testId={`section-${category.id}`}
              >
                <ul className="[&>li+li]:border-t [&>li+li]:border-border/60">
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