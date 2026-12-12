import { useState } from 'react'
import { Check } from 'lucide-react'
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from '@/components/ui/drawer'
import { cn } from '@/lib/utils'
import type { DailyCard } from '@/store/types'
import { eveningSummary, middaySummary, morningSummary, type StayedCleanAnswer, type StayedConnected } from './check-in-data'
import { EveningInventoryForm } from './EveningInventoryForm'
import { HomeSection } from './HomeSection'
import { MiddayPulseForm } from './MiddayPulseForm'
import { MorningIntentionForm } from './MorningIntentionForm'

type Part = 'morning' | 'midday' | 'evening'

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

function partOfDay(hour: number): Part {
  if (hour < 12) return 'morning'
  if (hour < 17) return 'midday'
  return 'evening'
}

type MarkState = 'done' | 'now' | 'later'

/** Done is filled with a check; now is a ring with a dot; later is an empty ring. Shape carries it, not colour. */
function Mark({ state }: { state: MarkState }) {
  if (state === 'done') {
    return (
      <span className="relative z-10 flex h-7 w-7 items-center justify-center rounded-full bg-foreground text-background">
        <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />
      </span>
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
  /** "Sat 12 Dec", for the section's corner. */
  dateLabel: string
  /** The hour in the member's timezone, 0 to 23, which decides the part of the day marked "now". */
  hour: number
  discreet: boolean
  onMorning: (intention: string, custom?: string, reminder?: string) => void
  onMidday: (mood: number, craving: number, context: string[]) => void
  onEvening: (stayedClean: StayedCleanAnswer, connected: StayedConnected, gratitude?: string, improvement?: string) => void
}

/**
 * The day in three parts on one rail. Each part opens its check-in in a sheet, so Home stays a glance and the form
 * gets the whole screen. A finished part shows what the member said, or just "Done" in discreet mode.
 */
export function TodayRhythm({ dailyCard, dateLabel, hour, discreet, onMorning, onMidday, onEvening }: TodayRhythmProps) {
  const [open, setOpen] = useState<Part | null>(null)
  const now = partOfDay(hour)
  const summaries: Record<Part, string | undefined> = {
    morning: morningSummary(dailyCard),
    midday: middaySummary(dailyCard),
    evening: eveningSummary(dailyCard),
  }
  const doneCount = PARTS.filter((part) => summaries[part.key] !== undefined).length
  const active = PARTS.find((part) => part.key === open)

  return (
    <HomeSection id="today-heading" label="Today" meta={`${dateLabel} · ${doneCount} of 3`} testId="today-rhythm">
      <ol className="relative">
        {/* the rail through the marks */}
        <span aria-hidden="true" className="absolute bottom-7 left-[13px] top-7 w-0.5 bg-border" />
        {PARTS.map((part) => {
          const summary = summaries[part.key]
          const state: MarkState = summary !== undefined ? 'done' : part.key === now ? 'now' : 'later'
          return (
            <li key={part.key}>
              <button
                type="button"
                onClick={() => setOpen(part.key)}
                className="group -mx-3 flex min-h-16 w-[calc(100%+1.5rem)] items-center gap-3.5 rounded-2xl px-3 py-3 text-left transition-colors duration-150 hover:bg-foreground/[0.04] active:bg-foreground/[0.07] focus-visible:outline-2 focus-visible:outline-offset-[-2px]"
                data-testid={`rhythm-${part.key}`}
              >
                <span className="flex w-12 shrink-0 items-center">
                  <Mark state={state} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline gap-2">
                    <span className="text-[0.9375rem] font-semibold text-foreground">{part.title}</span>
                    <span className="font-mono text-[0.625rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                      {state === 'now' ? `${part.when}, now` : part.when}
                    </span>
                  </span>
                  <span className="mt-0.5 block truncate text-sm text-muted-foreground">
                    {summary === undefined ? part.prompt : discreet ? 'Done' : summary}
                  </span>
                </span>
                {/* Discreet mode already shows "Done" as the visible line; don't say it twice. */}
                {!(discreet && summary !== undefined) && (
                  <span className="sr-only">{state === 'done' ? 'Done.' : 'Not done yet.'}</span>
                )}
              </button>
            </li>
          )
        })}
      </ol>

      <Drawer open={open !== null} onOpenChange={(next) => !next && setOpen(null)}>
        <DrawerContent className="max-h-[94dvh] rounded-t-[1.75rem] border-border/80 bg-background">
          {active && (
            <div className="overflow-y-auto px-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-5">
              <p className="font-mono text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                {active.when}
              </p>
              <DrawerTitle className="mt-1 text-2xl font-bold tracking-[-0.02em] text-foreground">{active.title}</DrawerTitle>
              <DrawerDescription className="mt-1 text-base text-muted-foreground">{active.description}</DrawerDescription>
              <div className="mt-6">
                {active.key === 'morning' && (
                  <MorningIntentionForm
                    dailyCard={dailyCard}
                    onComplete={(...args) => {
                      onMorning(...args)
                      setOpen(null)
                    }}
                  />
                )}
                {active.key === 'midday' && (
                  <MiddayPulseForm
                    dailyCard={dailyCard}
                    onComplete={(...args) => {
                      onMidday(...args)
                      setOpen(null)
                    }}
                  />
                )}
                {active.key === 'evening' && (
                  <EveningInventoryForm
                    dailyCard={dailyCard}
                    onComplete={(...args) => {
                      onEvening(...args)
                      setOpen(null)
                    }}
                  />
                )}
              </div>
            </div>
          )}
        </DrawerContent>
      </Drawer>
    </HomeSection>
  )
}
