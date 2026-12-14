import { useId, useState } from 'react'
import { Choice, Question, Submit } from '@/components/home/check-in-kit'
import { DrawerDescription, DrawerTitle } from '@/components/ui/drawer'

const LABEL = 'text-[0.8125rem] font-semibold text-muted-foreground'
const TEXT_BUTTON =
  'flex min-h-11 w-full items-center justify-center rounded-full text-[0.9375rem] font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'

export interface OutcomeOption {
  value: string
  label: string
}

/** Values match the outcomes earlier versions stored with each use. */
const OUTCOMES: OutcomeOption[] = [
  { value: 'helped', label: 'It helped' },
  { value: 'partial', label: 'A little' },
  { value: 'didnt-help', label: 'Not this time' },
]

export interface OutcomeQuestionProps {
  /** The small label above the title: what was used. */
  label: string
  /** Defaults to "Did it help?". */
  title?: string
  /** Defaults to It helped / A little / Not this time. */
  options?: OutcomeOption[]
  /** Who sees the answer and what it is for. */
  description: string
  /** Test ids are built from it: "{prefix}-outcome", "button-{prefix}-outcome-helped", ... */
  testPrefix: string
  onSave: (outcome: string, notes?: string) => void
  onSkip: () => void
}

/**
 * One optional question in a sheet, after something was used: did it help. Skipping is as easy as answering, and the
 * title carries data-sheet-title so the sheet can put focus on it.
 */
export function OutcomeQuestion({
  label,
  title = 'Did it help?',
  options = OUTCOMES,
  description,
  testPrefix,
  onSave,
  onSkip,
}: OutcomeQuestionProps) {
  const [outcome, setOutcome] = useState<string | null>(null)
  const [notes, setNotes] = useState('')
  const groupId = useId()
  const notesId = useId()

  return (
    <div data-testid={`${testPrefix}-outcome`}>
      <p className={LABEL}>{label}</p>
      <DrawerTitle
        tabIndex={-1}
        data-sheet-title=""
        className="mt-2 font-serif text-[1.875rem] font-medium leading-[1.1] tracking-[-0.02em] [font-optical-sizing:auto] text-foreground focus:outline-none"
      >
        {title}
      </DrawerTitle>
      <DrawerDescription className="mt-1 text-base text-muted-foreground">{description}</DrawerDescription>

      <p id={groupId} className="sr-only">
        How it went
      </p>
      <div className="mt-6 space-y-2" role="group" aria-labelledby={groupId}>
        {options.map((option) => (
          <Choice
            key={option.value}
            pressed={outcome === option.value}
            onPress={() => setOutcome(option.value)}
            testId={`button-${testPrefix}-outcome-${option.value}`}
          >
            {option.label}
          </Choice>
        ))}
      </div>

      <div className="mt-6 space-y-2">
        <Question htmlFor={notesId}>What helped, or what was missing?</Question>
        <textarea
          id={notesId}
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          placeholder="Optional"
          rows={3}
          className="block min-h-24 w-full resize-none rounded-2xl border-0 bg-foreground/[0.06] px-4 py-3 text-base text-foreground [field-sizing:content] placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ring"
          data-testid={`input-${testPrefix}-outcome-notes`}
        />
      </div>

      <div className="mt-8 space-y-2">
        <Submit
          onPress={() => outcome && onSave(outcome, notes.trim() || undefined)}
          disabled={outcome === null}
          testId={`button-${testPrefix}-outcome-save`}
        >
          Save
        </Submit>
        <button
          type="button"
          onClick={onSkip}
          className={TEXT_BUTTON}
          data-testid={`button-${testPrefix}-outcome-skip`}
        >
          Skip
        </button>
      </div>
    </div>
  )
}
