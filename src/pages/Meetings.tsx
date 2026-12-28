import { lazy, Suspense, useEffect, useMemo, useState, type ReactNode } from 'react'
import { format } from 'date-fns'
import { BookOpen, Coffee, ExternalLink, Map as MapIcon, Plus, Timer, Trash2 } from 'lucide-react'
import { Link, useLocation, useSearch } from 'wouter'
import { useRecoveryStore } from '@/store'
import { haptics } from '@/lib/haptics'
import { RowAnchor, RowButton, RowGlyph, RowLink, Section } from '@/components/ui/section'
import { FlipList } from '@/components/ui/flip-list'
import { UndoBar } from '@/components/ui/undo-bar'
import { useDeferredRemoval } from '@/hooks/use-deferred-removal'
import { LogMeetingDialog } from '@/components/meetings/LogMeetingDialog'
import { emptyLogMeetingForm, type LogMeetingForm } from '@/components/meetings/meeting-log-form'
import { MeetingDetailDialog } from '@/components/meetings/MeetingDetailDialog'
import { Lure } from '@/components/garden/Lure'
import { MeetingBrowser } from '@/components/meetings/MeetingBrowser'
import { useMeetingPlace, useNaList, useOnlineList, usesNaList } from '@/components/meetings/na-list'
import { inAustralia } from '@/components/meetings/places'
import { MeetingReflections } from '@/components/meetings/MeetingReflections'
import { SavedMeetings } from '@/components/meetings/SavedMeetings'
import { SmsMeetingLookup } from '@/components/meetings/SmsMeetingLookup'
import { ShareTimer } from '@/components/meetings/timer/ShareTimer'
import { appendLoggedMeeting, removeLoggedMeeting } from '@/components/meetings/meeting-log-store'
import { AA_FINDER_URL, NA_AUSTRALIA_MEETINGS, createLoggedMeetingId, describeLocation, parseMeetingDate } from '@/components/meetings/meeting-utils'
import { reflectOn } from '@/components/meetings/reflect-on'
import { toMeetingRecord, type MeetingRecord } from '@/components/meetings/types'
import { useFavoriteMeetings } from '@/components/meetings/use-favorite-meetings'

// Only for a member who set another region's list in Settings.
const MeetingFinder = lazy(() => import('@/components/meetings/MeetingFinder').then((module) => ({ default: module.MeetingFinder })))

const FELLOWSHIPS = new Set(['NA', 'AA', 'CA', 'SMART', 'Other'])
/** Log entries shown before "Show all". */
const LOG_SHOWN = 10
const DAY_MS = 86_400_000

/** Home links here with ?tab=, from when this screen had tabs; each now scrolls to its part of the page. Resources uses "text". */
const TAB_TARGETS: Record<string, string[]> = {
  finder: ['meetings-find'],
  mine: ['meetings-mine'],
  reminders: ['meetings-mine', 'meetings-find'],
  log: ['meetings-log'],
  text: ['meetings-sms'],
  timer: ['meetings-timer'],
}

/** The attended day, falling back to when the entry was made. */
function attendedDate(meeting: MeetingRecord): Date | null {
  return parseMeetingDate(meeting.date) ?? parseMeetingDate(meeting.createdAtISO)
}

/** Older entries kept the fellowship in "type"; newer ones in "program", with "type" for open, closed and so on. */
function fellowshipOf(meeting: MeetingRecord): string {
  return meeting.type && FELLOWSHIPS.has(meeting.type) ? meeting.type : meeting.program
}

interface MonthGroup {
  label: string
  meetings: MeetingRecord[]
}

function groupByMonth(meetings: MeetingRecord[]): MonthGroup[] {
  const groups: MonthGroup[] = []
  for (const meeting of meetings) {
    const date = attendedDate(meeting)
    const label = date ? format(date, 'MMMM yyyy') : 'Undated'
    const last = groups[groups.length - 1]
    if (last?.label === label) last.meetings.push(meeting)
    else groups.push({ label, meetings: [meeting] })
  }
  return groups
}

