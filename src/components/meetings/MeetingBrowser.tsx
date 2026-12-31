import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { ExternalLink, Globe, Map as MapIcon, MessageCircle, Navigation, Search, Settings2, SlidersHorizontal, X } from 'lucide-react'
import { useLocalClock } from '@/hooks/use-local-clock'
import { haptics } from '@/lib/haptics'
import { locateForSearch, type Coordinates } from '@/lib/location'
import { cn } from '@/lib/utils'
import { useRecoveryStore } from '@/store'
import { Choice } from '@/components/home/check-in-kit'
import { HumanSupport } from '@/components/emergency/HumanSupport'
import { Button } from '@/components/ui/button'
import { FlipList } from '@/components/ui/flip-list'
import { FIELD } from '@/components/ui/field-styles'
import { RowAnchor, RowButton, RowGlyph, RowLink, Section } from '@/components/ui/section'
import { matchesWords } from './bmlt-client'
import { AA_FINDER_URL, DAY_NAMES, KIND_LABELS, NA_AUSTRALIA_MEETINGS, NA_WORLD_MEETINGS, UKNA_MEETINGS, dayLabel, kindsOf, startsSoon } from './meeting-utils'
import { MeetingRow } from './MeetingRow'
import { retryNaList, retryOnlineList, useMeetingPlace, useNaList, useOnlineList } from './na-list'
import { PlaceSelect } from './PlaceSelect'
import { formatDistance, ELSEWHERE, countryName, inAustralia, listsOf, needsState, placeFromZone, placeName, type MeetingPlace } from './places'
import { NEAR_KM, dayFrom, inPlace, isOn, onDay, onlineFrom, sittings, startsIn, type Sitting } from './tonight'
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
    if (isOn(sitting, now)) return 'On now'
    if (startsSoon(sitting.start, now)) return 'Next two hours'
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

/** Named in full where today is still the day chosen: "Tomorrow, Thursday 24". A week from today is not today either. */
const dayAndDate = ({ start }: Sitting, now: Date) =>
  `${dayLabel(start, now) === 'Tomorrow' ? 'Tomorrow, ' : ''}${DAY_NAMES[start.getDay()]} ${start.getDate()}`

const NUMBERS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten']
const count = (n: number) => NUMBERS[n] ?? String(n)

/** The day in a sentence, short enough for one line on a small phone: "Three on now. Nine to come." */
function daySentence(day: readonly Sitting[], label: string, now: Date, filtered: boolean): string {
  // With a filter on, "one still to come" would read as one meeting in the whole state.
  if (filtered) return `${count(day.length)} ${day.length === 1 ? 'match' : 'matches'} ${label === 'Today' ? 'left today' : label === 'Tomorrow' ? 'tomorrow' : `on ${label}`}.`
  const on = day.filter((sitting) => isOn(sitting, now)).length
  const coming = day.length - on
  if (label !== 'Today') return day.length === 0 ? `Nothing on ${label.toLowerCase() === 'tomorrow' ? 'tomorrow' : label}.` : `${count(day.length)} on ${label === 'Tomorrow' ? 'tomorrow' : label}.`
  const evening = now.getHours() >= 16 ? 'tonight' : 'today'
  if (day.length === 0) return `Nothing left ${evening}.`
  if (on === 0) return `${count(coming)} still to come ${evening}.`
  return `${count(on)} on now.${coming > 0 ? ` ${count(coming)} to come.` : ''}`
}

function onConnection(changed: () => void) {
  window.addEventListener('online', changed)
  window.addEventListener('offline', changed)
  return () => {
    window.removeEventListener('online', changed)
    window.removeEventListener('offline', changed)
  }
}

interface MeetingBrowserProps {
  onOpen: (meeting: MeetingRecord, start: Date) => void
  /** Before setup there is nowhere to keep a star, a place or a different list. */
  guest?: boolean
}

/** Around a point, with the regions that cover it. Australia has one list, so there is nothing to look up. */
async function placeNear(near: Coordinates): Promise<MeetingPlace> {
  const inside = near.lat > -44.5 && near.lat < -9 && near.lng > 112 && near.lng < 154.5
  if (inside) return { near }
  const { regionsNear } = await import('./world')
  return { near, lists: regionsNear(near, NEAR_KM) }
}

const withArticle = (country: string) => (/^(United|Netherlands|Dominican|Central African|Maldives|Seychelles)\b/.test(country) ? `the ${country}` : country)

