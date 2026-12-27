import { useLocalClock } from '@/hooks/use-local-clock'
import { useId, useState } from 'react'
import { useLocation } from 'wouter'
import { comingBack, startsAgain } from '@/components/coming-back/coming-back'
import { useRecoveryStore, waitForSave } from '@/store'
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
  // Kept from before the first try, so a save that failed and worked the second time is still a new start.
  const [startDate] = useState(cleanDate)
  const [problem, setProblem] = useState<string | null>(null)
  const nameId = useId()
  const dateId = useId()
  const problemId = useId()

  const save = async () => {
    const nextCleanDate = profile?.cleanDate && cleanDate === cleanDateInputValue(profile.cleanDate, timezone)
      ? profile.cleanDate
      : buildCleanDateISO(cleanDate, cleanTimeInputValue(profile?.cleanDate, timezone), timezone)
    if (!nextCleanDate) {
      setProblem('Check your date. It must not be in the future or skip your start time when clocks change.')
      return
    }
    const again = startsAgain(startDate, cleanDate, todayKey)
    updateProfile({ name: name.trim(), cleanDate: nextCleanDate })
    if (!(await waitForSave())) {
      setProblem('Not saved. Check free space and try again before closing the app.')
      return
    }
    onOpenChange(false)
    if (again) navigate(comingBack('date'))
    else toast({ title: 'Saved' })
  }

  return (
    <FormSheet
      open={open}
      onOpenChange={onOpenChange}
      eyebrow="You"
      title="Your name and clean date"
      description="Your keyring counts from your clean date."
      submitLabel="Save"
      onSubmit={save}
      submitDisabled={!name.trim() || !cleanDate}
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
            setProblem(null)
          }}
          aria-invalid={problem !== null}
          aria-describedby={problem ? problemId : undefined}
          className={FIELD}
          data-testid="input-profile-clean-date"
        />
        {problem && <FieldProblem id={problemId}>{problem}</FieldProblem>}
      </div>
    </FormSheet>
  )
}
