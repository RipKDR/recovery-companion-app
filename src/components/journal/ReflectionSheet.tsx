import { useId, useRef, useState } from 'react'
import { saveOrRevert, useRecoveryStore } from '@/store'
import type { ReflectionDraft } from '@/store/types'
import { WritingStatus } from '@/components/WritingStatus'
import { Question, Submit } from '@/components/home/check-in-kit'
import { toMeetingRecord } from '@/components/meetings/types'
import { ConfirmSheet } from '@/components/ui/confirm-sheet'
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from '@/components/ui/drawer'
import { FIELD, RULED_PAGE } from '@/components/ui/field-styles'
import { useLocalClock } from '@/hooks/use-local-clock'
import { haptics } from '@/lib/haptics'
import { getTodayDateKey } from '@/lib/time'
import { draftFrom, hasWords } from './reflection-draft'
import { formatEntryDate } from './mood'

const LABEL_MAX = 40

const QUIET =
  'flex min-h-11 w-full items-center justify-center rounded-full text-[0.9375rem] font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'

const Optional = () => <span className="ml-1.5 text-sm font-normal text-muted-foreground">optional</span>

interface ReflectionSheetProps {
  open: boolean
  onClose: () => void
  /** The draft being written: "new" or "edit:<id>". Kept by the page while the sheet closes. */
  draftKey: string
  /** The words in the draft belong to a different meeting from the one just opened. */
  otherMeeting: boolean
  /** Discreet mode, and the member has not asked to see their words on this visit. */
  covered: boolean
  onShow: () => void
}

/**
 * What stayed with the member from a meeting. The draft saves as it is typed and outlives the sheet, a reload and a
 * closed app; only Save or Discard ends it.
 */
export function ReflectionSheet({ open, onClose, draftKey, ...rest }: ReflectionSheetProps) {
  const [busy, setBusy] = useState(false)
  const close = () => {
    const { reflectionDrafts, setReflectionDraft } = useRecoveryStore.getState()
    // A page opened and left blank is not a draft.
    if (draftKey === 'new' && reflectionDrafts.new && !hasWords(reflectionDrafts.new)) setReflectionDraft('new', undefined)
    onClose()
  }
  return (
    <Drawer open={open} onOpenChange={(next) => !next && !busy && close()}>
      <DrawerContent className="max-h-[94dvh] rounded-t-[1.75rem] border-border/80 bg-background" data-testid="reflection-sheet">
        <div className="overflow-y-auto px-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-5">
          <DrawerTitle className="font-serif text-[2rem] font-medium leading-tight tracking-[-0.02em] text-foreground [font-optical-sizing:auto]">
            What spoke to you?
          </DrawerTitle>
          <DrawerDescription className="mt-1 text-base text-muted-foreground">
            From a meeting, in your own words. It stays on this phone.
          </DrawerDescription>
          <ReflectionForm key={draftKey} draftKey={draftKey} busy={busy} setBusy={setBusy} onClose={close} {...rest} />
        </div>
      </DrawerContent>
    </Drawer>
  )
}

interface ReflectionFormProps extends Omit<ReflectionSheetProps, 'open'> {
  busy: boolean
  setBusy: (busy: boolean) => void
}

