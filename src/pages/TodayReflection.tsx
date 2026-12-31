import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { ArrowLeft, ArrowUpRight, BookOpen, Eye, NotebookPen } from 'lucide-react'
import { Link } from 'wouter'
import { saveOrRevert, useRecoveryStore, useStorageStatus, waitForSave } from '@/store'
import type { DailyNote } from '@/store/types'
import { formatEntryDate, formatLongDay } from '@/components/journal/mood'
import { Question } from '@/components/home/check-in-kit'
import { ConfirmSheet } from '@/components/ui/confirm-sheet'
import { FIELD, RULED_PAGE } from '@/components/ui/field-styles'
import { RowAnchor, RowButton, RowGlyph, Section } from '@/components/ui/section'
import { WritingStatus } from '@/components/WritingStatus'
import { useLocalClock } from '@/hooks/use-local-clock'
import { toast } from '@/hooks/use-toast'
import { dailyReading } from '@/lib/daily-reading'
import { getTodayDateKey } from '@/lib/time'

const GLYPH = 'h-[1.125rem] w-[1.125rem]'
const SAVE_AFTER_MS = 500
/** Earlier days listed before "Show earlier days". */
const DAYS_SHOWN = 5

const PARTS = ['readingTitle', 'share', 'reflection'] as const
type Words = Record<(typeof PARTS)[number], string>

const wordsOf = (note: DailyNote | undefined): Words => ({
  readingTitle: note?.readingTitle ?? '',
  share: note?.share ?? '',
  reflection: note?.reflection ?? '',
})

const isWritten = (words: Words) => PARTS.some((part) => words[part].trim())

const noon = (day: string) => new Date(`${day}T12:00`)

const Optional = () => <span className="inline-block text-sm font-normal text-muted-foreground">optional</span>

/**
 * One day's words. They save as they are typed, and at once when a field or the page is left or the phone is put
 * away. Mounted per day, so what is still waiting to save can only ever reach the day it was typed on.
 */
function DayWords({ day, onType }: { day: string; onType: (written: boolean) => void }) {
  const note = useRecoveryStore((s) => s.dailyNotes[day])
  const setDailyNote = useRecoveryStore((s) => s.setDailyNote)
  const [words, setWords] = useState(() => wordsOf(note))
  const pending = useRef<Words | null>(null)
  const shareId = useId()
  const reflectionId = useId()
  const titleId = useId()

  const commit = useCallback(() => {
    if (!pending.current) return
    setDailyNote(day, pending.current)
    pending.current = null
  }, [setDailyNote, day])

  useEffect(() => {
    const timer = window.setTimeout(commit, SAVE_AFTER_MS)
    return () => window.clearTimeout(timer)
  }, [words, commit])

  useEffect(() => {
    document.addEventListener('visibilitychange', commit)
    return () => {
      document.removeEventListener('visibilitychange', commit)
      commit()
      // Nothing on the next screen shows whether this page was kept.
      void waitForSave().then((ok) => {
        if (!ok) toast({ title: 'Not saved', description: 'Keep the app open. Check free space, then open this page again.', variant: 'destructive' })
      })
    }
  }, [commit])

  const write = (patch: Partial<Words>) => {
    pending.current = { ...words, ...patch }
    setWords(pending.current)
    onType(isWritten(pending.current))
  }
  const kept = wordsOf(note)
  const failed = useStorageStatus((status) => status === 'failed')

  return (
    <div className="over-scene space-y-7" onBlur={commit}>
      <div className="space-y-2.5">
        <Question htmlFor={shareId}>What I want to share today</Question>
        <textarea
          id={shareId}
          value={words.share}
          onChange={(event) => write({ share: event.target.value })}
          rows={5}
          placeholder="Start with one thought…"
          className={`${RULED_PAGE} min-h-40`}
          data-testid="input-daily-share"
        />
      </div>
      <div className="space-y-2.5">
        <Question htmlFor={reflectionId}>
          A short reflection{' '}<Optional />
        </Question>
        <textarea
          id={reflectionId}
          value={words.reflection}
          onChange={(event) => write({ reflection: event.target.value })}
          rows={2}
          className={`${RULED_PAGE} min-h-20`}
          data-testid="input-daily-reflection"
        />
      </div>
      <div className="space-y-2.5">
        <Question htmlFor={titleId}>
          Reading title{' '}<Optional />
        </Question>
        <input
          id={titleId}
          value={words.readingTitle}
          onChange={(event) => write({ readingTitle: event.target.value })}
          placeholder="Title"
          autoComplete="off"
          className={FIELD}
          data-testid="input-daily-title"
        />
      </div>
      <div className="min-h-6">
        {(isWritten(words) || failed) && <WritingStatus pending={PARTS.some((part) => words[part] !== kept[part])} />}
      </div>
    </div>
  )
}

