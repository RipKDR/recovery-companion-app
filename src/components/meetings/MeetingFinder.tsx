import { useCallback, useEffect, useMemo, useState } from 'react'
import { CircleAlert, ExternalLink, LoaderCircle, Navigation, Settings2, Star, WifiOff } from 'lucide-react'
import { useRecoveryStore } from '@/store'
import { haptics } from '@/lib/haptics'
import { formatDistance, getCurrentLocation, requestLocationPermission, type Coordinates } from '@/lib/location'
import { cn } from '@/lib/utils'
import { RowButton, RowGlyph, RowLink, Section } from '@/components/ui/section'
import { Choice, Submit } from '@/components/home/check-in-kit'
import { createMeetingCache, getCachedMeetingsFor, isCacheValid, searchMeetings, withSavedChoices } from './bmlt-client'
import { dayLabel, formatLabel, nextOccurrence, openMeetingGuide } from './meeting-utils'
import { StartTime } from './StartTime'
import { toMeetingRecord, toSearchCache, toSearchFilters, type MeetingRecord, type SearchFilters } from './types'

const RADII = [5, 10, 25, 50, 100]
const DEFAULT_RADIUS = 25
/** Results shown before "Show all": enough for tonight and tomorrow without a wall of rows. */
const SHOWN = 12
const GLYPH = 'h-[1.125rem] w-[1.125rem]'

interface DayGroup {
  label: string
  meetings: MeetingRecord[]
}

/** Results by when they next start, under Today, Tomorrow, then the weekday. */
function groupByDay(meetings: MeetingRecord[], now: Date): DayGroup[] {
  const groups: DayGroup[] = []
  const sorted = [...meetings].sort((a, b) => nextOccurrence(a, now).getTime() - nextOccurrence(b, now).getTime())
  for (const meeting of sorted) {
    const label = dayLabel(nextOccurrence(meeting, now), now)
    const last = groups[groups.length - 1]
    if (last?.label === label) last.meetings.push(meeting)
    else groups.push({ label, meetings: [meeting] })
  }
  return groups
}

/** Whether location was already allowed, asked without prompting. False where the browser cannot say. */
async function locationAlreadyAllowed(): Promise<boolean> {
  try {
    if (!('permissions' in navigator)) return false
    const status = await navigator.permissions.query({ name: 'geolocation' })
    return status.state === 'granted'
  } catch {
    return false
  }
}

function placeOf(meeting: MeetingRecord): string {
  if (meeting.format === 'online') return ''
  if (meeting.distanceKm) return formatDistance(meeting.distanceKm)
  return typeof meeting.location === 'string' ? meeting.location : meeting.location?.city || ''
}

interface MeetingFinderProps {
  onOpen: (meeting: MeetingRecord) => void
}

/**
 * Meetings near the member, soonest first. Location is asked for only when they tap, and is sent only to the meeting
 * list to search. Results are cached, so the last search still shows offline.
 */