function ReflectionForm({ draftKey, otherMeeting, covered, onShow, busy, setBusy, onClose }: ReflectionFormProps) {
  const stored = useRecoveryStore((s) => s.reflectionDrafts[draftKey])
  const original = useRecoveryStore((s) => (draftKey.startsWith('edit:') ? s.reflections[draftKey.slice(5)] : undefined))
  const meetings = useRecoveryStore((s) => s.meetings)
  const timezone = useRecoveryStore((s) => s.profile?.timezone)
  const [failed, setFailed] = useState(false)
  // Words typed on this visit are never covered up mid-sentence, only those already here when the sheet opened.
  const [hadWords] = useState(() => hasWords(stored))
  const [discarding, setDiscarding] = useState(false)
  const dateField = useRef<HTMLInputElement>(null)
  const dayChosen = useRef(false)
  const spokeId = useId()
  const shareId = useId()
  const labelId = useId()
  const dateId = useId()
  const meetingId = useId()

  const today = getTodayDateKey(timezone, useLocalClock())
  const draft: ReflectionDraft = stored ?? (original ? draftFrom(original) : { date: today, spoke: '' })

  if (covered && hadWords) {
    return (
      <div className="mt-6 space-y-2">
        <Submit onPress={onShow} testId="button-show-draft">
          Show what you started
        </Submit>
        <button type="button" onClick={onClose} className={QUIET}>
          Close
        </button>
      </div>
    )
  }

  const logged = (meetings || []).map(toMeetingRecord)

  const update = (patch: Partial<ReflectionDraft>) => {
    const next = { ...draft, ...patch }
    // A blank sheet can lie open past midnight. The first words take the day they are written, unless the member or the
    // logged meeting set another.
    const daySet = dayChosen.current || logged.some((meeting) => meeting.id === draft.meetingId && meeting.date === draft.date)
    if (draftKey === 'new' && !daySet && !hasWords(draft) && hasWords(next)) {
      next.date = getTodayDateKey(timezone)
      if (dateField.current) dateField.current.value = next.date
    }
    useRecoveryStore.getState().setReflectionDraft(draftKey, next)
  }

  const save = async () => {
    if (!draft.spoke.trim() || busy) return
    if (!stored) {
      onClose()
      return
    }
    setBusy(true)
    setFailed(false)
    // When nothing reached the phone the draft goes back as it was, so another try does not make a second copy.
    const ok = await saveOrRevert(() => useRecoveryStore.getState().saveReflection(draftKey))
    setBusy(false)
    if (ok) {
      haptics.success()
      onClose()
    } else {
      setFailed(true)
    }
  }

  const discard = original ? 'Discard changes' : 'Discard draft'

  // Newest first. A meeting that is not in the log, or no longer is, stays on the list while the draft names it.
  const choices = logged
    .map((meeting) => ({ id: meeting.id, name: meeting.name || 'Meeting', date: meeting.date }))
    .sort((a, b) => b.date.localeCompare(a.date))
  if (draft.meetingId && !choices.some((choice) => choice.id === draft.meetingId)) {
    choices.unshift({ id: draft.meetingId, name: draft.meetingName ?? 'Meeting', date: '' })
  }

  return (
    <fieldset disabled={busy} className="mt-6 min-w-0 space-y-7">
      {otherMeeting && (
        <p className="border-l-2 border-foreground/25 pl-4 text-[0.9375rem] leading-relaxed text-foreground" role="status" data-testid="reflection-other-meeting">
          You had already started this one, about {draft.meetingName}. Save it, then write about the other meeting.
        </p>
      )}

      <div className="space-y-2.5">
        <Question htmlFor={spokeId}>What spoke to me</Question>
        <textarea
          id={spokeId}
          value={draft.spoke}
          onChange={(event) => update({ spoke: event.target.value })}
          placeholder="A line, an idea, a face across the room"
          rows={5}
          className={`${RULED_PAGE} min-h-40`}
          data-testid="input-reflection-spoke"
        />
        {stored && hasWords(stored) && <WritingStatus draft />}
      </div>

      <div className="space-y-2.5">
        <Question htmlFor={shareId}>
          What I want to share
          <Optional />
        </Question>
        <textarea
          id={shareId}
          value={draft.share ?? ''}
          onChange={(event) => update({ share: event.target.value })}
          placeholder="If you were to say it out loud"
          rows={2}
          className={`${RULED_PAGE} min-h-20`}
          data-testid="input-reflection-share"
        />
      </div>

      <div className="space-y-5">
        <div className="space-y-2.5">
          <Question htmlFor={meetingId}>
            Meeting
            <Optional />
          </Question>
          <select
            id={meetingId}
            value={draft.meetingId ?? ''}
            onChange={(event) => {
              const choice = choices.find((item) => item.id === event.target.value)
              update({ meetingId: choice?.id, meetingName: choice?.name })
            }}
            className={`${FIELD} truncate`}
            data-testid="select-reflection-meeting"
          >
            <option value="">None</option>
            {choices.map((choice) => (
              <option key={choice.id} value={choice.id}>
                {/^\d{4}-\d{2}-\d{2}$/.test(choice.date) ? `${choice.name}, ${formatEntryDate(`${choice.date}T12:00`)}` : choice.name}
              </option>
            ))}
          </select>
        </div>
        {/* Side by side when there is room for both, at any text size. */}
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(9rem,100%),1fr))] gap-x-3 gap-y-5">
          <div className="min-w-0 space-y-2.5">
            <Question htmlFor={dateId}>Day</Question>
            {/* Uncontrolled, so a half-typed date is left alone. Only a real day up to today is kept. */}
            <input
              ref={dateField}
              id={dateId}
              type="date"
              defaultValue={draft.date}
              max={today}
              onChange={(event) => {
                const { value } = event.target
                if (value < '1900' || value > today) return
                dayChosen.current = true
                update({ date: value })
              }}
              onBlur={(event) => {
                event.target.value = draft.date
              }}
              className={FIELD}
              data-testid="input-reflection-date"
            />
          </div>
          <div className="min-w-0 space-y-2.5">
            <Question htmlFor={labelId}>
              Label
              <Optional />
            </Question>
            <input
              id={labelId}
              value={draft.label ?? ''}
              onChange={(event) => update({ label: event.target.value })}
              maxLength={LABEL_MAX}
              placeholder="A word or two"
              autoComplete="off"
              className={FIELD}
              data-testid="input-reflection-label"
            />
          </div>
        </div>
      </div>

      <div className="space-y-2 pt-1">
        {failed && <p role="alert">Not saved. Your words are still here. Try Save again.</p>}
        <Submit onPress={() => void save()} disabled={!draft.spoke.trim() || busy} testId="button-save-reflection">
          {busy ? 'Saving…' : 'Save'}
        </Submit>
        <button type="button" onClick={onClose} className={QUIET} data-testid="button-close-reflection">
          {stored && hasWords(stored) ? 'Close draft' : 'Close'}
        </button>
        {stored && (original || hasWords(stored)) && (
          <div className="mt-6 border-t border-border/70 pt-3">
            <button
              type="button"
              onClick={() => setDiscarding(true)}
              aria-haspopup="dialog"
              className={`${QUIET} text-destructive-text delete-contrast`}
              data-testid="button-discard-reflection"
            >
              {discard}
            </button>
          </div>
        )}
      </div>
      <ConfirmSheet
        open={discarding}
        onOpenChange={setDiscarding}
        title={original ? 'Discard your changes?' : 'Discard this draft?'}
        description={
          original
            ? 'What you saved before stays as it was. The changes can’t be brought back.'
            : 'What you wrote here will be gone from this phone. It can’t be brought back.'
        }
        confirmLabel={discard}
        cancelLabel="Keep writing"
        onConfirm={() => {
          setDiscarding(false)
          useRecoveryStore.getState().setReflectionDraft(draftKey, undefined)
          onClose()
        }}
        confirmTestId="button-confirm-discard"
        cancelTestId="button-keep-draft"
      />
    </fieldset>
  )
}
