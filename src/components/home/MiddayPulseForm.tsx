import { useState } from 'react'
import { Slider } from '@/components/ui/slider'
import { haptics } from '@/lib/haptics'
import type { CheckInDraft, DailyCard } from '@/store/types'
import { MOOD_LABELS } from './check-in-data'
import { HardMoment } from './HardMoment'
import { Choice, Question, Submit } from './check-in-kit'

/** The same line the "high cravings" note uses. */
const STRONG_CRAVING = 7

const CONTEXT_OPTIONS = ['Alone', 'With people', 'Bored', 'Stressed', 'Hungry']

const contextId = (option: string) => `context-${option.toLowerCase().replace(' ', '-')}`

interface MiddayPulseFormProps {
  dailyCard?: DailyCard
  onComplete: (mood: number, craving: number, context: string[]) => void
  onDraft?: (draft: CheckInDraft | undefined) => void
}

/** Pulse check: mood, cravings and where the member is, in a few seconds. */
export function MiddayPulseForm({ dailyCard, onComplete, onDraft }: MiddayPulseFormProps) {
  const draft = dailyCard?.checkInDrafts?.midday
  const [mood, setMood] = useState(draft?.middayMood ?? dailyCard?.middayPulseCheck?.mood ?? 3)
  const [craving, setCraving] = useState(draft?.middayCraving ?? dailyCard?.middayPulseCheck?.craving ?? 0)
  const [context, setContext] = useState<string[]>(draft?.middayContext ?? dailyCard?.middayPulseCheck?.context ?? [])
  const keep = (next: { mood?: number; craving?: number; context?: string[] }) => onDraft?.({
    middayMood: next.mood ?? mood, middayCraving: next.craving ?? craving, middayContext: next.context ?? context,
  })

  const toggleContext = (option: string) => {
    const next = context.includes(option) ? context.filter((item) => item !== option) : [...context, option]
    setContext(next)
    keep({ context: next })
  }

  const complete = () => {
    haptics.success()
    onComplete(mood, craving, context)
  }

  return (
    <div className="space-y-7" data-testid="midday-pulse-check">
      <div className="space-y-3">
        <div className="flex items-baseline justify-between gap-4">
          <Question htmlFor="mood-slider">How's your mood?</Question>
          <span className="font-mono text-sm text-muted-foreground">{MOOD_LABELS[mood - 1]}</span>
        </div>
        <Slider
          id="mood-slider"
          min={1}
          max={5}
          step={1}
          value={[mood]}
          onValueChange={([value]) => {
            if (value === undefined) return
            haptics.light()
            setMood(value)
            keep({ mood: value })
          }}
          aria-label="Mood"
          data-testid="mood-slider"
        />
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>Low</span>
          <span>Excellent</span>
        </div>
      </div>
      <div className="space-y-3">
        <div className="flex items-baseline justify-between gap-4">
          <Question htmlFor="craving-slider">Any cravings?</Question>
          <span className="font-mono text-sm text-muted-foreground">{craving === 0 ? 'None' : `${craving} of 10`}</span>
        </div>
        <Slider
          id="craving-slider"
          min={0}
          max={10}
          step={1}
          value={[craving]}
          onValueChange={([value]) => {
            if (value === undefined) return
            haptics.light()
            setCraving(value)
            keep({ craving: value })
          }}
          aria-label="Craving"
          data-testid="craving-slider"
        />
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>None</span>
          <span>Intense</span>
        </div>
      </div>
      {craving >= STRONG_CRAVING && (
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
      <Submit onPress={complete} testId="complete-midday-pulse" ariaLabel="Complete pulse check">
        Save check-in
      </Submit>
    </div>
  )
}