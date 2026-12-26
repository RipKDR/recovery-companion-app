import { useEffect, useState } from 'react'
import { format, parseISO } from 'date-fns'
import { ArrowRight, Check } from 'lucide-react'
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from '@/components/ui/drawer'
import { cn } from '@/lib/utils'
import type { DailyCard } from '@/store/types'
import { useRecoveryStore } from '@/store'
import { eveningSummary, middaySummary, morningSummary, partOfDay, type StayedCleanAnswer, type StayedConnected } from './check-in-data'
import { EveningInventoryForm } from './EveningInventoryForm'
import { Section } from '@/components/ui/section'
import { MiddayPulseForm } from './MiddayPulseForm'
import { MorningIntentionForm } from './MorningIntentionForm'

export type Part = 'morning' | 'midday' | 'evening'

interface PartSpec {
  key: Part
  when: string
  title: string
  prompt: string
  description: string
}

const PARTS: readonly PartSpec[] = [
  {
    key: 'morning',
    when: 'Morning',
    title: 'Set the tone',
    prompt: 'One intention for today',
    description: 'Pick one thing for today to be about.',
  },
  {
    key: 'midday',
    when: 'Midday',
    title: 'Pulse check',
    prompt: 'Mood, cravings, where you are',
    description: 'A few seconds to see how the day is landing.',
  },
  {
    key: 'evening',
    when: 'Evening',
    title: 'Tiny inventory',
    prompt: 'Look back on the day, without a score',
    description: 'What happened, who you reached, what you would keep.',
  },
]

type MarkState = 'done' | 'now' | 'later'

/** Done is filled with a check; now is a ring with a dot; later is an empty ring. Shape carries it, not colour. */
function Mark({ state, settling }: { state: MarkState; settling: boolean }) {
  if (state === 'done') {
    const disc = (
      <span
        className={cn('relative z-10 flex h-7 w-7 items-center justify-center rounded-full bg-foreground text-background', settling && 'motion-stamp')}
        data-testid="rhythm-done-mark"
      >
        <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />
      </span>
    )
    // The ring it was stays underneath, so the mark is never missing while the new one comes down on it.
    return settling ? (
      <span className="relative flex">
        <span className="absolute inset-0 rounded-full border-2 border-foreground bg-background" />
        {disc}
      </span>
    ) : (
      disc
    )
  }
  return (
    <span
      className={cn(
        'relative z-10 flex h-7 w-7 items-center justify-center rounded-full border-2 bg-background',
        state === 'now' ? 'border-foreground' : 'border-border',
      )}
    >
      {state === 'now' && <span className="h-2 w-2 rounded-full bg-foreground" />}
    </span>
  )
}

interface TodayRhythmProps {
  dailyCard?: DailyCard
  /** Today's key. A check-in belongs to the day it was opened, even if it is saved after midnight. */
  today: string
  /** A part to open straight away, from a reminder. */
  requested?: Part
  onRequestDone?: () => void
  /** "Sat 12 Dec", for the section's corner. */
  dateLabel: string
  /** The hour in the member's timezone, 0 to 23, which decides the part of the day marked "now". */
  hour: number
  discreet: boolean
  onMorning: (date: string, intention: string, custom?: string, reminder?: string) => void
  onMidday: (date: string, mood: number, craving: number, context: string[]) => void
  onEvening: (date: string, stayedClean: StayedCleanAnswer, connected: StayedConnected, gratitude?: string, improvement?: string) => void
}

/**
 * The day in three parts on one rail. Each part opens its check-in in a sheet, so Home stays a glance and the form
 * gets the whole screen. A finished part shows what the member said, or just "Done" in discreet mode.
 */
