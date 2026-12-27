import { useState } from 'react'
import { Link } from 'wouter'
import { haptics } from '@/lib/haptics'
import type { CheckInDraft, DailyCard } from '@/store/types'
import { MOOD_LABELS } from './check-in-data'
import { HardMoment } from './HardMoment'
import { Choice, OptionalRating, Question, Submit } from './check-in-kit'

/** The same line the "high cravings" note uses. */
const STRONG_CRAVING = 7

const CONTEXT_OPTIONS = ['Hungry', 'Angry', 'Lonely', 'Tired', 'Alone', 'With people', 'Bored', 'Stressed']

const contextId = (option: string) => `context-${option.toLowerCase().replace(' ', '-')}`

interface MiddayPulseFormProps {
  dailyCard?: DailyCard
  onComplete: (mood: number | undefined, craving: number | undefined, context: string[]) => void
  onDraft?: (draft: CheckInDraft | undefined) => void
}

/** Pulse check: mood, cravings and where the member is, in a few seconds. */
export function MiddayPulseForm({ dailyCard, onComplete, onDraft }: MiddayPulseFormProps) {
  // A draft is a snapshot: a cleared rating must not reappear from the saved check-in.
  const pulse = dailyCard?.middayPulseCheck
  const [draft, setDraft] = useState<CheckInDraft>({
    middayContext: pulse?.context,
    ...(dailyCard?.checkInDrafts?.midday ?? { middayMood: pulse?.mood, middayCraving: pulse?.craving }),
  })
  const { middayMood: mood, middayCraving: craving, middayContext: context = [] } = draft
  const keep = (change: CheckInDraft) => {
    const next = { ...draft, ...change }
    setDraft(next)
    onDraft?.(next)
  }

  const strong = craving !== undefined && craving >= STRONG_CRAVING
  const toggleContext = (option: string) => {
    const next = context.includes(option) ? context.filter((item) => item !== option) : [...context, option]
    keep({ middayContext: next })
  }

  const complete = () => {
    haptics.light()
    onComplete(mood, craving, context)
  }

  return (
    <div className="space-y-7" data-testid="midday-pulse-check">
      <OptionalRating
        question="How's your mood?"
        label="Mood"
        testId="mood-slider"
        min={1}
        max={5}
        value={mood}
        describe={(score) => MOOD_LABELS[score - 1]}
        onChange={(score) => { haptics.light(); keep({ middayMood: score }) }}
      />
      <OptionalRating
        question="Any cravings?"
        label="Craving"
        testId="craving-slider"
        min={0}
        max={10}
        value={craving}
        describe={(score) => score === 0 ? 'None' : `${score} of 10`}
        onChange={(score) => { haptics.light(); keep({ middayCraving: score }) }}
      />
      {strong && (
        <HardMoment line={dailyCard?.morningReminder}>That's strong. You don't have to sit with it alone.</HardMoment>
      )}
      <div className="space-y-3" role="group" aria-labelledby="context-question">
        <Question id="context-question">Right now I'm</Question>
        <div className="flex flex-wrap gap-2">
          {CONTEXT_OPTIONS.map((option) => (
            <Choice
              key={option}
              shape="chip"
              id={contextId(option)}
              pressed={context.includes(option)}
              onPress={() => toggleContext(option)}
              testId={contextId(option)}
            >
              {option}
            </Choice>
          ))}
        </div>
      </div>
      {context.includes('Hungry') && <p role="status">Have a bite to eat. What’s within reach?</p>}
      {context.includes('Angry') && !strong && <HardMoment>Give it a minute. Want to call someone?</HardMoment>}
      {context.includes('Lonely') && (
        <Link href="/meetings" className="flex min-h-12 items-center justify-center rounded-full bg-foreground/[0.07] px-4 text-center font-semibold focus-visible:outline-2 focus-visible:outline-ring" data-testid="checkin-meeting">
          Find a meeting
        </Link>
      )}
      {context.includes('Tired') && <p role="status">Time for a rest? Put the phone aside and get some sleep.</p>}
      <Submit onPress={complete} testId="complete-midday-pulse" ariaLabel="Complete pulse check">
        Save check-in
      </Submit>
    </div>
  )
}