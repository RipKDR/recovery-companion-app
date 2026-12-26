import { useState } from 'react'
import { haptics } from '@/lib/haptics'
import type { CheckInDraft, DailyCard } from '@/store/types'
import { INTENTIONS } from './check-in-data'
import { Choice, Field, Question, Submit } from './check-in-kit'

interface MorningIntentionFormProps {
  dailyCard?: DailyCard
  onComplete: (intention: string, custom?: string, reminder?: string) => void
  onDraft?: (draft: CheckInDraft | undefined) => void
}

/** Set the tone: one intention for the day, and optionally a line to come back to if it gets hard. */
export function MorningIntentionForm({ dailyCard, onComplete, onDraft }: MorningIntentionFormProps) {
  const draft = dailyCard?.checkInDrafts?.morning
  const [intention, setIntention] = useState<string | undefined>(draft?.morningIntention ?? dailyCard?.morningIntention)
  const [custom, setCustom] = useState(draft?.morningIntentionCustom ?? dailyCard?.morningIntentionCustom ?? '')
  const [isReminderOpen, setIsReminderOpen] = useState(Boolean(draft?.morningReminder || dailyCard?.morningReminder || draft?.morningIntention === 'custom'))
  const [reminder, setReminder] = useState(draft?.morningReminder ?? dailyCard?.morningReminder ?? '')
  const keep = (next: Partial<CheckInDraft>) => onDraft?.({
    morningIntention: intention, morningIntentionCustom: custom, morningReminder: isReminderOpen ? reminder : undefined, ...next,
  })

  const canComplete = Boolean(intention && (intention !== 'custom' || custom.trim()))

  const complete = () => {
    if (!intention || !canComplete) return
    haptics.light()
    onComplete(intention, intention === 'custom' ? custom.trim() : undefined, isReminderOpen && reminder.trim() ? reminder.trim() : undefined)
  }

  return (
    <div className="space-y-6" data-testid="morning-intention-card">
      <div className="space-y-3" role="group" aria-labelledby="intention-question">
        <Question id="intention-question">One intention for today</Question>
        <div className="space-y-2">
          {INTENTIONS.map((item) => (
            <Choice
              key={item.value}
              pressed={intention === item.value}
              onPress={() => { setIntention(item.value); keep({ morningIntention: item.value }) }}
              testId={`intention-${item.value}`}
            >
              {item.label}
            </Choice>
          ))}
          <Choice pressed={intention === 'custom'} onPress={() => { setIntention('custom'); keep({ morningIntention: 'custom' }) }} testId="intention-custom">
            In my own words
          </Choice>
        </div>
      </div>
      {intention === 'custom' && (
        <div className="motion-rise space-y-2">
          <Question htmlFor="custom-intention">My intention</Question>
          <Field
            id="custom-intention"
            value={custom}
            onChange={(value) => { setCustom(value); keep({ morningIntentionCustom: value }) }}
            placeholder="What do you want today to be about?"
            testId="custom-intention-input"
          />
        </div>
      )}
      {isReminderOpen ? (
        <div className="motion-rise space-y-2">
          <Question htmlFor="reminder">If today gets hard, remember</Question>
          <Field
            id="reminder"
            value={reminder}
            onChange={(value) => { setReminder(value); keep({ morningReminder: value }) }}
            placeholder="One thing to come back to"
            testId="reminder-input"
          />
        </div>
      ) : (
        <button
          type="button"
          onClick={() => { setIsReminderOpen(true); keep({ morningReminder: reminder }) }}
          aria-expanded={false}
          className="min-h-11 text-sm font-semibold text-foreground underline decoration-foreground/25 underline-offset-4 hover:decoration-foreground"
        >
          Add a line for if today gets hard
        </button>
      )}
      <Submit
        onPress={complete}
        disabled={!canComplete}
        testId="complete-morning-intention"
        ariaLabel="Complete morning intention"
      >
        Set intention
      </Submit>
    </div>
  )
}