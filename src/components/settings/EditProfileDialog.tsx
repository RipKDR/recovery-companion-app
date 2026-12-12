import { useId, useState } from 'react'
import { useRecoveryStore } from '@/store'
import { useToast } from '@/hooks/use-toast'
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from '@/components/ui/drawer'
import { Question, Submit } from '@/components/home/check-in-kit'
import {
  buildCleanDateISO,
  cleanDateInputValue,
  cleanTimeInputValue,
  detectTimezone,
  getTodayDateKey,
} from '@/lib/time'
import { SETTINGS_FIELD } from './settings-styles'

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
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="max-h-[94dvh] rounded-t-[1.75rem] border-border/80 bg-background">
        <div className="overflow-y-auto px-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-5">
          <p className="font-mono text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">You</p>
          <DrawerTitle className="mt-1 text-2xl font-bold tracking-[-0.02em] text-foreground">Your name and clean date</DrawerTitle>
          <DrawerDescription className="mt-1 text-base text-muted-foreground">
            Your keyring counts from your clean date.
          </DrawerDescription>

          <div className="mt-6 space-y-6">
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
              {problem && (
                <p id={problemId} className="text-sm text-destructive" role="alert">
                  {problem}
                </p>
              )}
            </div>

            <div className="space-y-2 pt-1">
              <Submit onPress={save} disabled={!name.trim() || !cleanDate} testId="button-save-profile">
                Save
              </Submit>
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                className="flex min-h-11 w-full items-center justify-center rounded-full text-[0.9375rem] font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                data-testid="button-cancel-profile"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      </DrawerContent>
    </Drawer>
  )
}