export function TodayRhythm({ dailyCard, today, requested, onRequestDone, dateLabel, hour, discreet, onMorning, onMidday, onEvening }: TodayRhythmProps) {
  const setCheckInDraft = useRecoveryStore((state) => state.setCheckInDraft)
  const [open, setOpen] = useState<Part | null>(null)
  const [openedOn, setOpenedOn] = useState(today)
  const [queued, setQueued] = useState<Part>()
  // The part finished just now, on this visit. Coming back to Home finds it simply done.
  const [settled, setSettled] = useState<Part>()
  const start = (part: Part) => {
    setOpenedOn(today)
    setOpen(part)
  }
  // A reminder asks for a part: open it once, then let the page forget the request.
  const [handled, setHandled] = useState<Part>()
  if (requested !== handled) {
    setHandled(requested)
    // An open check-in keeps its own day and what has been typed: a reminder never replaces it.
    if (requested && open === null) start(requested)
    else if (requested && (requested !== open || today !== openedOn)) setQueued(requested)
  }
  useEffect(() => {
    if (requested) onRequestDone?.()
  }, [requested, onRequestDone])
  const now = partOfDay(hour)
  const summaries: Record<Part, string | undefined> = {
    morning: morningSummary(dailyCard),
    midday: middaySummary(dailyCard),
    evening: eveningSummary(dailyCard),
  }
  const doneCount = PARTS.filter((part) => summaries[part.key] !== undefined).length
  const active = PARTS.find((part) => part.key === open)
  const finish = (part: Part) => {
    if (summaries[part] === undefined) setSettled(part)
    setOpen(null)
  }

  return (
    <Section
      id="today-heading"
      label="Today"
      meta={
        <span className="flex flex-wrap items-center justify-end gap-x-2.5 gap-y-1">
          {dateLabel && <span>{dateLabel}</span>}
          <span aria-hidden="true" className="flex gap-1">
            {PARTS.map((part) => (
              <span
                key={part.key}
                className="relative h-1.5 w-3.5 overflow-hidden rounded-full bg-foreground/15"
              >
                {summaries[part.key] !== undefined && (
                  <span className={cn('absolute inset-0 rounded-full bg-foreground', settled === part.key && 'motion-fill [--motion-delay:260ms]')} />
                )}
              </span>
            ))}
          </span>
          <span>{doneCount} of 3</span>
        </span>
      }
      testId="today-rhythm"
    >
      <ol className="relative">
        {/* the rail through the marks */}
        <span aria-hidden="true" className="absolute bottom-7 left-[13px] top-7 w-0.5 bg-border" />
        {PARTS.map((part) => {
          const summary = summaries[part.key]
          const state: MarkState = summary !== undefined ? 'done' : part.key === now ? 'now' : 'later'
          // The part of the day it is now, still to do, stands out as a card: the one thing Home asks for.
          const featured = state === 'now'
          return (
            <li key={part.key} className={cn(featured && 'my-1.5')}>
              <button
                type="button"
                onClick={() => start(part.key)}
                className={cn(
                  'group relative -mx-[min(0.75rem,3.75vw)] flex min-h-16 w-[calc(100%+min(1.5rem,7.5vw))] items-center gap-3.5 rounded-2xl px-[min(0.75rem,3.75vw)] py-3 text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-[-2px]',
                  featured
                    ? 'rounded-3xl border border-border/80 bg-card py-4 shadow-[0_1px_2px_hsl(0_0%_0%/0.06)] hover:bg-card/80 active:bg-foreground/[0.05]'
                    : 'hover:bg-foreground/[0.04] active:bg-foreground/[0.07]',
                )}
                data-testid={`rhythm-${part.key}`}
              >
                <span className="flex w-[min(3rem,11vw)] shrink-0 items-center">
                  {/* Held back until the sheet is mostly out of the way. */}
                  <span className="flex [--motion-delay:280ms]">
                    <Mark state={state} settling={settled === part.key} />
                  </span>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-baseline gap-x-2 gap-y-1 [overflow-wrap:anywhere]">
                    <span
                      className={cn(
                        'text-foreground',
                        featured
                          ? 'font-serif text-[1.375rem] font-medium leading-tight tracking-[-0.015em] [font-optical-sizing:auto]'
                          : 'text-[0.9375rem] font-semibold',
                      )}
                    >
                      {part.title}
                    </span>
                    <span className="text-[0.75rem] font-medium text-muted-foreground">
                      {state === 'now' ? `${part.when}, now` : part.when}
                    </span>
                  </span>
                  <span
                    className={cn('mt-0.5 block text-sm text-muted-foreground [overflow-wrap:anywhere]', settled === part.key && 'motion-rise [--motion-delay:220ms]')}
                  >
                    {discreet ? (summary === undefined ? 'Check in' : 'Done') : summary ?? part.prompt}
                  </span>
                </span>
                {featured && (
                  <span
                    aria-hidden="true"
                    className="flex size-[min(2.5rem,11vw)] shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground transition-transform duration-150 group-active:scale-95 motion-reduce:transition-none"
                  >
                    <ArrowRight className="h-4 w-4" />
                  </span>
                )}
                {/* Discreet mode already shows "Done" as the visible line; don't say it twice. */}
                {!(discreet && summary !== undefined) && (
                  <span className="sr-only">{state === 'done' ? 'Done.' : 'Not done yet.'}</span>
                )}
              </button>
            </li>
          )
        })}
      </ol>

      {dailyCard?.morningReminder && !discreet && (
        <figure className="mt-3 border-l-2 border-foreground/25 py-1 pl-4" data-testid="morning-line">
          <figcaption className="text-[0.8125rem] font-semibold text-muted-foreground">If today gets hard</figcaption>
          <blockquote className="mt-1 font-serif text-xl leading-snug text-foreground [overflow-wrap:anywhere]">{dailyCard.morningReminder}</blockquote>
        </figure>
      )}

      {queued && !open && (
        <div role="status" className="mt-3 flex flex-wrap justify-between gap-2">
          <button type="button" className="min-h-11 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground" data-testid="queued-reminder"
            onClick={() => { start(queued); setQueued(undefined) }}>
            Open today’s {queued} reminder
          </button>
          <button type="button" className="min-h-11 px-3 text-sm font-semibold" onClick={() => setQueued(undefined)}>Dismiss</button>
        </div>
      )}
      <Drawer open={open !== null} onOpenChange={(next) => !next && setOpen(null)}>
        <DrawerContent className="max-h-[94dvh] rounded-t-[1.75rem] border-border/80 bg-background">
          {active && (
            <div className="overflow-y-auto px-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-5">
              <p className="text-[0.8125rem] font-semibold text-muted-foreground">
                {openedOn === today ? active.when : `${active.when}, for ${format(parseISO(openedOn), 'EEEE d MMMM')}`}
              </p>
              <DrawerTitle className="mt-1 font-serif text-[1.875rem] font-medium leading-[1.1] tracking-[-0.02em] [font-optical-sizing:auto] text-foreground">{active.title}</DrawerTitle>
              <DrawerDescription className="mt-1 text-base text-muted-foreground">{active.description}</DrawerDescription>
              {open && dailyCard?.checkInDrafts?.[open] && (
                <p className="mt-2 text-sm text-foreground" data-testid="checkin-draft-restored">
                  {discreet ? 'Unsaved draft restored' : 'Unsaved answers restored. Save to keep this check-in.'}
                </p>
              )}
              <div className="mt-6">
                {active.key === 'morning' && (
                  <MorningIntentionForm
                    dailyCard={dailyCard}
                    onDraft={(draft) => setCheckInDraft(openedOn, 'morning', draft)}
                    onComplete={(...args) => {
                      onMorning(openedOn, ...args)
                      finish('morning')
                    }}
                  />
                )}
                {active.key === 'midday' && (
                  <MiddayPulseForm
                    dailyCard={dailyCard}
                    onDraft={(draft) => setCheckInDraft(openedOn, 'midday', draft)}
                    onComplete={(...args) => {
                      onMidday(openedOn, ...args)
                      finish('midday')
                    }}
                  />
                )}
                {active.key === 'evening' && (
                  <EveningInventoryForm
                    dailyCard={dailyCard}
                    onDraft={(draft) => setCheckInDraft(openedOn, 'evening', draft)}
                    onComplete={(...args) => {
                      onEvening(openedOn, ...args)
                      finish('evening')
                    }}
                  />
                )}
              </div>
            </div>
          )}
        </DrawerContent>
      </Drawer>
    </Section>
  )
}