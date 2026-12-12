import { useId, useState } from 'react'
import { useRecoveryStore } from '@/store'
import { useToast } from '@/hooks/use-toast'
import { Question } from '@/components/home/check-in-kit'
import {
  buildCleanDateISO,
  cleanDateInputValue,
  cleanTimeInputValue,
  detectTimezone,
  getTodayDateKey,
} from '@/lib/time'
import { SETTINGS_FIELD } from './settings-styles'
import { FieldProblem, SettingsSheet } from './SettingsSheet'

interface EditProfileDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

/** New in the rebuild: the original "Edit Profile" button did nothing. */
export function EditProfileDialog({ open, onOpenChange }: EditProfileDialogProps) {
  const profile = useRecoveryStore((s) => s.profile)
  const updateProfile = useRecoveryStore((s) => s.updateProfile)
  const { toast } = useToast()
  const timezone = profile?.timezone || detectTimezone()
  const [todayKey] = useState(() => getTodayDateKey(timezone))
  // The parent remounts this sheet (via key) each time it opens, so the fields start from the current profile.
  const [name, setName] = useState(profile?.name ?? '')
  const [cleanDate, setCleanDate] = useState(() => cleanDateInputValue(profile?.cleanDate, timezone))
  const [problem, setProblem] = useState<string | null>(null)
  const nameId = useId()
  const dateId = useId()
  const problemId = useId()

  const save = () => {
    const nextCleanDate = buildCleanDateISO(cleanDate, cleanTimeInputValue(profile?.cleanDate, timezone), timezone)
    if (!nextCleanDate) {
      setProblem('Choose a clean date on or before today.')
      return
    }
    updateProfile({ name: name.trim(), cleanDate: nextCleanDate })
    toast({ title: 'Saved' })
    onOpenChange(false)
  }

  return (
    <SettingsSheet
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
          className={SETTINGS_FIELD}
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
          className={SETTINGS_FIELD}
          data-testid="input-profile-clean-date"
        />
        {problem && <FieldProblem id={problemId}>{problem}</FieldProblem>}
      </div>
    </SettingsSheet>
  )
}