/** Why only online meetings are showing, and what to do about it. */
function OnlineOnly({ place }: { place: MeetingPlace }) {
  const word = needsState(place)
  if (word) return <>Pick your {word} for rooms near you. These are online, from anywhere.</>
  if ('near' in place) return <>No list we can read covers where you are. These are online, from anywhere.</>
  if (!('area' in place) || place.area === ELSEWHERE) return <>Not every country shares a list apps can read. The local NA site has the rooms. These are online, from anywhere.</>
  return <>NA in {withArticle(countryName(place.area))} doesn’t share a list apps can read yet. Its own site has the rooms. These are online, from anywhere.</>
}

/**
 * NA's meetings, on the screen before anyone asks. Opens on today, where the phone's clock says the member is; a tap
 * changes the day or the place, and typing looks across the whole list. Everything is matched on the phone, so it works
 * offline and nobody is told what they typed. Where no list can be read, it opens on meetings online.
 */
export function MeetingBrowser({ onOpen, guest = false }: MeetingBrowserProps) {
  const now = useLocalClock()
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone
  const updateSettings = useRecoveryStore((state) => state.updateSettings)
  const place = useMeetingPlace()
  const rooms = useNaList()
  const [dayIndex, setDayIndex] = useState(0)
  const [soon, setSoon] = useState(false)
  const [wantsOnline, setOnline] = useState(false)
  const unlisted = listsOf(place) === null
  const online = wantsOnline || unlisted
  const anywhere = useOnlineList(online)
  const home = inAustralia(place)
  const connected = useSyncExternalStore(onConnection, () => navigator.onLine)
  const [kinds, setKinds] = useState<string[]>([])
  const [choosing, setChoosing] = useState(false)
  const filters = useRef<HTMLButtonElement>(null)
  const sentence = useRef<HTMLParagraphElement>(null)
  const [query, setQuery] = useState('')
  const [showAll, setShowAll] = useState(false)
  const [locating, setLocating] = useState(false)
  const [locationNote, setLocationNote] = useState('')
  const locate = useRef<AbortController | null>(null)
  const { starred, toggleStar } = useStar()
  const fieldId = useId()
  const searchInput = useRef<HTMLInputElement>(null)
  const placeId = useId()
  const filtersId = useId()

  useEffect(() => () => locate.current?.abort(), [])

  const words = query.trim()
  const days = useMemo(() => Array.from({ length: 7 }, (_, index) => dayFrom(now, index)), [now])
  const nearby = useMemo(
    () => (online ? onlineFrom(rooms.meetings, anywhere.meetings, place) : inPlace(rooms.meetings, place)),
    [rooms.meetings, anywhere.meetings, online, place],
  )
  const searchable = useMemo(
    () => (online ? [...new Map([...rooms.meetings, ...nearby].map((meeting) => [meeting.id, meeting])).values()] : rooms.meetings),
    [rooms.meetings, nearby, online],
  )
  const offered = useMemo(() => {
    const present = new Set(nearby.flatMap(kindsOf))
    return KIND_LABELS.filter((kind) => present.has(kind) || kinds.includes(kind))
  }, [nearby, kinds])
  const matching = useMemo(() => {
    const from = words ? searchable.filter((meeting) => matchesWords(meeting, words)) : nearby
    return kinds.length > 0 ? from.filter((meeting) => kindsOf(meeting).some((kind) => kinds.includes(kind))) : from
  }, [words, searchable, nearby, kinds])
  const all = useMemo(() => sittings(matching, now), [matching, now])
  const label = dayLabel(days[dayIndex], now)
  // Today also holds one that began before midnight and is still going.
  const day = useMemo(() => {
    // A later day is counted from its own midnight: one still going now is next on a week from when it began.
    if (dayIndex > 0) return onDay(sittings(matching, days[dayIndex]), days[dayIndex])
    return [...all.filter((sitting) => sitting.start < days[0] && isOn(sitting, now)), ...onDay(all, days[0])]
  }, [all, matching, days, dayIndex, now])
  // Nothing left on that day: the next day that has any, so the screen never ends at "nothing left tonight".
  // Counted from the end of that day, because `all` holds each weekly meeting once, on its next date from now.
  const later = useMemo(() => {
    if (day.length > 0) return []
    const next = sittings(matching, dayFrom(days[dayIndex], 1))
    return next.length > 0 ? onDay(next, dayFrom(next[0].start, 0)) : []
  }, [day, matching, days, dayIndex])
  // Search the whole local directory, not just the rows shown for one calendar day.
  const found = useMemo(() => {
    if (!soon) return words ? all : day.length > 0 ? day : later
    return all.filter(({ start }) => startsSoon(start, now))
      .sort((a, b) => (a.meeting.distanceKm ?? Infinity) - (b.meeting.distanceKm ?? Infinity))
  }, [soon, words, all, day, later, now])
  const skipped = !soon && !words && later.length > 0
  const groups = useMemo(() => {
    const shown = showAll ? found : found.slice(0, SHOWN)
    return words || soon || skipped ? groupBy(shown, (sitting) => (skipped ? dayAndDate(sitting, now) : dayLabel(sitting.start, now))) : groupDay(shown, now)
  }, [found, showAll, words, soon, skipped, now])

  const change = (update: () => void) => {
    update()
    setShowAll(false)
  }

  const filtersOn = kinds.length + (soon ? 1 : 0)
  // Shut, only the filters that are on are drawn. Turning one off takes its button away, so focus goes to the one that opens them.
  const changeFilter = (update: () => void) => {
    change(update)
    if (!choosing) filters.current?.focus({ preventScroll: true })
  }

  const off = <X className="-mr-1 ml-1.5 size-4" aria-hidden="true" />

  const nearMe = async () => {
    if (locating) return
    haptics.light()
    setLocationNote('')
    setLocating(true)
    const run = new AbortController()
    locate.current = run
    const { coordinates, reason } = await locateForSearch(run.signal)
    const around = coordinates && (await placeNear(coordinates).catch(() => null))
    if (run.signal.aborted) return
    setLocating(false)
    if (around) {
      change(() => { updateSettings({ meetingPlace: around }); setOnline(false); setQuery('') })
      return
    }
    setLocationNote(
      reason === 'denied'
        ? 'Location was not shared. Pick a place or type a town instead.'
        : "Couldn't find where you are. Pick a place or type a town instead.",
    )
  }

  const choosePlace = (next: MeetingPlace) => {
    locate.current?.abort()
    setLocating(false)
    setLocationNote('')
    change(() => { setOnline(false); updateSettings({ meetingPlace: next }) })
  }

  const near = 'near' in place
  const site = home ? NA_AUSTRALIA_MEETINGS : NA_WORLD_MEETINGS
  // Online, whichever answers first is worth showing.
  const from = online && anywhere.meetings.length > 0 ? anywhere : online && rooms.meetings.length === 0 ? anywhere : rooms
  // Until Virtual NA's list is here, an empty day online means nothing yet, not nothing on.
  const missing = online && anywhere.meetings.length === 0 && anywhere.status !== 'ready'
  const waiting = missing && anywhere.status !== 'failed'
  const ready = words
    ? nearby.length > 0 || rooms.meetings.length > 0
    : missing ? nearby.length > 0 && !(waiting && (soon ? found : day).length === 0) : nearby.length > 0 || rooms.meetings.length > 0
  const loading = !ready && (rooms.status === 'loading' || waiting)
  const failed = !ready && !loading && (from.status === 'failed' || rooms.status === 'failed' || missing)
  // Only a list the member waited for fades in. One already on the phone is simply there.
  const [waited, setWaited] = useState(false)
  if (loading && !waited) setWaited(true)
  const checked = from.checkedAt ? new Date(from.checkedAt) : null
  const source = from === anywhere ? 'Virtual NA' : home ? 'na.org.au' : 'the BMLT aggregator’s daily copy of NA’s own lists'
  const checkedNote = checked
    ? `From ${source}, ${dayLabel(checked, now) === 'Today' ? 'checked today' : `checked ${checked.toLocaleDateString(undefined, { day: 'numeric', month: 'long' })}`}.${online ? '' : home ? ' Halls change, so ring ahead if it’s a long drive.' : ' Halls change, so check with the local site before a long drive.'}`
    : ''
  const here = placeFromZone(zone)
  const wider = listsOf(here) && !unlisted ? here : null
  const townWord = home ? 'Suburb' : 'Town'
  const searchHint = `${townWord}, postcode or name`
  const partial = ready && missing && !waiting && !words
  // For a button that goes with its own tap: focus moves to the line that says what is showing instead.
  const toSentence = () => sentence.current?.focus({ preventScroll: true })
  // An empty day shows the next one that has any, so with none to show there is nothing on any day.
  const emptyText = soon ? 'Nothing starting in the next two hours. Pick a day or try online.' : words
    ? `Nothing matches “${words}”. Try a ${townWord.toLowerCase()}, a postcode or part of the name.`
    : near && !online
      ? `No meetings${kinds.length > 0 ? ' like that' : ''} within ${formatDistance(NEAR_KM)} this week. Try somewhere wider or online.`
      : `No meetings${kinds.length > 0 ? ' like that' : ''} ${partial ? 'in what loaded' : 'this week'}. Try ${online ? 'another place' : 'another place or online'}.`

  return (
    <Section id="meetings-find" label="Find a meeting" className="scroll-mt-6 border-t-0 pt-0 over-scene [&>div:first-child]:sr-only" testId="meetings-find">
      <p ref={sentence} tabIndex={-1} className="font-serif text-[length:min(1.5rem,6.8vw_+_max(0px,1rem_-_16px))] font-medium leading-[1.15] tracking-[-0.015em] text-foreground outline-none [font-optical-sizing:auto] [overflow-wrap:anywhere] [text-wrap:balance]" data-testid="meetings-sentence">
        {loading ? (online ? 'Getting what’s on online.' : 'Getting tonight’s meetings.') : failed ? 'The meeting list didn’t load.' : soon ? `${found.length === 0 ? 'Nothing' : count(found.length)} in the next two hours.` : words ? `${count(all.length)} ${all.length === 1 ? 'meeting' : 'meetings'} for “${words}”.` : daySentence(day, label, now, kinds.length > 0)}
      </p>

      <div className="mt-2 flex flex-wrap gap-[8px]" role="group" aria-label="Where">
        <Choice shape="chip" pressed={near && !online} onPress={() => void nearMe()} testId="button-use-location">
          <Navigation className="mr-1.5 size-[min(1rem,5vw)] shrink-0" aria-hidden="true" />
          {locating ? 'Finding you' : 'Near me'}
        </Choice>
        <PlaceSelect id={placeId} place={place} chosen={!near && !online} zone={zone} onChoose={choosePlace} />
        <Choice shape="chip" pressed={online} onPress={() => !unlisted && change(() => setOnline((on) => !on))} testId="button-online">
          Online
        </Choice>
      </div>
      {unlisted && !words && <p className="mt-3 text-[0.9375rem] leading-snug text-muted-foreground" data-testid="finder-online-only"><OnlineOnly place={place} /></p>}
      {locationNote && <p className="mt-2 text-sm text-foreground" role="alert" data-testid="finder-error">{locationNote}</p>}

      <div className="search-row mt-2 gap-x-2">
        <span className="search-hint text-sm font-medium text-foreground" aria-hidden="true">{searchHint}</span>
        <div className="relative min-w-0">
          <label htmlFor={fieldId} className="sr-only">{townWord}, postcode or meeting name, anywhere on the list</label>
          <Search className="search-icon pointer-events-none absolute left-3.5 top-1/2 size-[18px] -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <input
            ref={searchInput}
            id={fieldId}
            type="search"
            enterKeyHint="search"
            autoComplete="off"
            maxLength={80}
            value={query}
            placeholder={searchHint}
            onChange={(event) => change(() => setQuery(event.target.value))}
            className={cn(FIELD, '[&::-webkit-search-cancel-button]:hidden')}
            data-testid="input-meeting-search"
          />
          {query && (
            <button
              type="button"
              onClick={() => { change(() => setQuery('')); searchInput.current?.focus() }}
              aria-label="Clear"
              className="search-clear grid place-items-center rounded-full text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
              data-testid="button-clear-search"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          )}
        </div>
        <button
          ref={filters}
          type="button"
          onClick={() => { haptics.light(); setChoosing((open) => !open) }}
          aria-label={filtersOn > 0 ? `Filters, ${filtersOn} on` : 'Filters'}
          aria-expanded={choosing}
          aria-controls={filtersId}
          className={cn(
            'flex h-12 min-w-[48px] items-center justify-center gap-1 rounded-2xl px-2 text-sm font-semibold transition-[background-color,transform] duration-150 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
            choosing || filtersOn > 0 ? 'bg-foreground text-background' : 'bg-foreground/[0.06] text-foreground hover:bg-foreground/[0.1]',
          )}
          data-testid="button-filters"
        >
          <SlidersHorizontal className={GLYPH} aria-hidden="true" />
          {filtersOn > 0 && <span aria-hidden="true">{filtersOn}</span>}
        </button>
      </div>

      {/* Always in the page, because the button above names it. */}
      <div id={filtersId} className={cn(
          'flex gap-2',
          choosing
            ? '-mx-6 -mb-1 mt-1 overflow-x-auto py-1 pl-6 pr-14 max-[360px]:-mx-4 max-[360px]:pl-4 [mask-image:linear-gradient(to_right,black_calc(100%-3.5rem),transparent)] [scrollbar-width:none] [&>button]:shrink-0'
            : filtersOn > 0 && 'mt-2 flex-wrap',
        )} role="group" aria-label="Meeting filters" data-testid="finder-filters">
        {(choosing || soon) && (
          <Choice shape="chip" pressed={soon} onPress={() => changeFilter(() => setSoon(!soon))} testId="filter-starts-soon">
            Next 2 hours{soon && off}
          </Choice>
        )}
        {offered.filter((kind) => choosing || kinds.includes(kind)).map((kind) => (
          <Choice
            key={kind}
            shape="chip"
            pressed={kinds.includes(kind)}
            onPress={() => changeFilter(() => setKinds((on) => (on.includes(kind) ? on.filter((item) => item !== kind) : [...on, kind])))}
            testId={`kind-${kind.toLowerCase().replaceAll(/[^a-z]+/g, '-')}`}
          >
            {kind}{kinds.includes(kind) && off}
          </Choice>
        ))}
      </div>

      {!words && (
        // Its margins take back what large text adds to the page's own, so a day is never under 44px wide from 320 up.
        <div className="mx-[min(0px,50%_-_154px)] mt-2 grid grid-cols-7 rounded-2xl bg-foreground/[0.06]" role="group" aria-label="Day" data-testid="meeting-days">
          {days.map((date, index) => {
            const chosen = !soon && index === dayIndex
            return (
              <button
                key={date.getTime()}
                type="button"
                aria-pressed={chosen}
                aria-current={index === 0 ? 'date' : undefined}
                onClick={() => { haptics.light(); change(() => { setSoon(false); setDayIndex(index) }) }}
                className={cn(
                  'relative flex min-h-[clamp(48px,3rem,56px)] min-w-0 flex-col items-center justify-center rounded-2xl transition-[background-color,transform] duration-150 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring',
                  chosen ? 'bg-primary text-primary-foreground' : 'text-foreground hover:bg-foreground/[0.06]',
                  ready && skipped && dayFrom(later[0].start, 0).getTime() === date.getTime() && 'ring-1 ring-inset ring-foreground/60',
                )}
                data-testid={`meeting-day-${index}`}
              >
                <span className={cn('text-[clamp(12px,3.4vw,14px)] font-semibold', !chosen && 'text-muted-foreground')}>{DAY_NAMES[date.getDay()].slice(0, 3)}</span>
                <span className="mt-0.5 font-serif text-[clamp(18px,5.4vw,22px)] font-medium leading-none">{date.getDate()}</span>
                <span className="sr-only"> {date.toLocaleDateString('en-AU', { month: 'long' })}{index === 0 ? ', today' : ''}</span>
                {index === 0 && !chosen && <span aria-hidden="true" className="absolute bottom-0.5 h-0.5 w-3 rounded-full bg-primary" />}
              </button>
            )
          })}
        </div>
      )}

      <p className="sr-only" role="status" data-testid="finder-status">
        {loading ? 'Getting the meeting list.' : failed ? '' : `${skipped ? `${daySentence(day, label, now, kinds.length > 0)} ${dayAndDate(later[0], now)}: ` : ''}${found.length} ${found.length === 1 ? 'meeting' : 'meetings'}.${partial ? ' Some online meetings didn’t load.' : ''}`}
      </p>

      {loading && (
        // The shape of what is coming: a heading, then meetings, so nothing below is pushed about.
        <ul className="mt-3" aria-label="Getting the meeting list">
          <li aria-hidden="true" className="flex h-8 items-center">
            <span className="h-3.5 w-24 rounded bg-foreground/[0.06] motion-safe:animate-pulse" />
          </li>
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
            {!connected ? 'You’re offline.' : home && !online ? 'NA Australia’s list isn’t answering.' : 'The list isn’t answering.'}{home ? ' Text for meetings below works with no internet.' : ''}
          </p>
          <div className="plate rows mt-2"><RowButton onClick={() => { void retryNaList(); if (online) void retryOnlineList(); toSentence() }} title="Try again" testId="button-retry-list" /></div>
        </div>
      )}

      {/* Tonight there is still somewhere to turn: online, or a person. */}
      {ready && !soon && !words && dayIndex === 0 && day.length === 0 && (
        <div className="mt-2.5">
          {online || !connected ? <HumanSupport look="strong" testId="meetings-talk" /> : (
            <Button
              onClick={() => { change(() => setOnline(true)); toSentence() }}
              className="w-full rounded-full text-[0.9375rem] font-semibold"
              data-testid="button-online-now"
            >
              Need one now? Look online
            </Button>
          )}
        </div>
      )}

      {partial && (
        <div className="plate rows mt-2"><RowButton onClick={() => { void retryOnlineList(); toSentence() }} title="Some online meetings didn’t load" detail="Try again" testId="button-retry-online" /></div>
      )}

      {ready && (
        <FlipList
          className={cn('space-y-4', skipped ? 'mt-2' : 'mt-3', waited && 'motion-fade')}
          signature={groups.map((group) => `${group.label}:${group.sittings.map((sitting) => sitting.meeting.id).join()}`).join('|')}
          still={words !== ''}
        >
          {groups.map((group) => (
            <div key={group.label} data-flip={group.label}>
              <h3 className="pb-1 pt-0.5 text-[0.9375rem] font-semibold tracking-[-0.01em] text-foreground">{group.label}</h3>
              <ul className="plate rows">
                {group.sittings.map((sitting) => (
                  <MeetingRow
                    key={sitting.meeting.id}
                    meeting={sitting.meeting}
                    start={sitting.start}
                    starred={starred.has(sitting.meeting.id)}
                    onOpen={onOpen}
                    onStar={guest ? undefined : toggleStar}
                    lead={isOn(sitting, now) || startsSoon(sitting.start, now) ? startsIn(sitting, now) : undefined}
                  />
                ))}
              </ul>
            </div>
          ))}
          {!showAll && found.length > SHOWN && <div className="plate rows"><RowButton onClick={() => setShowAll(true)} title={`Show all ${found.length}`} testId="button-show-all-meetings" /></div>}
          {found.length === 0 && (
            <div data-testid="finder-empty">
              <p className="rounded-2xl bg-foreground/[0.04] px-4 py-3 text-[0.9375rem] leading-snug text-foreground">{emptyText}</p>
              {near && !online && !words && wider && (
                <div className="plate rows mt-2"><RowButton onClick={() => choosePlace(wider)} title={`Look across ${placeName(wider)}`} testId="button-look-further" /></div>
              )}
            </div>
          )}
          {checkedNote && <p className="px-1 pt-0.5 text-[0.8125rem] leading-snug text-muted-foreground [text-wrap:pretty]" data-testid="meeting-cache-age">{checkedNote}</p>}
        </FlipList>
      )}

      {!guest && (
        <div className="plate rows mt-5">
          {home && <RowLink
            href="/meetings?tab=text"
            leading={<RowGlyph><MessageCircle className={GLYPH} strokeWidth={1.75} aria-hidden="true" /></RowGlyph>}
            title="Text for meetings"
            detail="No internet? A text with your postcode does it."
            testId="button-finder-text"
          />}
          {'area' in place && place.area === 'GB' && (
            <RowAnchor
              href={UKNA_MEETINGS.url}
              external
              leading={<RowGlyph><MapIcon className={GLYPH} strokeWidth={1.75} aria-hidden="true" /></RowGlyph>}
              title={UKNA_MEETINGS.title}
              detail={UKNA_MEETINGS.detail}
              testId="link-finder-ukna"
            />
          )}
          <RowAnchor
            href={site.url}
            external
            leading={<RowGlyph>{home ? <MapIcon className={GLYPH} strokeWidth={1.75} aria-hidden="true" /> : <Globe className={GLYPH} strokeWidth={1.75} aria-hidden="true" />}</RowGlyph>}
            title={site.title}
            detail={site.detail}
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
            title="Use a different list"
            detail="If your region gave you a meeting list address"
            testId="button-setup-meeting-search"
          />
        </div>
      )}
    </Section>
  )
}
