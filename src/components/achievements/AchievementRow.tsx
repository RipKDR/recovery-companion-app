import type { LucideIcon } from 'lucide-react'
import { RowButton, RowGlyph } from '@/components/ui/section'
import { achievementText, type Achievement } from '@/lib/achievements'

/** Criteria that are simply met or not; a "0 of 1" or "3 of 4" count would mean nothing. */
const ALL_OR_NOTHING: ReadonlySet<string> = new Set(['step_completed', 'has_sponsor'])

interface DoneRowProps {
  achievement: Achievement
  icon: LucideIcon
  /** "Done 12 November 2026", or just "Done" when the date was not kept. */
  doneLabel: string
  onOpen: () => void
}

/** Something the member has done: a filled disc, the day it happened, and a sheet with the rest. */
export function DoneAchievementRow({ achievement, icon: Icon, doneLabel, onOpen }: DoneRowProps) {
  return (
    <RowButton
      onClick={onOpen}
      testId={`achievement-${achievement.id}`}
      data-state="done"
      leading={
        <RowGlyph strong>
          <Icon className="h-[min(1.125rem,5vw)] w-[min(1.125rem,5vw)]" aria-hidden="true" />
        </RowGlyph>
      }
      title={achievementText(achievement, 'title')}
      detail={doneLabel}
    />
  )
}

interface AheadRowProps {
  achievement: Achievement
  icon: LucideIcon
  progress: number
}

/**
 * Something still ahead: a dashed ring where the disc will be, what it takes, and how far along the member is when a
 * count means something. Nothing here ever goes backwards on its own: counts only grow, and clean days only reset when
 * the member changes their clean date.
 */
export function AheadAchievementRow({ achievement, icon: Icon, progress }: AheadRowProps) {
  const { target, type } = achievement.criteria
  const shown = Math.max(0, Math.min(progress, target))
  const showCount = !ALL_OR_NOTHING.has(type) && target > 1 && shown > 0
  const description = achievementText(achievement, 'description')

  return (
    <div className="flex min-h-14 items-center gap-3.5 py-2.5" data-testid={`achievement-${achievement.id}`} data-state="ahead">
      <span className="flex w-[min(3rem,15vw)] shrink-0 items-center">
        <span className="flex size-[min(2.5rem,12.5vw)] items-center justify-center rounded-full border border-dashed border-foreground/30 text-muted-foreground">
          <Icon className="h-[min(1.125rem,5vw)] w-[min(1.125rem,5vw)]" aria-hidden="true" />
        </span>
      </span>
      <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">
        <span className="block text-[0.9375rem] font-semibold leading-snug text-foreground/80">
          {achievementText(achievement, 'title')}
          <span className="sr-only">, not yet</span>
        </span>
        {description && <span className="mt-0.5 block text-sm leading-snug text-muted-foreground">{description}</span>}
        {showCount && (
          <span className="mt-2 flex items-center gap-3">
            <span aria-hidden="true" className="h-1 flex-1 overflow-hidden rounded-full bg-foreground/[0.08]">
              <span className="block h-full rounded-full bg-foreground/70" style={{ width: `${(shown / target) * 100}%` }} />
            </span>
            <span
              className="min-w-0 text-xs font-medium tabular-nums text-muted-foreground"
              data-testid={`progress-${achievement.id}`}
            >
              {shown} of {target}
            </span>
          </span>
        )}
      </span>
    </div>
  )
}