/** A private page for each day, beside whatever the member reads that day. Days without words are never mentioned. */
export default function TodayReflection() {
  const timezone = useRecoveryStore((s) => s.profile?.timezone)
  const notes = useRecoveryStore((s) => s.dailyNotes)
  const deleteDailyNote = useRecoveryStore((s) => s.deleteDailyNote)
  const discreet = useRecoveryStore((s) => s.settings.discreetMode)
  const today = getTodayDateKey(timezone, useLocalClock())
  const [day, setDay] = useState(today)
  const [lastToday, setLastToday] = useState(today)
  // Whether the page being typed on has words now. Null until something is typed.
  const [typed, setTyped] = useState<boolean | null>(null)
  const [showAll, setShowAll] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string>()
  // Discreet mode covers what was already written, not the words being typed.
  const [covered, setCovered] = useState(() => discreet && Object.keys(notes).length > 0)
  // A new number for each page deleted, so its words leave the fields too.
  const [deleted, setDeleted] = useState(0)
  const heading = useRef<HTMLHeadingElement>(null)
  const deleteButton = useRef<HTMLButtonElement>(null)
  const earlierDays = useRef<HTMLUListElement>(null)

  const open = (next: string) => {
    setDay(next)
    setTyped(null)
  }
  // Midnight turns a blank page to the new day, an erased one too. Words stay with the day they were begun on, and at
  // any other time a page cleared to be written again stays where it is.
  if (today !== lastToday) {
    setLastToday(today)
    if (!(typed ?? notes[day])) open(today)
  }

  const goTo = (next: string) => {
    open(next)
    window.scrollTo(0, 0)
    heading.current?.focus({ preventScroll: true })
  }

  const deletePage = async () => {
    setDeleting(true)
    setDeleteError(undefined)
    const ok = await saveOrRevert(() => deleteDailyNote(day))
    setDeleting(false)
    if (!ok) {
      setDeleteError('Not deleted. This page is still on this phone. Check free space and try again.')
      return
    }
    setConfirming(false)
    setDeleted(deleted + 1)
    open(today)
  }

  const dayCovered = covered && typed === null && notes[day] !== undefined
  const reading = dailyReading(day)
  const others = Object.values(notes)
    .filter((note) => note.date !== day && note.date !== today)
    .sort((a, b) => b.date.localeCompare(a.date))
  const listed = showAll ? others : others.slice(0, DAYS_SHOWN)

  return (
    <div className="mx-auto max-w-2xl px-[min(1.5rem,6vw)] pb-[calc(7rem+env(safe-area-inset-bottom))] pt-4">
      <Link
        href="/journal"
        className="over-scene -ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-full px-2 text-[0.9375rem] font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        data-testid="link-back-journal"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Journal
      </Link>

      <header className="mb-6 mt-3">
        <h1 ref={heading} tabIndex={-1} className="focus:outline-none" data-testid="daily-heading">
          <span className="block text-[0.9375rem] font-semibold text-muted-foreground">
            {day === today ? 'Today’s reflection' : 'Reflection for'}
          </span>{' '}
          <span className="mt-2 block font-serif text-[min(2.25rem,10.5vw)] font-medium leading-[1.05] tracking-[-0.025em] text-foreground [font-optical-sizing:auto] [text-wrap:balance]">
            {formatLongDay(noon(day))}
          </span>
        </h1>
        <p className="mt-3 text-base leading-relaxed text-muted-foreground">Your words save on this phone as you write.</p>
        <p className="sr-only" role="status">
          {day === today ? '' : `This page is for ${formatLongDay(noon(day))}.`}
        </p>
        {day !== today && (
          <div className="plate rows mt-4">
            <RowButton
              onClick={() => goTo(today)}
              leading={
                <RowGlyph>
                  <NotebookPen className={GLYPH} strokeWidth={1.75} aria-hidden="true" />
                </RowGlyph>
              }
              title="Go to today"
              detail={`${formatLongDay(noon(today))}. This page keeps its own day.`}
              testId="button-daily-today"
            />
          </div>
        )}
      </header>

      {reading && (
        <article className="mb-9" data-testid="daily-reading">
          <h2 className="font-serif text-[1.5rem] font-medium leading-tight tracking-[-0.015em] text-foreground [font-optical-sizing:auto]">{reading.title}</h2>
          <p className="mt-3 whitespace-pre-line text-base leading-relaxed text-foreground">{reading.body}</p>
          <p className="mt-3 text-sm text-muted-foreground">{reading.attribution}</p>
        </article>
      )}

      {!dayCovered && (
        <>
          <DayWords key={`${day}:${deleted}`} day={day} onType={setTyped} />
          {notes[day] && (
            <button
              ref={deleteButton}
              type="button"
              onClick={() => {
                setDeleteError(undefined)
                setConfirming(true)
              }}
              className="-ml-3 mt-1 inline-flex min-h-11 items-center rounded-full px-3 text-[0.9375rem] font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              data-testid="button-delete-daily"
            >
              Delete this page
            </button>
          )}
        </>
      )}
      {covered && (dayCovered || others.length > 0) && (
        <div className="plate rows">
          <RowButton
            onClick={() => {
              setCovered(false)
              heading.current?.focus({ preventScroll: true })
            }}
            leading={
              <RowGlyph>
                <Eye className={GLYPH} strokeWidth={1.75} aria-hidden="true" />
              </RowGlyph>
            }
            title="Show"
            detail="Written pages are out of sight while discreet mode is on"
            testId="button-show-daily"
          />
        </div>
      )}

      <div className="mt-9 space-y-9">
        {!covered && others.length > 0 && (
          <Section id="daily-earlier" label="Earlier pages" testId="daily-earlier">
            <ul ref={earlierDays} className="plate rows">
              {listed.map((note) => (
                <li key={note.date}>
                  <RowButton
                    onClick={() => goTo(note.date)}
                    title={formatEntryDate(`${note.date}T12:00`)}
                    detail={
                      <span className="line-clamp-2 font-serif text-base [overflow-wrap:anywhere]">
                        {[note.share, note.reflection, note.readingTitle].find((text) => text?.trim())}
                      </span>
                    }
                    testId={`daily-day-${note.date}`}
                  />
                </li>
              ))}
            </ul>
            {listed.length < others.length && (
              <RowButton
                onClick={() => {
                  setShowAll(true)
                  requestAnimationFrame(() => earlierDays.current?.children[DAYS_SHOWN]?.querySelector('button')?.focus())
                }}
                title="Show earlier days"
                testId="button-earlier-days"
              />
            )}
          </Section>
        )}

        {!reading && (
          <Section id="daily-reading-link" label="The day’s reading" testId="daily-no-reading">
            <p className="text-[0.9375rem] leading-relaxed text-muted-foreground">
              The reading itself is not in this app. NA World Services puts it on its own site.
            </p>
            <div className="plate rows mt-3">
              <RowAnchor
                href="https://na.org/daily-meditations/jft/"
                external
                leading={
                  <RowGlyph>
                    <BookOpen className={GLYPH} strokeWidth={1.75} aria-hidden="true" />
                  </RowGlyph>
                }
                title="Read Just for Today on na.org"
                detail="Opens in your browser"
                trailing={<ArrowUpRight aria-hidden="true" className="h-4 w-4 shrink-0 text-muted-foreground" />}
                testId="link-daily-reading"
              />
            </div>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Recovery Companion is an independent app, not affiliated with or endorsed by Narcotics Anonymous.
            </p>
          </Section>
        )}
      </div>

      <ConfirmSheet
        open={confirming}
        onOpenChange={setConfirming}
        title="Delete this page?"
        description={`What you wrote for ${formatLongDay(noon(day))} will be gone from this phone. It can’t be brought back.`}
        confirmLabel="Delete page"
        cancelLabel="Keep it"
        onConfirm={() => void deletePage()}
        busy={deleting}
        busyLabel="Deleting…"
        error={deleteError}
        errorTestId="delete-daily-failed"
        onCloseAutoFocus={(event) => {
          // After a delete that failed the button is a new one, so the sheet cannot find its own way back.
          event.preventDefault()
          if (deleteButton.current) {
            deleteButton.current.focus({ preventScroll: true })
            return
          }
          window.scrollTo(0, 0)
          heading.current?.focus({ preventScroll: true })
        }}
        confirmTestId="button-confirm-delete-daily"
        cancelTestId="button-keep-daily"
      />
    </div>
  )
}
