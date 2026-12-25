import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { ExternalLink, Map as MapIcon, MessageCircle, Navigation, Search, Settings2, X } from 'lucide-react'
import { useLocalClock } from '@/hooks/use-local-clock'
import { haptics } from '@/lib/haptics'
import { locateForSearch } from '@/lib/location'
import { cn } from '@/lib/utils'
import { useRecoveryStore } from '@/store'
import { Choice } from '@/components/home/check-in-kit'
import { FIELD } from '@/components/ui/field-styles'
import { RowAnchor, RowButton, RowGlyph, RowLink, Section } from '@/components/ui/section'
import { matchesWords } from './bmlt-client'
import { AA_FINDER_URL, DAY_NAMES, KIND_LABELS, NA_AUSTRALIA_MEETINGS, dayLabel, kindsOf } from './meeting-utils'
import { MeetingRow } from './MeetingRow'
import { loadNaList, useNaList } from './na-list'
import { STATES, STATE_CODES, meetingPlace, stateFromZone, type StateCode } from './places'
import { NEAR_KM, dayFrom, inPlace, isOn, onDay, sittings, startsIn, type Sitting } from './tonight'
import type { MeetingRecord } from './types'
import { useStar } from './use-star'

const GLYPH = 'h-[1.125rem] w-[1.125rem]'
/** Rows drawn before "Show all". */
const SHOWN = 30

interface Group {
  label: string
  sittings: Sitting[]
}

/** On now, soon, then the parts of the day. */
function groupDay(day: readonly Sitting[], now: Date): Group[] {
  const partOf = (sitting: Sitting) => {
    const minutes = (sitting.start.getTime() - now.getTime()) / 60_000
    if (isOn(sitting, now)) return 'On now'
    if (minutes <= 60) return 'Within the hour'
    const hour = sitting.start.getHours()
    return hour < 12 ? 'Morning' : hour < 17 ? 'Afternoon' : 'Evening'
  }
  return groupBy(day, partOf)
}

function groupBy(all: readonly Sitting[], labelOf: (sitting: Sitting) => string): Group[] {
  const groups: Group[] = []
  for (const sitting of all) {
    const label = labelOf(sitting)
    const group = groups.find((item) => item.label === label)
    if (group) group.sittings.push(sitting)
    else groups.push({ label, sittings: [sitting] })
  }
  return groups
}

const NUMBERS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten']
const count = (n: number) => NUMBERS[n] ?? String(n)

/** The day in a sentence: "Three on right now. Nine still to come." */
function daySentence(day: readonly Sitting[], label: string, now: Date): string {
  const on = day.filter((sitting) => isOn(sitting, now)).length
  const coming = day.length - on
  if (label !== 'Today') return day.length === 0 ? `Nothing on ${label.toLowerCase() === 'tomorrow' ? 'tomorrow' : label}.` : `${count(day.length)} on ${label === 'Tomorrow' ? 'tomorrow' : label}.`
  const evening = now.getHours() >= 16 ? 'tonight' : 'today'
  if (day.length === 0) return `Nothing left ${evening}.`
  if (on === 0) return `${count(coming)} still to come ${evening}.`
  return `${count(on)} on right now.${coming > 0 ? ` ${count(coming)} still to come.` : ''}`
}

interface MeetingBrowserProps {
  onOpen: (meeting: MeetingRecord) => void
  /** Before setup there is nowhere to keep a star, a place or a different list. */
  guest?: boolean
}

/**
 * NA Australia's meetings, on the screen before anyone asks. Opens on today, in the member's state; a tap changes the day
 * or the place, and typing looks across the whole country. Everything is matched on the phone, so it works offline and
 * nobody is told where the member is or what they typed.
 */
