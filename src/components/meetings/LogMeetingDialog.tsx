import { useId } from 'react'
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from '@/components/ui/drawer'
import { Choice, Question, Submit } from '@/components/home/check-in-kit'
import { todayISODate } from './meeting-utils'

export interface LogMeetingForm {
  name: string
  type: string
  location: string
  date: string
  notes: string
  /** The start time, when logging a meeting from its listing. */
  time?: string
}

export function emptyLogMeetingForm(): LogMeetingForm {
  return { name: '', type: 'NA', location: '', date: todayISODate(), notes: '' }
}

const FELLOWSHIPS = ['NA', 'AA', 'CA', 'SMART', 'Other']

const FIELD =
  'h-12 w-full rounded-2xl border-0 bg-foreground/[0.06] px-4 text-base text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ring'

interface LogMeetingDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  form: LogMeetingForm
  onFormChange: (form: LogMeetingForm) => void
  onSave: () => void
}

/** Logging a meeting the member went to: a name and a day are enough, the rest is theirs to add. */
export function LogMeetingDialog({ open, onOpenChange, form, onFormChange, onSave }: LogMeetingDialogProps) {
  const nameId = useId()
  const fellowshipId = useId()
  const locationId = useId()
  const dateId = useId()
  const notesId = useId()
  const canSave = !!form.name.trim() && !!form.date

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="max-h-[94dvh] rounded-t-[1.75rem] border-border/80 bg-background">
        <div className="overflow-y-auto px-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-5">
          <p className="text-[0.8125rem] font-semibold text-muted-foreground">Log a meeting</p>
          <DrawerTitle className="mt-1 font-serif text-[1.875rem] font-medium leading-[1.1] tracking-[-0.02em] [font-optical-sizing:auto] text-foreground">Where did you go?</DrawerTitle>
          <DrawerDescription className="mt-1 text-base text-muted-foreground">A name and a day are enough.</DrawerDescription>

          <div className="mt-6 space-y-6">
            <div className="space-y-2.5">
              <Question htmlFor={nameId}>Meeting</Question>
              <input
                id={nameId}
                value={form.name}
                onChange={(event) => onFormChange({ ...form, name: event.target.value })}
                placeholder="Its name, or your home group"
                autoComplete="off"
                className={FIELD}
                data-testid="input-meeting-name"
              />
            </div>

            <div className="space-y-2.5">
              <Question id={fellowshipId}>Fellowship</Question>
              <div className="flex flex-wrap gap-2" role="group" aria-labelledby={fellowshipId} data-testid="select-meeting-type">
                {FELLOWSHIPS.map((fellowship) => (
                  <Choice
                    key={fellowship}
                    shape="chip"
                    pressed={form.type === fellowship}
                    onPress={() => onFormChange({ ...form, type: fellowship })}
                    testId={`meeting-type-${fellowship}`}
                  >
                    {fellowship}
                  </Choice>
                ))}
              </div>
            </div>

            <div className="space-y-2.5">
              <Question htmlFor={dateId}>When</Question>
              <input
                id={dateId}
                type="date"
                value={form.date}
                max={todayISODate()}
                onChange={(event) => onFormChange({ ...form, date: event.target.value })}
                className={FIELD}
                data-testid="input-meeting-date"
              />
            </div>

            <div className="space-y-2.5">
              <Question htmlFor={locationId}>Where</Question>
              <input
                id={locationId}
                value={form.location}
                onChange={(event) => onFormChange({ ...form, location: event.target.value })}
                placeholder="Optional"
                autoComplete="off"
                className={FIELD}
                data-testid="input-meeting-location"
              />
            </div>

            <div className="space-y-2.5">
              <Question htmlFor={notesId}>Notes</Question>
              <textarea
                id={notesId}
                value={form.notes}
                onChange={(event) => onFormChange({ ...form, notes: event.target.value })}
                placeholder="What you heard, what you shared"
                rows={2}
                className="block min-h-20 w-full resize-none rounded-2xl border-0 bg-foreground/[0.06] px-4 py-3 text-base text-foreground [field-sizing:content] placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ring"
                data-testid="textarea-meeting-notes"
              />
            </div>

            <div className="space-y-2 pt-1">
              <Submit onPress={onSave} disabled={!canSave} testId="button-save-meeting">
                Log it
              </Submit>
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                className="flex min-h-11 w-full items-center justify-center rounded-full text-[0.9375rem] font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                data-testid="button-cancel-meeting"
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