export default function Meetings() {
  const search = useSearch()
  const showTimer = new URLSearchParams(search).get('tab') === 'timer'
  const [logOpen, setLogOpen] = useState(false)
  const [form, setForm] = useState<LogMeetingForm>(emptyLogMeetingForm)
  const [selection, setSelection] = useState<{ meeting: MeetingRecord; start?: Date }>()
  const [sheetOpen, setSheetOpen] = useState(false)
  const [showAllLog, setShowAllLog] = useState(false)
  // "Last 30 days" counts back from when the screen opened, read once so a render never reads the clock.
  const [openedAt] = useState(() => Date.now())
  const [status, setStatus] = useState<ReactNode>('')
  const ownList = useRecoveryStore((s) => !usesNaList(s.bmltApiRoot))
  const favorites = useFavoriteMeetings()
  const discreet = useRecoveryStore((s) => s.settings.discreetMode)
  const homeGroupId = discreet ? undefined : favorites.find((meeting) => meeting.isHomeGroup === true)?.id ?? null
  const [, navigate] = useLocation()
  const { meetings: listed } = useNaList(!ownList)
  const australian = inAustralia(useMeetingPlace())
  const cached = useRecoveryStore((s) => s.meetingCache)
  const asked = new URLSearchParams(search).get('meeting')
  const { meetings: anywhere } = useOnlineList(asked?.startsWith('bmlt_v') ?? false)
  const rawMeetings = useRecoveryStore((s) => s.meetings)
  const removal = useDeferredRemoval(removeLoggedMeeting)

  // Newest first; an entry waiting on its undo is already gone from the page.
  const logged = useMemo(
    () =>
      (rawMeetings || [])
        .map(toMeetingRecord)
        .filter((meeting) => meeting.id !== removal.pending)
        .sort((a, b) => (attendedDate(b)?.getTime() ?? 0) - (attendedDate(a)?.getTime() ?? 0)),
    [rawMeetings, removal.pending],
  )
  const recentCount = useMemo(
    () => logged.filter((meeting) => (attendedDate(meeting)?.getTime() ?? 0) >= openedAt - 30 * DAY_MS).length,
    [logged, openedAt],
  )
  const months = useMemo(() => groupByMonth(showAllLog ? logged : logged.slice(0, LOG_SHOWN)), [logged, showAllLog])

  useEffect(() => {
    const targets = TAB_TARGETS[new URLSearchParams(search).get('tab') ?? '']
    if (!targets) return
    // A new route scrolls to the top in an effect that runs after this one, so wait a frame or it wins.
    const frame = requestAnimationFrame(() => {
      const heading = targets.map((id) => document.getElementById(id)).find((element) => element !== null)
      heading?.closest('section')?.scrollIntoView({ block: 'start' })
    })
    return () => cancelAnimationFrame(frame)
  }, [search])

  // Home links here with ?meeting=. Closing it cleans the address, so going back does not open it again.
  const fromHome = asked ? [...favorites, ...listed, ...anywhere, ...(cached?.meetings ?? []).map(toMeetingRecord)].find(({ id }) => id === asked) : undefined
  const changeSheet = (open: boolean) => {
    if (fromHome) {
      // Kept while the sheet slides away.
      setSelection({ meeting: fromHome })
      navigate('/meetings', { replace: true })
    }
    setSheetOpen(open)
  }

  const openMeeting = (meeting: MeetingRecord, start?: Date) => {
    setSelection({ meeting, start })
    setSheetOpen(true)
    haptics.light()
  }

  const openLog = (prefill?: MeetingRecord) => {
    setStatus('')
    setForm(
      prefill
        ? {
            ...emptyLogMeetingForm(),
            name: prefill.name,
            type: FELLOWSHIPS.has(prefill.program) ? prefill.program : 'NA',
            location: describeLocation(prefill.location),
            time: prefill.time,
          }
        : emptyLogMeetingForm(),
    )
    setLogOpen(true)
  }

  const logFromSheet = (meeting: MeetingRecord) => {
    changeSheet(false)
    openLog(meeting)
  }

  const saveMeeting = () => {
    const name = form.name.trim()
    const attended = parseMeetingDate(form.date)
    if (!name || !attended) return
    const nowISO = new Date().toISOString()
    const place = form.location.trim()
    const id = createLoggedMeetingId()
    appendLoggedMeeting({
      id,
      name,
      dayOfWeek: attended.getDay(),
      time: form.time ?? '00:00',
      format: 'in-person',
      program: form.type,
      source: 'manual',
      isFavorite: false,
      reminderEnabled: false,
      reminderMinutesBefore: 30,
      createdAtISO: nowISO,
      updatedAtISO: nowISO,
      date: form.date,
      notes: form.notes.trim() || undefined,
      location: place ? { name: '', address: place, city: '', country: '' } : undefined,
    })
    haptics.success()
    setStatus(
      <>
        Logged {name}, {format(attended, 'EEEE d MMMM')}.{' '}
        <Link
          href={reflectOn(id)}
          className="inline-flex min-h-11 items-center font-medium text-foreground underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          data-testid="link-reflect-logged"
        >
          Write what spoke to you
        </Link>
      </>,
    )
    setLogOpen(false)
    setForm(emptyLogMeetingForm())
  }

  return (
    <div className="mx-auto max-w-2xl px-6 pb-[calc(7rem+env(safe-area-inset-bottom))] pt-8">
      <header className="mb-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <h1
          className="font-serif text-[min(2.5rem,14vw)] font-medium leading-none tracking-[-0.025em] text-foreground [font-optical-sizing:auto]"
          data-testid="text-meetings-title"
        >
          Meetings
        </h1>
        <button
          type="button"
          onClick={() => openLog()}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-foreground/[0.07] pl-3.5 pr-4 text-sm font-semibold text-foreground transition-[background-color,transform] duration-150 hover:bg-foreground/[0.11] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          data-testid="button-add-meeting"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Log a meeting
        </button>
      </header>

      <p className="-mt-3 mb-2 min-h-5 text-sm text-muted-foreground" role="status" data-testid="text-meetings-status">
        {status}
      </p>

      <div className="space-y-7">
        {/* The first meeting a member keeps brings its section with it. */}
        <FlipList hidden={favorites.length === 0} signature={favorites.length > 0 ? 'saved' : ''}>
          {favorites.length > 0 && (
            <div data-flip="saved">
              <SavedMeetings meetings={favorites} homeGroupId={homeGroupId} onOpen={openMeeting} />
            </div>
          )}
        </FlipList>

        {ownList ? (
          <Suspense fallback={null}>
            <MeetingFinder onOpen={openMeeting} savedCount={favorites.length} today={new URLSearchParams(search).get('day') === 'today'} />
          </Suspense>
        ) : (
          <MeetingBrowser onOpen={openMeeting} />
        )}

        <div>
        <RowLink
          href="/room"
          leading={<RowGlyph strong><Coffee className="h-[1.125rem] w-[1.125rem]" strokeWidth={1.75} aria-hidden="true" /></RowGlyph>}
          title="In the room"
          detail="For while you’re sitting there. Catch a line, sort out your share, play bingo."
          testId="link-in-the-room"
        />
        {!showTimer && (
          <RowLink
            href="/meetings?tab=timer"
            leading={
              <RowGlyph>
                <Timer className="h-[1.125rem] w-[1.125rem]" strokeWidth={1.75} aria-hidden="true" />
              </RowGlyph>
            }
            title="Share timer"
            detail="For the timekeeper, with buzzers to pick from"
            testId="link-share-timer"
          />
        )}
        </div>
        {showTimer && <ShareTimer />}

        {australian && (
          <Section id="meetings-sms" label="By text" testId="meetings-sms">
            <SmsMeetingLookup />
          </Section>
        )}

        <Section
          id="meetings-log"
          label="Your log"
          meta={
            logged.length > 0 ? (
              <span>
                <span data-testid="text-total-meetings">{logged.length}</span> logged ·{' '}
                <span data-testid="text-recent-meetings">{recentCount}</span> in 30 days
              </span>
            ) : undefined
          }
          className="scroll-mt-6"
          testId="meetings-log"
        >
          <Lure by="meetings" className="my-3" />
          {/* A logged meeting lands in its month, and a removed one's gap closes. */}
          <FlipList signature={months.map((month) => `${month.label}:${month.meetings.map((meeting) => meeting.id).join()}`).join('|')} delay={200}>
          {logged.length === 0 ? (
            <RowButton
              onClick={() => openLog()}
              leading={
                <RowGlyph>
                  <Plus className="h-[1.125rem] w-[1.125rem]" aria-hidden="true" />
                </RowGlyph>
              }
              title="Log a meeting you went to"
              detail="Your log stays here, with what you heard"
              testId="button-first-meeting"
            />
          ) : (
            <div className="space-y-3">
              {months.map((month) => (
                <div key={month.label} data-flip={month.label}>
                  <h3 className="pb-0.5 pt-2 text-[0.8125rem] font-semibold text-muted-foreground">{month.label}</h3>
                  <ul>
                    {month.meetings.map((meeting) => {
                      const date = attendedDate(meeting)
                      const detail = [fellowshipOf(meeting), describeLocation(meeting.location)].filter(Boolean).join(' · ')
                      return (
                        <li key={meeting.id} data-flip={meeting.id} className="flex items-start gap-3.5 py-2.5" data-testid={`meeting-${meeting.id}`}>
                          <span className="flex w-12 shrink-0 flex-col items-start pt-0.5 leading-none" aria-hidden="true">
                            <span className="font-serif text-[1.5rem] font-medium leading-none tracking-[-0.02em] text-foreground [font-optical-sizing:auto]">
                              {date ? format(date, 'd') : '–'}
                            </span>
                            <span className="mt-1 text-[0.6875rem] font-medium text-muted-foreground">
                              {date ? format(date, 'EEE') : ''}
                            </span>
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="text-[0.9375rem] font-semibold leading-snug text-foreground">
                              {meeting.name || 'Meeting'}
                              {date && <span className="sr-only">, {format(date, 'EEEE d MMMM yyyy')}</span>}
                            </p>
                            {detail && <p className="mt-0.5 truncate text-sm leading-snug text-muted-foreground">{detail}</p>}
                            {meeting.notes && (
                              <p className="mt-1.5 line-clamp-3 whitespace-pre-wrap text-sm leading-relaxed text-foreground/85">
                                {meeting.notes}
                              </p>
                            )}
                            <MeetingReflections meetingId={meeting.id} name={meeting.name || 'this meeting'} />
                          </div>
                          <button
                            type="button"
                            onClick={() => removal.remove(meeting.id)}
                            aria-label={`Remove ${meeting.name || 'this meeting'} from your log`}
                            className="-mr-2 -mt-1.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-foreground/[0.06] hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            data-testid={`button-delete-${meeting.id}`}
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                </div>
              ))}
              {!showAllLog && logged.length > LOG_SHOWN && (
                <RowButton onClick={() => setShowAllLog(true)} title={`Show all ${logged.length}`} testId="button-show-all-log" />
              )}
            </div>
          )}
          </FlipList>
        </Section>
      </div>

      <MeetingDetailDialog meeting={fromHome ?? selection?.meeting ?? null} start={fromHome ? undefined : selection?.start} homeGroupId={homeGroupId} open={sheetOpen || fromHome !== undefined} onOpenChange={changeSheet} onLog={logFromSheet} />
      <LogMeetingDialog open={logOpen} onOpenChange={setLogOpen} form={form} onFormChange={setForm} onSave={saveMeeting} />
      <UndoBar removal={removal} message="Removed from your log" testId="meetings-undo" undoTestId="button-undo-remove-meeting" />
    </div>
  )
}

/** Meetings before setup: no profile, no account, and location only if Near me is tapped. */
export function GuestMeetings() {
  const [selection, setSelection] = useState<{ meeting: MeetingRecord; start: Date }>()
  const [sheetOpen, setSheetOpen] = useState(false)
  return (
    <div
      className="mx-auto max-w-2xl px-6 pb-[calc(7rem+env(safe-area-inset-bottom))] pt-8"
      data-testid="guest-meetings"
    >
      <header className="mb-5">
        <h1
          className="font-serif text-[min(2.5rem,14vw)] font-medium leading-none tracking-[-0.025em] text-foreground [font-optical-sizing:auto]"
          data-testid="text-guest-meetings-title"
        >
          Meetings
        </h1>
      </header>

      <div className="space-y-7">
        <MeetingBrowser guest onOpen={(meeting, start) => { setSelection({ meeting, start }); setSheetOpen(true) }} />

        <Section id="guest-meetings-find" label="Other ways to look" testId="guest-meetings-find">
          <RowAnchor
            href={NA_AUSTRALIA_MEETINGS.url}
            external
            leading={
              <RowGlyph>
                <MapIcon className="h-[1.125rem] w-[1.125rem]" strokeWidth={1.75} aria-hidden="true" />
              </RowGlyph>
            }
            title={NA_AUSTRALIA_MEETINGS.title}
            detail={NA_AUSTRALIA_MEETINGS.detail}
            testId="link-guest-na-map"
          />
          <RowAnchor
            href={AA_FINDER_URL}
            external
            leading={
              <RowGlyph>
                <ExternalLink className="h-[1.125rem] w-[1.125rem]" strokeWidth={1.75} aria-hidden="true" />
              </RowGlyph>
            }
            title="AA meeting finder"
            detail="Opens aa.org in your browser"
            testId="link-guest-aa-finder"
          />
        </Section>

        <Section id="guest-meetings-sms" label="By text" testId="guest-meetings-sms">
          <SmsMeetingLookup />
        </Section>

        <Section id="guest-meetings-setup" label="Keep meetings on this phone" testId="guest-meetings-setup">
          <RowLink
            href="/onboarding?next=meetings"
            leading={<RowGlyph><BookOpen className="h-[1.125rem] w-[1.125rem]" strokeWidth={1.75} aria-hidden="true" /></RowGlyph>}
            title="Set up Recovery Companion"
            detail="Save meetings, keep a log and come back to them."
            testId="link-guest-setup"
          />
        </Section>
      </div>

      <MeetingDetailDialog guest meeting={selection?.meeting ?? null} start={selection?.start} open={sheetOpen} onOpenChange={setSheetOpen} />
    </div>
  )
}