export function MeetingFinder({ onOpen }: MeetingFinderProps) {
  const [foundNothing, setFoundNothing] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [userLocation, setUserLocation] = useState<Coordinates | null>(null)
  const [radiusKm, setRadiusKm] = useState(DEFAULT_RADIUS)
  const [isOffline, setIsOffline] = useState(!navigator.onLine)
  const [hasSearched, setHasSearched] = useState(false)
  const [showAll, setShowAll] = useState(false)
  // Read once when the screen opens, so a render never reads the clock.
  const [now] = useState(() => new Date())

  const apiRoot = useRecoveryStore((s) => s.bmltApiRoot)
  const apiKey = useRecoveryStore((s) => s.bmltApiKey)
  const rawCache = useRecoveryStore((s) => s.meetingCache)
  const rawFilters = useRecoveryStore((s) => s.meetingSearchFilters)
  const updateMeetingSearchFilters = useRecoveryStore((s) => s.updateMeetingSearchFilters)
  const setMeetingCache = useRecoveryStore((s) => s.setMeetingCache)
  const addFavoriteMeeting = useRecoveryStore((s) => s.addFavoriteMeeting)
  const removeFavoriteMeeting = useRecoveryStore((s) => s.removeFavoriteMeeting)
  const timeZone = useRecoveryStore((s) => s.profile?.timezone)

  const cache = useMemo(() => toSearchCache(rawCache), [rawCache])
  const filters = useMemo(() => toSearchFilters(rawFilters), [rawFilters])
  const cachedFor = useCallback(
    (location: Coordinates, radius: number) =>
      getCachedMeetingsFor(cache, location, radius)
        ?.map(toMeetingRecord)
        .filter((meeting) => !meeting.keptAfterSearch) ?? null,
    [cache],
  )
  // Results are read from the cache a search writes, so the last search for about here still shows, online or off, and
  // a star set here or in the sheet shows at once.
  const results = useMemo(
    () => (foundNothing || !userLocation || !isCacheValid(cache) ? [] : (cachedFor(userLocation, radiusKm) ?? [])),
    [foundNothing, userLocation, cache, radiusKm, cachedFor],
  )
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
      window.removeEventListener('online', goOnline)
      window.removeEventListener('offline', goOffline)
    }
  }, [])

  // Picks up the location quietly when permission was already given. The original called getCurrentPosition to find
  // out, which is itself the permission prompt, so opening the screen asked for location before any tap.
  useEffect(() => {
    let cancelled = false
    void (async () => {
      if (!(await locationAlreadyAllowed())) return
      const location = await getCurrentLocation()
      if (location && !cancelled) setUserLocation(location)
    })()
    return () => {
      cancelled = true
    }
  }, [])

  const runSearch = useCallback(
    async (location: Coordinates, radius: number, searchFilters: SearchFilters) => {
      if (!apiRoot) return
      setError(null)
      setShowAll(false)
      setFoundNothing(false)
      if (isOffline) {
        const cached = cachedFor(location, radius)
        if (!cached || cached.length === 0) setError("You're offline, and there's no earlier search for here to show.")
        return
      }
      setIsLoading(true)
      try {
        const found = await searchMeetings({ apiRoot, apiKey }, location, radius, searchFilters)
        if (found.length > 0) {
          const merged = withSavedChoices(found, useRecoveryStore.getState().meetingCache?.meetings)
          setMeetingCache(createMeetingCache(merged, location, radius))
        } else {
          setFoundNothing(true)
        }
        setHasSearched(true)
      } catch {
        const cached = cachedFor(location, radius)
        setError(
          cached && cached.length > 0
            ? "Couldn't reach the meeting list. These are from your last search."
            : "Couldn't reach the meeting list. Try again in a moment.",
        )
      } finally {
        setIsLoading(false)
      }
    },
    [apiRoot, apiKey, isOffline, cachedFor, setMeetingCache],
  )

  const searchNearMe = async () => {
    haptics.light()
    setError(null)
    const permission = await requestLocationPermission()
    if (!permission.granted) {
      setError('Location is off for this app. You can still text for meetings below.')
      return
    }
    const location = await getCurrentLocation()
    if (!location) {
      setError("Couldn't find where you are. Try again, or text for meetings below.")
      return
    }
    setUserLocation(location)
    await runSearch(location, radiusKm, filters)
  }

  const chooseRadius = (radius: number) => {
    setRadiusKm(radius)
    if (userLocation && hasSearched) void runSearch(userLocation, radius, filters)
  }

  const toggleStartsSoon = () => {
    const next = { ...filters, startsSoon: !filters.startsSoon }
    updateMeetingSearchFilters({ startsSoon: next.startsSoon })
    if (userLocation && hasSearched) void runSearch(userLocation, radiusKm, next)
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

  return (
    <Section id="meetings-find" label="Find a meeting" meta={meta} className="scroll-mt-6" testId="meetings-find">
      {!apiRoot ? (
        <RowLink
          href="/settings?section=meeting-search"
          leading={
            <RowGlyph>
              <Settings2 className={GLYPH} strokeWidth={1.75} aria-hidden="true" />
            </RowGlyph>
          }
          title="Set up meeting search"
          detail="Add your region's meeting list in Settings"
          testId="button-setup-meeting-search"
        />
      ) : !userLocation ? (
        <RowButton
          onClick={() => void searchNearMe()}
          leading={
            <RowGlyph strong>
              <Navigation className={GLYPH} aria-hidden="true" />
            </RowGlyph>
          }
          title="Meetings near me"
          detail="Uses your location only to search"
          testId="button-use-location"
        />
      ) : (
        <div className="space-y-3 pb-1 pt-2">
          <div className="-mx-6 overflow-x-auto px-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <div className="flex w-max gap-2" role="group" aria-label="How far">
              {RADII.map((radius) => (
                <Choice key={radius} shape="chip" pressed={radiusKm === radius} onPress={() => chooseRadius(radius)} testId={`radius-${radius}`}>
                  {radius} km
                </Choice>
              ))}
              <Choice shape="chip" pressed={!!filters.startsSoon} onPress={toggleStartsSoon} testId="filter-starts-soon">
                Starting soon
              </Choice>
            </div>
          </div>
          <Submit onPress={() => void runSearch(userLocation, radiusKm, filters)} disabled={isLoading} testId="button-search-meetings">
            {isLoading ? (
              <span className="inline-flex items-center gap-2">
                <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
                Searching
              </span>
            ) : hasSearched ? (
              'Search again'
            ) : (
              'Search near me'
            )}
          </Submit>
        </div>
      )}

      {error && (
        <p className="mt-2 flex items-start gap-2.5 rounded-2xl bg-foreground/[0.04] px-4 py-3 text-sm leading-snug text-foreground" role="alert" data-testid="finder-error">
          <CircleAlert className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          {error}
        </p>
      )}

      {isLoading && results.length === 0 && (
        <ul className="mt-2" aria-label="Searching for meetings">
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

      {results.length > 0 && (
        <div className={cn('mt-2 space-y-3 transition-opacity duration-150', isLoading && 'opacity-50')} aria-busy={isLoading}>
          {visible.map((group) => (
            <div key={group.label}>
              <h3 className="pb-0.5 pt-2 text-[0.8125rem] font-semibold text-muted-foreground">{group.label}</h3>
              <ul>
                {group.meetings.map((meeting) => {
                  const isStarred = starred.has(meeting.id)
                  const detail = [meeting.program, formatLabel(meeting.format), placeOf(meeting)].filter(Boolean).join(' · ')
                  return (
                    <li key={meeting.id} className="-mx-3 flex items-center gap-2 rounded-2xl px-3">
                      <button
                        type="button"
                        onClick={() => onOpen(meeting)}
                        className="group flex min-h-16 min-w-0 flex-1 items-center gap-3.5 rounded-2xl py-2.5 text-left focus-visible:outline-2 focus-visible:outline-offset-2"
                        data-testid={`meeting-result-${meeting.id}`}
                      >
                        <StartTime time={meeting.time} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[0.9375rem] font-semibold leading-snug text-foreground group-hover:underline group-hover:underline-offset-4">
                            {meeting.name || 'Meeting'}
                          </span>
                          <span className="mt-0.5 block truncate text-sm leading-snug text-muted-foreground">{detail}</span>
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleStar(meeting)}
                        aria-pressed={isStarred}
                        aria-label={`Save ${meeting.name || 'this meeting'} to your meetings`}
                        className={cn(
                          'flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-[background-color,color,transform] duration-150 active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                          isStarred ? 'text-foreground' : 'text-muted-foreground hover:bg-foreground/[0.06] hover:text-foreground',
                        )}
                        data-testid={`button-star-${meeting.id}`}
                      >
                        <Star className={cn(GLYPH, isStarred && 'fill-current')} aria-hidden="true" />
                      </button>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
          {!showAll && results.length > SHOWN && (
            <RowButton onClick={() => setShowAll(true)} title={`Show all ${results.length}`} testId="button-show-all-meetings" />
          )}
        </div>
      )}

      {hasSearched && !isLoading && !error && results.length === 0 && (
        <p className="mt-2 rounded-2xl bg-foreground/[0.04] px-4 py-3 text-sm leading-snug text-foreground" data-testid="finder-empty">
          No meetings within {radiusKm} km{filters.startsSoon ? ' starting soon' : ''}. Try further out.
        </p>
      )}

      <RowButton
        onClick={() => openMeetingGuide(undefined, timeZone)}
        leading={
          <RowGlyph>
            <ExternalLink className={GLYPH} strokeWidth={1.75} aria-hidden="true" />
          </RowGlyph>
        }
        title="AA meetings"
        detail="Opens the Meeting Guide app, or its website"
        className="mt-1"
        testId="button-aa-meeting-guide"
      />
    </Section>
  )
}
