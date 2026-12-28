import { useEffect, useId, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { ChevronDown, CircleAlert, ExternalLink, Map as MapIcon, MessageCircle, Navigation, Star, Video, WifiOff, X } from 'lucide-react'
import { useRecoveryStore } from '@/store'
import { useLocalClock } from '@/hooks/use-local-clock'
import { haptics } from '@/lib/haptics'
import { locateForSearch, type Coordinates } from '@/lib/location'
import { cn } from '@/lib/utils'
import { RowAnchor, RowButton, RowGlyph, RowLink, Section } from '@/components/ui/section'
import { Choice } from '@/components/home/check-in-kit'
import { FIELD } from '@/components/ui/field-styles'
import { applyFilters, createMeetingCache, latestMeetingCache, matchesWords, meetingCacheAge, searchMeetings, withSavedChoices, type MeetingSearch } from './bmlt-client'
import { AA_FINDER_URL, DAY_NAMES, KIND_LABELS, NA_AUSTRALIA_MEETINGS, dayLabel, formatLabel, hostOf, kindsOf, nextOccurrence, startsSoon } from './meeting-utils'
import { MeetingRow } from './MeetingRow'
import { dayFrom, sittings, type Sitting } from './tonight'
import { toSearchCache, toSearchFilters, type MeetingRecord, type SearchFilters } from './types'

const RADII = [5, 10, 25, 50, 100]
const DEFAULT_RADIUS = 25
/** Results shown before "Show all": enough for tonight and tomorrow without a wall of rows. */
const SHOWN = 12
const GLYPH = 'h-[1.125rem] w-[1.125rem]'
/** The two ways in that need no words. */
const ROUTE =
  'flex min-h-12 min-w-0 flex-1 basis-20 items-center justify-center gap-2 rounded-2xl bg-foreground/[0.06] px-3 text-[0.9375rem] font-semibold text-foreground transition-[background-color,transform,opacity] duration-150 hover:bg-foreground/[0.1] active:scale-[0.98] aria-disabled:opacity-50'
const TIMES = [
  { label: 'Morning', start: '00:00', end: '11:59' },
  { label: 'Afternoon', start: '12:00', end: '16:59' },
  { label: 'Evening', start: '17:00', end: '23:59' },
]
const FORMATS = ['in-person', 'online', 'hybrid']
/** A list sends its meetings in weekday order, so a full reply can lack whole days. */
const MISSING = 'This is a long list and part of it is missing. Search a suburb to see the rest.'
/** Monday first, as a week is planned. */
const WEEK = [1, 2, 3, 4, 5, 6, 0]
const NO_FILTERS: SearchFilters = {
  program: undefined,
  startsSoon: undefined,
  dayOfWeek: undefined,
  timeRange: undefined,
  type: undefined,
  maxDistanceKm: undefined,
  format: undefined,
}

interface DayGroup {
  label: string
  meetings: Pick<Sitting, 'meeting' | 'start'>[]
}

/** Results by when they next start, under Today, Tomorrow, then the weekday. */
function groupByDay(sorted: DayGroup['meetings'], now: Date): DayGroup[] {
  const groups: DayGroup[] = []
  for (const row of sorted) {
    const label = row.start < now ? 'On now' : dayLabel(row.start, now)
    const last = groups[groups.length - 1]
    if (last?.label === label) last.meetings.push(row)
    else groups.push({ label, meetings: [row] })
  }
  return groups
}

/** The filters that are on, in words: "Monday or Tuesday", "evening", "online". */
function describeFilters(filters: SearchFilters): string[] {
  const { program, startsSoon, dayOfWeek = [], timeRange, type = [], maxDistanceKm, format = [] } = filters
  return [
    program ?? '',
    startsSoon ? 'starting soon (next 2 hours)' : '',
    WEEK.filter((day) => dayOfWeek.includes(day)).map((day) => DAY_NAMES[day]).join(' or '),
    TIMES.find(({ start }) => start === timeRange?.start)?.label.toLowerCase() ?? '',
    format.map((value) => formatLabel(value).toLowerCase()).join(' or '),
    type.join(' or '),
    maxDistanceKm ? `within ${maxDistanceKm} km` : '',
  ].filter(Boolean)
}

/** The list with a value added, or taken out if it was there. Nothing left means no filter. */
function toggled<T>(list: T[] | undefined, value: T): T[] | undefined {
  const next = list?.includes(value) ? list.filter((item) => item !== value) : [...(list ?? []), value]
  return next.length > 0 ? next : undefined
}

function searchErrorMessage(error: unknown): string {
  if (error instanceof Error && /unusable meeting data|invalid bmlt meeting data/i.test(error.message)) return 'The meeting list sent unusable data.'
  if (error instanceof Error && /authentication|401|403|api key/i.test(error.message)) return 'The meeting list refused the search. Check its key in Settings.'
  if (error instanceof Error && /HTTPS meeting list/i.test(error.message)) return error.message
  return "Couldn't refresh the meeting list."
}

interface MeetingFinderProps {
  onOpen: (meeting: MeetingRecord, start: Date) => void
  savedCount?: number
  today?: boolean
}

/**
 * One search field, and everything else narrows what is already on the phone. Results stay on the phone and show offline
 * with the time they were checked. The words typed go to the member's meeting list only when they press Search; location
 * is asked for only when they tap Near me, each time they do. Nothing here searches in the background.
 */
export function MeetingFinder({ onOpen, savedCount = 0, today = false }: MeetingFinderProps) {
  const [query, setQuery] = useState('')
  // The words the results on screen came from. Until they change again, the field does not narrow those results.
  const [searched, setSearched] = useState('')
  const [empty, setEmpty] = useState<MeetingSearch | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [locating, setLocating] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [userLocation, setUserLocation] = useState<Coordinates | null>(null)
  const [isOffline, setIsOffline] = useState(!navigator.onLine)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [showAll, setShowAll] = useState(false)
  const current = useRef<AbortController | null>(null)
  const field = useRef<HTMLInputElement>(null)
  const submit = useRef<HTMLButtonElement>(null)
  const fieldId = useId()
  const panelId = useId()
  const now = useLocalClock()

  const apiRoot = useRecoveryStore((s) => s.bmltApiRoot)
  const apiKey = useRecoveryStore((s) => s.bmltApiKey)
  const rawCache = useRecoveryStore((s) => s.meetingCache)
  // A one-off search for today shouldn't inherit or overwrite the member's usual filters.
  const savedFilters = useRecoveryStore((s) => s.meetingSearchFilters)
  const saveFilters = useRecoveryStore((s) => s.updateMeetingSearchFilters)
  const [visitFilters, setVisitFilters] = useState<SearchFilters>({})
  const todayOnly = today && !('dayOfWeek' in visitFilters)
  const rawFilters = today ? visitFilters : savedFilters
  const updateMeetingSearchFilters = (updates: Partial<SearchFilters>) => {
    if (today) setVisitFilters((before) => ({ ...before, ...updates }))
    else saveFilters(updates)
  }
  const setMeetingCache = useRecoveryStore((s) => s.setMeetingCache)
  const addFavoriteMeeting = useRecoveryStore((s) => s.addFavoriteMeeting)
  const removeFavoriteMeeting = useRecoveryStore((s) => s.removeFavoriteMeeting)

  const cache = useMemo(() => toSearchCache(rawCache), [rawCache])
  // How far the results reach, when they came from Near me. Only a shorter distance narrows them.
  const reachKm = cache?.location ? (cache.radiusKm ?? DEFAULT_RADIUS) : 0
  const filters = useMemo(() => {
    const saved = toSearchFilters(rawFilters)
    return (saved.maxDistanceKm ?? reachKm) < reachKm ? saved : { ...saved, maxDistanceKm: undefined }
  }, [rawFilters, reachKm])
  const selectedDays = todayOnly ? [now.getDay()] : filters.dayOfWeek
  const isAA = filters.program === 'AA'
  const active = describeFilters(filters)
  if (todayOnly) active.unshift('today')
  const words = query.trim()
  const typing = words !== '' && words !== searched
  const stored = useMemo(() => latestMeetingCache(cache), [cache])
  const inWords = useMemo(() => (typing ? stored.filter((meeting) => matchesWords(meeting, words)) : stored), [stored, typing, words])
  const results = useMemo(() => {
    if (empty) return []
    if (!todayOnly) {
      return applyFilters(inWords, filters, now).flatMap((meeting) => {
        const start = nextOccurrence(meeting, now)
        return start ? [{ meeting, start }] : []
      })
        .sort((a, b) => a.start.getTime() - b.start.getTime())
    }
    // Filter by this sitting's local time, even if next week's clock changes.
    const tomorrow = dayFrom(now, 1)
    const { startsSoon: soon, ...choices } = filters
    return sittings(inWords, now).filter(({ meeting, start }) =>
      start < tomorrow && (!soon || startsSoon(start, now)) && applyFilters([meeting], choices, start).length > 0,
    )
  }, [empty, inWords, filters, now, todayOnly])
  const kinds = useMemo(() => {
    const present = new Set([...stored.flatMap(kindsOf), ...(filters.type ?? [])])
    return KIND_LABELS.filter((kind) => present.has(kind))
  }, [stored, filters.type])
  const cacheAge = meetingCacheAge(cache, now)
  useEffect(() => {
    // The lazy finder may arrive after the route's initial scroll.
    if (today) field.current?.closest('section')?.scrollIntoView({ block: 'start' })
  }, [today])
  const starred = useMemo(
    () => new Set((cache?.meetings ?? []).filter((meeting) => meeting.isFavorite).map((meeting) => meeting.id)),
    [cache],
  )

  useEffect(() => {
    const goOnline = () => setIsOffline(false)
    const goOffline = () => setIsOffline(true)
    window.addEventListener('online', goOnline)
    window.addEventListener('offline', goOffline)
    return () => {
      // A reply or a position that lands after the member has left must not be saved, least of all after "delete everything".
      current.current?.abort()
      window.removeEventListener('online', goOnline)
      window.removeEventListener('offline', goOffline)
    }
  }, [])

  /** Drops whatever is on its way: its reply, or the position it is waiting for. */
  const stop = () => {
    current.current?.abort()
    setLocating(false)
    setIsLoading(false)
  }

  /** Starts a search and drops the one before it, whose reply must not land on top. Null when nothing may be sent. */
  const begin = (): AbortController | null => {
    stop()
    // The list holds NA meetings only, so someone looking for AA has nothing to gain by sending it a word or a position.
    if (isAA) return null
    setError(null)
    setEmpty(null)
    setShowAll(false)
    if (isOffline) {
      setError(
        stored.length > 0
          ? "You're offline. Showing your last saved results; check before you travel."
          : "You're offline, and there are no earlier results saved on this phone. Use your saved meetings or text lookup below.",
      )
      return null
    }
    current.current = new AbortController()
    return current.current
  }

  const runSearch = async (search: MeetingSearch, run = begin()) => {
    if (!apiRoot || !run) return
    setIsLoading(true)
    try {
      // Save every result. Filters only narrow what is shown, so clearing them brings the rest back.
      const found = await searchMeetings({ apiRoot, apiKey }, search, run.signal)
      if (run.signal.aborted) return
      // Only once it has worked, so the distance shown as chosen is always the one that was searched.
      if ('near' in search) updateMeetingSearchFilters({ maxDistanceKm: search.radiusKm })
      if (found.meetings.length > 0) {
        const merged = withSavedChoices(found.meetings, useRecoveryStore.getState().meetingCache?.meetings, apiRoot)
        setMeetingCache(createMeetingCache(merged, search, found))
        setSearched('words' in search ? search.words : '')
      } else {
        setEmpty(search)
      }
    } catch (caught) {
      if (run.signal.aborted) return
      setError(
        `${searchErrorMessage(caught)} ${
          stored.length > 0
            ? 'Showing your last saved results; check before you travel.'
            : 'Try again, check the meeting list in Settings, or use your saved meetings and text lookup below.'
        }`,
      )
    } finally {
      if (!run.signal.aborted) setIsLoading(false)
    }
  }

  const searchWords = (event: FormEvent) => {
    event.preventDefault()
    if (isAA) return
    if (!words) {
      field.current?.focus()
      return
    }
    haptics.light()
    // Puts the phone's keyboard away, so the results are not behind it, without losing the member's place.
    submit.current?.focus()
    void runSearch({ words })
  }

  /** Asks where the member is on every tap: they may have moved since the last one. */
  const searchNearMe = async () => {
    if (locating || isLoading || isAA) return
    haptics.light()
    const run = begin()
    if (!run) return
    setLocating(true)
    const found = await locateForSearch(run.signal)
    if (run.signal.aborted) return
    setLocating(false)
    if (!found.coordinates) {
      setError(
        found.reason === 'denied'
          ? 'Location was not shared. You can still search by suburb or postcode, or use your saved meetings and text lookup below.'
          : found.reason === 'unsupported'
            ? "This browser can't share location. Search by suburb or postcode, or use your saved meetings or text lookup below."
            : "Couldn't find where you are. Try again, or search by suburb or postcode.",
      )
      return
    }
    setUserLocation(found.coordinates)
    setQuery('')
    await runSearch({ near: found.coordinates, radiusKm }, run)
  }

  const radiusKm = toSearchFilters(rawFilters).maxDistanceKm ?? (reachKm || DEFAULT_RADIUS)

  // The distance the screen is really showing: what was searched, or the shorter one chosen since.
  const shownKm = empty && 'near' in empty ? empty.radiusKm : (filters.maxDistanceKm ?? reachKm)

  /** Searches again only to reach further than the results do. A shorter distance is a filter like any other. */
  const chooseRadius = (radius: number) => {
    if (radius === shownKm) return
    if (userLocation && (empty || radius > reachKm)) void runSearch({ near: userLocation, radiusKm: radius })
    else setFilters({ maxDistanceKm: radius })
  }

  const searchOnline = () => {
    if (isLoading || isAA) return
    haptics.light()
    setQuery('')
    void runSearch({ online: true })
  }

  const changeQuery = (value: string) => {
    setQuery(value)
    setEmpty(null)
    setError(null)
    setShowAll(false)
  }

  const setFilters = (updates: Partial<SearchFilters>) => {
    if (updates.program === 'AA') stop()
    updateMeetingSearchFilters(updates)
    setEmpty(null)
    setError(null)
    setShowAll(false)
  }

  const toggleStar = (meeting: MeetingRecord) => {
    if (starred.has(meeting.id)) {
      removeFavoriteMeeting(meeting.id)
      haptics.light()
    } else {
      addFavoriteMeeting(meeting.id)
      haptics.success()
    }
  }

  const groups = useMemo(() => groupByDay(results, now), [results, now])
  const visible = useMemo(() => {
    if (showAll) return groups
    let left = SHOWN
    const trimmed: DayGroup[] = []
    for (const group of groups) {
      if (left <= 0) break
      trimmed.push({ ...group, meetings: group.meetings.slice(0, left) })
      left -= group.meetings.length
    }
    return trimmed
  }, [groups, showAll])

  const meta = isOffline ? (
    <span className="inline-flex items-center gap-1.5">
      <WifiOff className="h-3 w-3" aria-hidden="true" />
      Offline
    </span>
  ) : results.length > 0 ? (
    `${results.length} found`
  ) : undefined

  const widerKm = empty && 'near' in empty ? RADII.find((radius) => radius > empty.radiusKm) : undefined
  const emptyText = isAA
    ? 'This meeting list holds NA meetings only. AA keeps its own finder, below.'
    : empty
      ? 'words' in empty
        ? `No meetings match “${empty.words}”. The list looks for whole words, so check the spelling or try a nearby suburb.`
        : 'near' in empty
          ? `No meetings found within ${empty.radiusKm} km. Try further away, or search by suburb.`
          : 'No online meetings on this list. Try a suburb, or the map below.'
      : typing && inWords.length === 0 && stored.length > 0
        ? `Nothing saved on this phone matches “${words}”.${isOffline ? ' Your meeting list needs a connection.' : ' Search to look in your meeting list.'}`
        : inWords.length > 0 && results.length === 0
          ? `No meetings here match ${active.join(', ')}. ${cache?.more ? MISSING : 'Clear the filters to see them all.'}`
          : isOffline && stored.length === 0
            ? 'Offline. No earlier results are saved on this phone. Your saved meetings and text lookup still work.'
            : ''
  const emptyNote = !isLoading && !locating && (!error || typing) ? emptyText : ''
  const inexact = !!cache?.inexact && !typing && results.length > 0
  // An error speaks for itself, in its own alert.
  const status = locating
    ? 'Finding where you are.'
    : isLoading
      ? 'Searching for meetings.'
      : emptyNote || (error || results.length === 0 ? '' : `${inexact ? 'No exact match. ' : ''}${results.length} ${results.length === 1 ? 'meeting' : 'meetings'} found.`)

  const chips = (label: string, children: ReactNode) => (
    <div className="space-y-2" role="group" aria-label={label}>
      <p className="text-sm font-semibold text-muted-foreground" aria-hidden="true">{label}</p>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  )

  const aaRow = (
    <RowAnchor
      href={AA_FINDER_URL}
      external
      leading={<RowGlyph><ExternalLink className={GLYPH} strokeWidth={1.75} aria-hidden="true" /></RowGlyph>}
      title="AA meeting finder"
      detail="Opens aa.org in your browser"
      testId="button-aa-meeting-guide"
    />
  )

  return (
    <Section id="meetings-find" label="Find a meeting" meta={meta} className="scroll-mt-6 border-t-0 pt-0 over-scene" testId="meetings-find">
      <form onSubmit={searchWords} role="search">
            <label htmlFor={fieldId} className="sr-only">Name, suburb or postcode</label>
            <div className="flex flex-wrap gap-2">
              <div className="relative min-w-0 flex-1 basis-36">
                <input
                  ref={field}
                  id={fieldId}
                  type="search"
                  enterKeyHint="search"
                  autoComplete="off"
                  maxLength={80}
                  value={query}
                  placeholder="Suburb or postcode"
                  onChange={(event) => changeQuery(event.target.value)}
                  className={cn(FIELD, query ? 'pr-12' : 'pr-2', '[&::-webkit-search-cancel-button]:hidden')}
                  data-testid="input-meeting-search"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => {
                      changeQuery('')
                      field.current?.focus()
                    }}
                    aria-label="Clear search"
                    className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-2xl text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-[-2px]"
                    data-testid="button-clear-search"
                  >
                    <X className={GLYPH} aria-hidden="true" />
                  </button>
                )}
              </div>
              {/* aria-disabled here and below: a button that is really disabled drops the focus it was pressed with. */}
              <button
                ref={submit}
                type="submit"
                aria-disabled={isAA}
                className="flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-foreground px-5 text-base font-semibold text-background transition-[opacity,transform] duration-150 active:scale-[0.98] aria-disabled:opacity-35"
                data-testid="button-search-words"
              >
                Search
              </button>
            </div>
          </form>

          <div className="mt-2 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void searchNearMe()}
              aria-disabled={locating || isLoading || isAA}
              className={ROUTE}
              data-testid={userLocation ? 'button-search-meetings' : 'button-use-location'}
            >
              <Navigation className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              {locating ? 'Finding you' : 'Near me'}
            </button>
            <button type="button" onClick={searchOnline} aria-disabled={isLoading || isAA} className={ROUTE} data-testid="button-search-online">
              <Video className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              Online
            </button>
            <button
              type="button"
              onClick={() => setFiltersOpen((open) => !open)}
              aria-expanded={filtersOpen}
              aria-controls={panelId}
              className="flex min-h-12 items-center gap-1.5 px-1 text-sm font-semibold text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              data-testid="button-filters"
            >
              Filters
              <ChevronDown aria-hidden="true" className={cn('h-4 w-4 text-muted-foreground transition-transform duration-200', filtersOpen && 'rotate-180')} />
            </button>
          </div>
          <p className="mt-2 text-[0.8125rem] leading-snug text-muted-foreground" data-testid="text-search-goes-to">
            Near me asks for your location when you tap it. Searches go to {hostOf(apiRoot ?? '')}.
          </p>

          {filtersOpen && (
            <div id={panelId} className="mt-3 space-y-5 border-b border-border/70 pb-5" data-testid="finder-filters">
              <div className="flex">
                <Choice shape="chip" pressed={!!filters.startsSoon} onPress={() => setFilters({ startsSoon: !filters.startsSoon })} testId="filter-starts-soon">
                  Starting soon
                </Choice>
              </div>
              {chips(
                'Day',
                <>
                  <Choice shape="chip" pressed={!selectedDays?.length} onPress={() => setFilters({ dayOfWeek: undefined })} testId="filter-day-any">
                    Any
                  </Choice>
                  {WEEK.map((day) => (
                    <Choice key={day} shape="chip" pressed={!!selectedDays?.includes(day)} onPress={() => setFilters({ dayOfWeek: toggled(selectedDays, day) })} testId={`filter-day-${day}`}>
                      <span aria-hidden="true">{DAY_NAMES[day].slice(0, 3)}</span>
                      <span className="sr-only">{DAY_NAMES[day]}</span>
                    </Choice>
                  ))}
                </>,
              )}
              {chips(
                'Time',
                TIMES.map(({ label, start, end }) => {
                  const pressed = filters.timeRange?.start === start
                  return (
                    <Choice key={label} shape="chip" pressed={pressed} onPress={() => setFilters({ timeRange: pressed ? undefined : { start, end } })} testId={`filter-time-${label.toLowerCase()}`}>
                      {label}
                    </Choice>
                  )
                }),
              )}
              {chips(
                'How',
                FORMATS.map((format) => (
                  <Choice key={format} shape="chip" pressed={!!filters.format?.includes(format)} onPress={() => setFilters({ format: toggled(filters.format, format) })} testId={`filter-format-${format}`}>
                    {formatLabel(format)}
                  </Choice>
                )),
              )}
              {kinds.length > 0 &&
                chips(
                  'Kind',
                  kinds.map((kind) => (
                    <Choice key={kind} shape="chip" pressed={!!filters.type?.includes(kind)} onPress={() => setFilters({ type: toggled(filters.type, kind) })} testId={`filter-kind-${kind.toLowerCase().replace(/[^a-z]+/g, '-')}`}>
                      {kind}
                    </Choice>
                  )),
                )}
              {userLocation &&
                !isAA &&
                (reachKm > 0 || empty) &&
                chips(
                  'Distance',
                  RADII.map((radius) => (
                    <Choice key={radius} shape="chip" pressed={shownKm === radius} onPress={() => chooseRadius(radius)} testId={`radius-${radius}`}>
                      {radius} km
                    </Choice>
                  )),
                )}
              {chips(
                'Fellowship',
                ['NA', 'AA'].map((program) => (
                  <Choice key={program} shape="chip" pressed={isAA === (program === 'AA')} onPress={() => setFilters({ program: program === 'AA' ? 'AA' : undefined })} testId={`filter-program-${program}`}>
                    {program}
                  </Choice>
                )),
              )}
            </div>
          )}

          {active.length > 0 && (
            <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4 text-sm">
              <p className="min-w-0 flex-1 basis-48 leading-snug text-foreground" data-testid="text-active-filters">
                Showing only {active.join(', ')}
              </p>
              <button
                type="button"
                onClick={() => setFilters(NO_FILTERS)}
                className="min-h-11 font-semibold text-foreground underline decoration-foreground/30 underline-offset-4 hover:decoration-foreground focus-visible:outline-2 focus-visible:outline-offset-2"
                data-testid="button-clear-filters"
              >
                Clear filters
              </button>
            </div>
          )}

      {error && (
        <p className="mt-2 flex items-start gap-2.5 rounded-2xl bg-foreground/[0.04] px-4 py-3 text-sm leading-snug text-foreground" role="alert" data-testid="finder-error">
          <CircleAlert className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          {error}
        </p>
      )}

      {/* Always here, so a screen reader hears every change. The visible notes below say the same and stay quiet. */}
      <p className="sr-only" role="status" data-testid="finder-status">
        {status}
      </p>

      {isLoading && results.length === 0 && (
        <ul className="plate rows mt-2" aria-label="Searching for meetings">
          {[0, 1, 2].map((key) => (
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

      {inexact && (
        <p className="mt-3 text-sm font-medium leading-snug text-foreground" data-testid="finder-inexact">
          No exact match. These mention some of your words, or a street with that name.
        </p>
      )}

      {results.length > 0 && cacheAge && (
        <p className="mt-2 text-[0.8125rem] leading-snug text-muted-foreground" data-testid="meeting-cache-age">
          {isOffline ? 'Offline. ' : ''}{cacheAge}. Check times before you travel.{cache?.more && ` ${MISSING}`}
        </p>
      )}

      {results.length > 0 && (
        <div className={cn('mt-2 space-y-3 transition-opacity duration-150', isLoading && 'opacity-50')} aria-busy={isLoading}>
          {visible.map((group) => (
            <div key={group.label}>
              <h3 className="pb-0.5 pt-2 text-[0.8125rem] font-semibold text-muted-foreground">{group.label}</h3>
              <ul className="plate rows">
                {group.meetings.map(({ meeting, start }) => (
                  <MeetingRow key={meeting.id} meeting={meeting} start={start} starred={starred.has(meeting.id)} onOpen={onOpen} onStar={toggleStar} />
                ))}
              </ul>
            </div>
          ))}
          {!showAll && results.length > SHOWN && (
            <div className="plate rows"><RowButton onClick={() => setShowAll(true)} title={`Show all ${results.length}`} testId="button-show-all-meetings" /></div>
          )}
        </div>
      )}

      {emptyNote && (
        <p className="mt-2 rounded-2xl bg-foreground/[0.04] px-4 py-3 text-sm leading-snug text-foreground" data-testid="finder-empty">
          {emptyNote}
        </p>
      )}
      {widerKm && !isLoading && !isAA && (
        <div className="plate rows mt-2"><RowButton onClick={() => chooseRadius(widerKm)} title={`Look within ${widerKm} km`} testId="button-look-further" /></div>
      )}

      <div className="plate rows mt-3">
        {isAA && aaRow}
        {savedCount > 0 && (
          <RowLink
            href="/meetings?tab=mine"
            leading={<RowGlyph><Star className={GLYPH} strokeWidth={1.75} aria-hidden="true" /></RowGlyph>}
            title="Your saved meetings"
            detail={`${savedCount} saved without sharing location`}
            testId="button-finder-saved"
          />
        )}
        <RowLink
          href="/meetings?tab=text"
          leading={<RowGlyph><MessageCircle className={GLYPH} strokeWidth={1.75} aria-hidden="true" /></RowGlyph>}
          title="Text for meetings"
          detail="Postcode and state. No location needed."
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
        {!isAA && aaRow}
      </div>
    </Section>
  )
}
