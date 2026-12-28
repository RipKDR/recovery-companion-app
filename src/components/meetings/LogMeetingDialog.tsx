import { useId } from 'react'
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from '@/components/ui/drawer'
import { Choice, Question, Submit } from '@/components/home/check-in-kit'
import type { LogMeetingForm } from './meeting-log-form'
import { todayISODate } from './meeting-utils'
import { FELLOWSHIPS } from './types'

const FIELD =
  'h-12 w-full rounded-2xl border-0 bg-foreground/[0.06] px-4 dark:ring-1 dark:ring-inset dark:ring-foreground/45 text-base text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ring'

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
  const fellowships = form.type && !FELLOWSHIPS.includes(form.type) ? [...FELLOWSHIPS, form.type] : FELLOWSHIPS

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="max-h-[94dvh] rounded-t-[1.75rem] border-border/80 bg-background">
        <div className="overflow-y-auto px-6 py-4">
          <DrawerTitle className="font-serif text-[1.875rem] font-medium leading-[1.1] tracking-[-0.02em] [font-optical-sizing:auto] text-foreground">Log a meeting</DrawerTitle>
          <DrawerDescription className="mt-1 text-base text-muted-foreground">A name and a day are enough.</DrawerDescription>

          <div className="mt-4 space-y-4">
            <div className="space-y-2.5">
              <Question htmlFor={nameId}>Meeting name</Question>
              <input
                id={nameId}
                required
                value={form.name}
                onChange={(event) => onFormChange({ ...form, name: event.target.value })}
                placeholder="Its name, or your home group"
                autoComplete="off"
                className={FIELD}
                data-testid="input-meeting-name"
              />
            </div>

            <div className="space-y-2.5">
              <Question htmlFor={dateId}>When</Question>
              <input
                id={dateId}
                required
                type="date"
                value={form.date}
                max={todayISODate()}
                onChange={(event) => onFormChange({ ...form, date: event.target.value })}
                className={FIELD}
                data-testid="input-meeting-date"
              />
            </div>

            <div className="space-y-2.5">
              <Question id={fellowshipId}>Fellowship (optional)</Question>
              <div className="flex flex-wrap gap-1.5 [&>button]:min-w-11 [&>button]:max-w-full [&>button]:justify-center [&>button]:px-3 [&>button]:[overflow-wrap:anywhere]" role="group" aria-labelledby={fellowshipId} data-testid="select-meeting-type">
                {fellowships.map((fellowship) => (
                  <Choice
                    key={fellowship}
                    shape="chip"
                    pressed={form.type === fellowship}
                    onPress={() => onFormChange({ ...form, type: form.type === fellowship ? '' : fellowship })}
                    testId={`meeting-type-${fellowship}`}
                  >
                    {fellowship}
                  </Choice>
                ))}
              </div>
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
                className="block min-h-20 w-full resize-none rounded-2xl border-0 bg-foreground/[0.06] px-4 dark:ring-1 dark:ring-inset dark:ring-foreground/45 py-3 text-base text-foreground [field-sizing:content] placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ring"
                data-testid="textarea-meeting-notes"
              />
            </div>
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap gap-x-[16px] gap-y-2 border-t px-[24px] pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="min-h-11 rounded-full px-[4px] text-[0.9375rem] font-medium text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            data-testid="button-cancel-meeting"
          >
            Cancel
          </button>
          <div className="min-w-0 flex-1 basis-[136px] [&>button]:px-[16px]">
            <Submit onPress={onSave} disabled={!canSave} testId="button-save-meeting">
              Log it
            </Submit>
          </div>
        </div>
      </DrawerContent>
    </Drawer>
  )
}
