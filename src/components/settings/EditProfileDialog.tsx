import { useLocalClock } from '@/hooks/use-local-clock'
import { useId, useRef, useState } from 'react'
import { useLocation } from 'wouter'
import { comingBack } from '@/components/coming-back/coming-back'
import { saveOrRevert, useRecoveryStore } from '@/store'
import { useToast } from '@/hooks/use-toast'
import { Question } from '@/components/home/check-in-kit'
import {
  buildCleanDateISO,
  cleanDateInputValue,
  cleanTimeInputValue,
  detectTimezone,
  getTodayDateKey,
} from '@/lib/time'
import { FIELD } from '@/components/ui/field-styles'
import { FieldProblem, FormSheet } from '@/components/ui/form-sheet'

interface EditProfileDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

/** New in the rebuild: the original "Edit Profile" button did nothing. */
export function EditProfileDialog({ open, onOpenChange }: EditProfileDialogProps) {
  const profile = useRecoveryStore((s) => s.profile)
  const updateProfile = useRecoveryStore((s) => s.updateProfile)
  const { toast } = useToast()
  const [, navigate] = useLocation()
  const timezone = profile?.timezone || detectTimezone()
  const todayKey = getTodayDateKey(timezone, useLocalClock())
  // The parent remounts this sheet (via key) each time it opens, so the fields start from the current profile.
  const [name, setName] = useState(profile?.name ?? '')
  const [cleanDate, setCleanDate] = useState(() => cleanDateInputValue(profile?.cleanDate, timezone))
  const [problem, setProblem] = useState<string | null>(null)
  const [correction, setCorrection] = useState<boolean | null>(null)
  const previousDay = cleanDateInputValue(profile?.cleanDate, timezone)
  const later = !!previousDay && cleanDate > previousDay
  const saving = useRef(false)
  const nameId = useId()
  const dateId = useId()
  const choiceId = useId()
  const problemId = useId()

  const save = async () => {
    // One save at a time: a second tap would take the unsaved date for the one to go back to.
    if (saving.current || (later && correction === null)) return
    const nextCleanDate = profile?.cleanDate && cleanDate === previousDay
      ? profile.cleanDate
      : buildCleanDateISO(cleanDate, cleanTimeInputValue(profile?.cleanDate, timezone), timezone)
    if (!nextCleanDate) {
      setProblem('Check your date. It must not be in the future or skip your start time when clocks change.')
      return
    }
    saving.current = true
    // A failed save puts the old date back, so trying again is still the same change.
    const saved = await saveOrRevert(() => updateProfile({ name: name.trim(), cleanDate: nextCleanDate }, later && correction === true))
    saving.current = false
    if (!saved) {
      setProblem('Not saved. Check free space and try again before closing the app.')
      return
    }
    onOpenChange(false)
    if (later && !correction) navigate(comingBack('date'))
    else toast({ title: 'Saved' })
  }

  return (
    <FormSheet
      open={open}
      onOpenChange={onOpenChange}
      eyebrow="You"
      title="Name and clean date"
      description="Your days count from your clean date."
      submitLabel="Save"
      onSubmit={save}
      submitDisabled={!name.trim() || !cleanDate || (later && correction === null)}
      submitTestId="button-save-profile"
      cancelTestId="button-cancel-profile"
    >
      <div className="space-y-2.5">
        <Question htmlFor={nameId}>Name</Question>
        <input
          id={nameId}
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="First name is enough"
          autoComplete="given-name"
          className={FIELD}
          data-testid="input-profile-name"
        />
      </div>
      <div className="space-y-2.5">
        <Question htmlFor={dateId}>Clean date</Question>
        <input
          id={dateId}
          type="date"
          value={cleanDate}
          min="1900-01-01"
          max={todayKey}
          onChange={(event) => {
            setCleanDate(event.target.value)
            setCorrection(null)
            setProblem(null)
          }}
          aria-invalid={problem !== null}
          aria-describedby={problem ? problemId : undefined}
          className={FIELD}
          data-testid="input-profile-clean-date"
        />
        {later && (
          <fieldset aria-describedby={choiceId}>
            <legend className="text-sm font-semibold">What changed?</legend>
            <div className="flex flex-wrap gap-x-5">
              {[false, true].map((fix) => (
                <label key={String(fix)} className="flex min-h-11 items-center gap-2 font-medium">
                  <input
                    type="radio"
                    name="date-change"
                    checked={correction === fix}
                    onChange={() => setCorrection(fix)}
                    className="size-5 shrink-0 appearance-none rounded-full border-2 border-muted-foreground checked:border-[6px] checked:border-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring forced-colors:appearance-auto"
                  />
                  {fix ? 'Fix a typo' : 'New start'}
                </label>
              ))}
            </div>
            <p id={choiceId} aria-live="polite" className="text-sm leading-5 text-muted-foreground">
              {correction === null
                ? 'Choose one to save your date.'
                : correction ? 'Tags from the mistyped date won’t be kept.' : 'Your earlier keytags stay on your ring.'}
            </p>
          </fieldset>
        )}
        {problem && <FieldProblem id={problemId}>{problem}</FieldProblem>}
      </div>
    </FormSheet>
  )
}
