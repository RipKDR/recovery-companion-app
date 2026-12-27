import { useState } from 'react'
import * as RadioGroupPrimitive from '@radix-ui/react-radio-group'
import { haptics } from '@/lib/haptics'
import type { CheckInDraft, DailyCard } from '@/store/types'
import { readStayedClean, readStayedConnected, type StayedCleanAnswer, type StayedConnected } from './check-in-data'
import { HardMoment } from './HardMoment'
import { Choice, Field, Question, Submit } from './check-in-kit'

const CLEAN_OPTIONS: readonly { value: StayedCleanAnswer; id: string; label: string }[] = [
  { value: 'yes', id: 'clean-yes', label: 'Yes' },
  { value: 'close-call', id: 'clean-close', label: 'Close call' },
  { value: 'no', id: 'clean-no', label: 'No' },
]

const CONNECTION_ROWS: readonly { key: keyof StayedConnected; id: string; label: string }[] = [
  { key: 'meetings', id: 'connected-meetings', label: 'A meeting' },
  { key: 'sponsor', id: 'connected-sponsor', label: 'My sponsor' },
  { key: 'recoveryFriends', id: 'connected-friends', label: 'Recovery friends' },
]

interface EveningInventoryFormProps {
  dailyCard?: DailyCard
  onComplete: (stayedClean: StayedCleanAnswer, connected: StayedConnected, gratitude?: string, improvement?: string) => void
  onDraft?: (draft: CheckInDraft | undefined) => void
}

/** Tiny inventory: the day looked at once, honestly, without a score. */
export function EveningInventoryForm({ dailyCard, onComplete, onDraft }: EveningInventoryFormProps) {
  const draft = dailyCard?.checkInDrafts?.evening
  const [stayedClean, setStayedClean] = useState(() => draft?.eveningStayedClean ?? readStayedClean(dailyCard))
  const [connected, setConnected] = useState(() => draft?.eveningStayedConnected ?? readStayedConnected(dailyCard))
  const [gratitude, setGratitude] = useState(draft?.eveningGratitude ?? dailyCard?.eveningGratitude ?? '')
  const [improvement, setImprovement] = useState(draft?.eveningImprovement ?? dailyCard?.eveningImprovement ?? '')
  // Keep raw words (including trailing spaces) while typing. Only Save commits a completed inventory.
  const keep = (next: Partial<CheckInDraft>) => onDraft?.({
    eveningStayedClean: stayedClean, eveningStayedConnected: connected, eveningGratitude: gratitude, eveningImprovement: improvement, ...next,
  })

  const complete = () => {
    if (!stayedClean) return
    haptics.light()
    onComplete(stayedClean, connected, gratitude.trim() || undefined, improvement.trim() || undefined)
  }

  return (
    <div className="space-y-7" data-testid="evening-inventory-card">
      <div className="space-y-3">
        <Question id="stayed-clean-question">Did I stay clean today?</Question>
        <RadioGroupPrimitive.Root
          aria-labelledby="stayed-clean-question"
          value={stayedClean ?? ''}
          onValueChange={(next) => {
            const option = CLEAN_OPTIONS.find((candidate) => candidate.value === next)
            if (!option) return
            haptics.light()
            setStayedClean(option.value)
            keep({ eveningStayedClean: option.value })
          }}
          className="grid grid-cols-3 gap-1 rounded-full bg-foreground/[0.06] p-1"
          data-testid="stayed-clean-radio"
        >
          {CLEAN_OPTIONS.map((option) => (
            <RadioGroupPrimitive.Item
              key={option.value}
              id={option.id}
              value={option.value}
              className="min-h-11 rounded-full text-sm font-semibold text-muted-foreground transition-colors duration-150 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 data-[state=checked]:bg-foreground data-[state=checked]:text-background"
            >
              {option.label}
            </RadioGroupPrimitive.Item>
          ))}
        </RadioGroupPrimitive.Root>
      </div>
      {(stayedClean === 'no' || stayedClean === 'close-call') && (
        <HardMoment line={dailyCard?.morningReminder}>
          {stayedClean === 'no'
            ? 'Thank you for being honest. Saving this changes nothing else: your clean date and everything you have written stay as they are.'
            : 'Close calls are worth telling someone about.'}
        </HardMoment>
      )}
      <div className="space-y-3" role="group" aria-labelledby="connected-question">
        <Question id="connected-question">Who did I connect with?</Question>
        <div className="flex flex-wrap gap-2">
          {CONNECTION_ROWS.map(({ key, id, label }) => (
            <Choice
              key={key}
              shape="chip"
              id={id}
              pressed={connected[key]}
              onPress={() => {
                const next = { ...connected, [key]: !connected[key] }
                setConnected(next)
                keep({ eveningStayedConnected: next })
              }}
              testId={id}
            >
              {label}
            </Choice>
          ))}
        </div>
      </div>
      {stayedClean === 'yes' && !Object.values(connected).some(Boolean) && (
        <HardMoment>Want to catch up with someone before bed?</HardMoment>
      )}
      <div className="space-y-2">
        <Question htmlFor="evening-gratitude">One thing I'm grateful for</Question>
        <Field
          id="evening-gratitude"
          value={gratitude}
          onChange={(value) => { setGratitude(value); keep({ eveningGratitude: value }) }}
          placeholder="Optional"
          testId="evening-gratitude-input"
        />
      </div>
      <div className="space-y-2">
        <Question htmlFor="evening-improvement">One thing I'd do differently tomorrow</Question>
        <Field
          id="evening-improvement"
          value={improvement}
          onChange={(value) => { setImprovement(value); keep({ eveningImprovement: value }) }}
          placeholder="Optional"
          testId="evening-improvement-input"
        />
      </div>
      <div className="space-y-2">
        <Submit
          onPress={complete}
          disabled={stayedClean === undefined}
          testId="complete-evening-inventory"
          ariaLabel="Complete evening inventory"
        >
          Save inventory
        </Submit>
        {!stayedClean && <p className="text-sm text-muted-foreground">Choose an answer to the first question to save. The rest is optional.</p>}
      </div>
    </div>
  )
}