export function MeetingBrowser({ onOpen, guest = false }: MeetingBrowserProps) {
  const { status, meetings, checkedAt } = useNaList()
  const now = useLocalClock()
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone
  const savedPlace = useRecoveryStore((state) => state.settings.meetingPlace)
  const updateSettings = useRecoveryStore((state) => state.updateSettings)
  const place = useMemo(() => meetingPlace(savedPlace, zone), [savedPlace, zone])
  const [dayIndex, setDayIndex] = useState(0)
  const [online, setOnline] = useState(false)
  const [kinds, setKinds] = useState<string[]>([])
  const [query, setQuery] = useState('')
  const [showAll, setShowAll] = useState(false)
  const [locating, setLocating] = useState(false)
  const [locationNote, setLocationNote] = useState('')
  const locate = useRef<AbortController | null>(null)
  const { starred, toggleStar } = useStar()
  const fieldId = useId()
  const placeId = useId()

  useEffect(() => () => locate.current?.abort(), [])

  const words = query.trim()
  const days = useMemo(() => Array.from({ length: 7 }, (_, index) => dayFrom(now, index)), [now])
  const nearby = useMemo(
    () => (online ? meetings.filter((meeting) => meeting.format !== 'in-person') : inPlace(meetings, place)),
    [meetings, online, place],
  )
  const offered = useMemo(() => {
    const present = new Set(nearby.flatMap(kindsOf))
    return KIND_LABELS.filter((kind) => present.has(kind) || kinds.includes(kind))
  }, [nearby, kinds])
  const all = useMemo(() => {
    const from = words ? meetings.filter((meeting) => matchesWords(meeting, words)) : nearby
    return sittings(kinds.length > 0 ? from.filter((meeting) => kindsOf(meeting).some((kind) => kinds.includes(kind))) : from, now)
  }, [words, meetings, nearby, kinds, now])
  const label = dayLabel(days[dayIndex], now)
  // Today also holds one that began before midnight and is still going.
  const day = useMemo(() => {
    const listed = onDay(all, days[dayIndex])
    return dayIndex === 0 ? [...all.filter((sitting) => sitting.start < days[0] && isOn(sitting, now)), ...listed] : listed
  }, [all, days, dayIndex, now])
  const found = words ? all : day
  const groups = useMemo(() => {
    const shown = showAll ? found : found.slice(0, SHOWN)
    return words ? groupBy(shown, (sitting) => dayLabel(sitting.start, now)) : groupDay(shown, now)
  }, [found, showAll, words, now])

  const change = (update: () => void) => {
    update()
    setShowAll(false)
  }

  const nearMe = async () => {
    if (locating) return
    haptics.light()
    setLocationNote('')
    setLocating(true)
    const run = new AbortController()
    locate.current = run
    const { coordinates, reason } = await locateForSearch(run.signal)
    if (run.signal.aborted) return
    setLocating(false)
    if (coordinates) {
      change(() => { updateSettings({ meetingPlace: { near: coordinates } }); setOnline(false); setQuery('') })
      return
    }
    setLocationNote(
      reason === 'denied'
        ? 'Location was not shared. Pick a state or type a suburb instead.'
        : "Couldn't find where you are. Pick a state or type a suburb instead.",
    )
  }

  const chooseState = (state: StateCode) => {
    locate.current?.abort()
    setLocating(false)
    setLocationNote('')
    change(() => updateSettings({ meetingPlace: { state } }))
  }

  const near = 'near' in place
  const loading = status === 'loading' && meetings.length === 0
  const failed = status === 'failed' && meetings.length === 0
  const checked = checkedAt ? new Date(checkedAt) : null
  const checkedNote = checked
    ? `From na.org.au, ${dayLabel(checked, now) === 'Today' ? 'checked today' : `checked ${checked.toLocaleDateString('en-AU', { day: 'numeric', month: 'long' })}`}. Halls change, so ring ahead if it’s a long drive.`
    : ''
  const emptyText = words
    ? `Nothing matches “${words}”. Try a suburb, a postcode or part of the name.`
    : near && !online
      ? `No meetings within ${NEAR_KM} km ${label === 'Today' ? 'for the rest of today' : `on ${label}`}. Try another day, your whole state, or online.`
      : `No meetings like that ${label === 'Today' ? 'for the rest of today' : `on ${label}`}. Try another day${online ? '' : ' or online'}.`

  return (
    <Section id="meetings-find" label="Find a meeting" className="scroll-mt-6 border-t-0 pt-0 [&>div:first-child]:sr-only" testId="meetings-find">
      <p className="font-serif text-[min(1.9rem,8.4vw)] font-medium leading-[1.12] tracking-[-0.02em] text-foreground [font-optical-sizing:auto] [text-wrap:balance]" data-testid="meetings-sentence">
        {loading ? 'Getting tonight’s meetings.' : failed ? 'The meeting list didn’t load.' : words ? `${count(all.length)} ${all.length === 1 ? 'meeting' : 'meetings'} for “${words}”.` : daySentence(day, label, now)}
      </p>

      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Where">
        <Choice shape="chip" pressed={near && !online} onPress={() => void nearMe()} testId="button-use-location">
          <Navigation className="mr-1.5 size-4" aria-hidden="true" />
          {locating ? 'Finding you' : 'Near me'}
        </Choice>
        <label htmlFor={placeId} className="sr-only">State or territory</label>
        <select
          id={placeId}
          value={near ? '' : place.state}
          onChange={(event) => { setOnline(false); chooseState(event.target.value as StateCode) }}
          className={cn(
            'min-h-11 max-w-full [field-sizing:content] rounded-full border-0 px-4 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
            !near && !online ? 'bg-foreground text-background' : 'bg-foreground/[0.06] text-foreground hover:bg-foreground/[0.1]',
          )}
          data-testid="select-state"
        >
          {near && <option value="" disabled>Pick a state</option>}
          {STATE_CODES.map((code) => <option key={code} value={code}>{STATES[code].name}</option>)}
        </select>
        <Choice shape="chip" pressed={online} onPress={() => change(() => setOnline((on) => !on))} testId="button-online">
          Online
        </Choice>
      </div>
      {locationNote && <p className="mt-2 text-sm text-foreground" role="alert" data-testid="finder-error">{locationNote}</p>}

      <div className="relative mt-3">
        <label htmlFor={fieldId} className="sr-only">Suburb, postcode or meeting name, anywhere in Australia</label>
        <Search className="pointer-events-none absolute left-4 top-1/2 size-[1.125rem] -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        <input
          id={fieldId}
          type="search"
          enterKeyHint="search"
          autoComplete="off"
          maxLength={80}
          value={query}
          placeholder="Suburb, postcode or name"
          onChange={(event) => change(() => setQuery(event.target.value))}
          className={cn(FIELD, 'pl-11 pr-12 [&::-webkit-search-cancel-button]:hidden')}
          data-testid="input-meeting-search"
        />
        {query && (
          <button
            type="button"
            onClick={() => change(() => setQuery(''))}
            aria-label="Clear"
            className="absolute right-0.5 top-0.5 grid size-11 place-items-center rounded-full text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
            data-testid="button-clear-search"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {!words && (
        <div className="mt-3 grid grid-cols-7 gap-1" role="group" aria-label="Day" data-testid="meeting-days">
          {days.map((date, index) => {
            const chosen = index === dayIndex
            return (
              <button
                key={date.getTime()}
                type="button"
                aria-pressed={chosen}
                onClick={() => { haptics.light(); change(() => setDayIndex(index)) }}
                className={cn(
                  'flex min-h-14 min-w-0 flex-col items-center justify-center rounded-2xl transition-[background-color,transform] duration-150 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring',
                  chosen ? 'bg-foreground text-background' : 'text-foreground hover:bg-foreground/[0.06]',
                )}
                data-testid={`meeting-day-${index}`}
              >
                <span className={cn('text-[min(0.75rem,3.4vw)] font-medium', !chosen && 'text-muted-foreground')}>{DAY_NAMES[date.getDay()].slice(0, 3)}</span>
                <span className="mt-0.5 font-serif text-[min(1.25rem,5.4vw)] font-medium leading-none">{date.getDate()}</span>
                {index === 0 && <span className="sr-only">, today</span>}
              </button>
            )
          })}
        </div>
      )}

      {offered.length > 0 && (
        // tabIndex so the strip can be scrolled from a keyboard as well as by a thumb.
        <div className="-mx-6 mt-3 flex gap-2 overflow-x-auto px-6 pb-1 [scrollbar-width:none] [&>button]:shrink-0" role="group" aria-label="Kind of meeting" tabIndex={0}>
          {offered.map((kind) => (
            <Choice
              key={kind}
              shape="chip"
              pressed={kinds.includes(kind)}
              onPress={() => change(() => setKinds((on) => (on.includes(kind) ? on.filter((item) => item !== kind) : [...on, kind])))}
              testId={`kind-${kind.toLowerCase().replaceAll(/[^a-z]+/g, '-')}`}
            >
              {kind}
            </Choice>
          ))}
        </div>
      )}

      <p className="sr-only" role="status" data-testid="finder-status">
        {loading ? 'Getting the meeting list.' : failed ? '' : `${found.length} ${found.length === 1 ? 'meeting' : 'meetings'}.`}
      </p>

      {loading && (
        <ul className="mt-4" aria-label="Getting the meeting list">
          {[0, 1, 2, 3].map((key) => (
            <li key={key} className="flex min-h-16 items-center gap-3.5 py-2.5">
              <span className="h-9 w-12 rounded-lg bg-foreground/[0.06] motion-safe:animate-pulse" />
              <span className="flex-1 space-y-2">
                <span className="block h-3.5 w-2/3 rounded bg-foreground/[0.06] motion-safe:animate-pulse" />
                <span className="block h-3 w-1/3 rounded bg-foreground/[0.05] motion-safe:animate-pulse" />
              </span>
            </li>
          ))}
        </ul>
      )}

      {failed && (
        <div className="mt-3" data-testid="finder-failed">
          <p className="text-[0.9375rem] leading-snug text-muted-foreground" role="alert">
            {navigator.onLine ? 'NA Australia’s list isn’t answering.' : 'You’re offline.'} Text for meetings below works with no internet.
          </p>
          <RowButton onClick={() => void loadNaList(true)} title="Try again" testId="button-retry-list" />
        </div>
      )}

      {meetings.length > 0 && (
        <div className="mt-3 space-y-4">
          {groups.map((group) => (
            <div key={group.label}>
              <h3 className="pb-0.5 pt-1 text-[0.9375rem] font-semibold text-foreground">{group.label}</h3>
              <ul>
                {group.sittings.map((sitting) => (
                  <MeetingRow
                    key={sitting.meeting.id}
                    meeting={sitting.meeting}
                    now={now}
                    starred={starred.has(sitting.meeting.id)}
                    onOpen={onOpen}
                    onStar={guest ? undefined : toggleStar}
                    lead={isOn(sitting, now) || (sitting.start.getTime() - now.getTime() <= 60 * 60_000) ? startsIn(sitting, now) : undefined}
                  />
                ))}
              </ul>
            </div>
          ))}
          {!showAll && found.length > SHOWN && <RowButton onClick={() => setShowAll(true)} title={`Show all ${found.length}`} testId="button-show-all-meetings" />}
          {found.length === 0 && (
            <div data-testid="finder-empty">
              <p className="rounded-2xl bg-foreground/[0.04] px-4 py-3 text-[0.9375rem] leading-snug text-foreground">{emptyText}</p>
              {near && !online && !words && (
                <RowButton onClick={() => chooseState(stateFromZone(zone))} title={`Look across ${STATES[stateFromZone(zone)].name}`} testId="button-look-further" />
              )}
            </div>
          )}
          {checkedNote && <p className="text-[0.8125rem] leading-snug text-muted-foreground" data-testid="meeting-cache-age">{checkedNote}</p>}
        </div>
      )}

      {!guest && (
        <div className="mt-4 border-t border-border/70 pt-2">
          <RowLink
            href="/meetings?tab=text"
            leading={<RowGlyph><MessageCircle className={GLYPH} strokeWidth={1.75} aria-hidden="true" /></RowGlyph>}
            title="Text for meetings"
            detail="No internet? A text with your postcode does it."
            testId="button-finder-text"
          />
          <RowAnchor
            href={NA_AUSTRALIA_MEETINGS.url}
            external
            leading={<RowGlyph><MapIcon className={GLYPH} strokeWidth={1.75} aria-hidden="true" /></RowGlyph>}
            title={NA_AUSTRALIA_MEETINGS.title}
            detail={NA_AUSTRALIA_MEETINGS.detail}
            testId="link-finder-na-map"
          />
          <RowAnchor
            href={AA_FINDER_URL}
            external
            leading={<RowGlyph><ExternalLink className={GLYPH} strokeWidth={1.75} aria-hidden="true" /></RowGlyph>}
            title="AA meeting finder"
            detail="Opens aa.org in your browser"
            testId="button-aa-meeting-guide"
          />
          <RowLink
            href="/settings?section=meeting-search"
            leading={<RowGlyph><Settings2 className={GLYPH} strokeWidth={1.75} aria-hidden="true" /></RowGlyph>}
            title="Not in Australia?"
            detail="Use your own region’s meeting list"
            testId="button-setup-meeting-search"
          />
        </div>
      )}
    </Section>
  )
}
