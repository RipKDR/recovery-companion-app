import { useCallback, useEffect, useMemo, useState } from 'react'
import { CircleAlert, ExternalLink, LoaderCircle, Map as MapIcon, Navigation, Settings2, Star, WifiOff } from 'lucide-react'
import { useRecoveryStore } from '@/store'
import { useLocalClock } from '@/hooks/use-local-clock'
import { haptics } from '@/lib/haptics'
import { formatDistance, locateForSearch, type Coordinates } from '@/lib/location'
import { cn } from '@/lib/utils'
import { RowAnchor, RowButton, RowGlyph, RowLink, Section } from '@/components/ui/section'
import { Choice, Submit } from '@/components/home/check-in-kit'
import { applyFilters, createMeetingCache, latestMeetingCache, meetingCacheAge, searchMeetings, withSavedChoices } from './bmlt-client'
import { AA_FINDER_URL, NA_AUSTRALIA_MEETINGS, dayLabel, formatLabel, nextOccurrence } from './meeting-utils'
import { StartTime } from './StartTime'
import { toSearchCache, toSearchFilters, type MeetingRecord, type SearchFilters } from './types'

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

function placeOf(meeting: MeetingRecord): string {
  if (meeting.format === 'online') return ''
  if (meeting.distanceKm) return formatDistance(meeting.distanceKm)
  return typeof meeting.location === 'string' ? meeting.location : meeting.location?.city || ''
}

function searchErrorMessage(error: unknown): string {
  if (error instanceof Error && /unusable meeting data|invalid bmlt meeting data/i.test(error.message)) return 'The meeting list sent unusable data.'
  if (error instanceof Error && /authentication|401|403|api key/i.test(error.message)) return 'The meeting list refused the search. Check its key in Settings.'
  if (error instanceof Error && /HTTPS meeting list/i.test(error.message)) return error.message
  return "Couldn't refresh the meeting list."
}

interface MeetingFinderProps {
  onOpen: (meeting: MeetingRecord) => void
  savedCount?: number
}

/**
 * Meetings from the last search show offline with the time they were checked. Location is requested once, only
 * when the member taps, and sent only to their meeting list. Nothing here searches in the background.
 */
export function MeetingFinder({ onOpen, savedCount = 0 }: MeetingFinderProps) {
  const [empty, setEmpty] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [locating, setLocating] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [userLocation, setUserLocation] = useState<Coordinates | null>(null)
  const [radiusKm, setRadiusKm] = useState(DEFAULT_RADIUS)
  const [isOffline, setIsOffline] = useState(!navigator.onLine)
  const [hasSearched, setHasSearched] = useState(false)
  const [showAll, setShowAll] = useState(false)
  const now = useLocalClock()

  const apiRoot = useRecoveryStore((s) => s.bmltApiRoot)
  const apiKey = useRecoveryStore((s) => s.bmltApiKey)
  const rawCache = useRecoveryStore((s) => s.meetingCache)
  const rawFilters = useRecoveryStore((s) => s.meetingSearchFilters)
  const updateMeetingSearchFilters = useRecoveryStore((s) => s.updateMeetingSearchFilters)
  const setMeetingCache = useRecoveryStore((s) => s.setMeetingCache)
  const addFavoriteMeeting = useRecoveryStore((s) => s.addFavoriteMeeting)
  const removeFavoriteMeeting = useRecoveryStore((s) => s.removeFavoriteMeeting)

  const cache = useMemo(() => toSearchCache(rawCache), [rawCache])
  const filters = useMemo(() => toSearchFilters(rawFilters), [rawFilters])
  const stored = useMemo(() => latestMeetingCache(cache), [cache])
  const cachedResults = useMemo(() => applyFilters(stored, filters, now), [stored, filters, now])
  const results = useMemo(() => (empty ? [] : cachedResults), [empty, cachedResults])
  const filteredEmpty = !empty && !isLoading && !error && stored.length > 0 && cachedResults.length === 0
  const cacheAge = meetingCacheAge(cache, now)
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

  const hasCache = useCallback(() => latestMeetingCache(toSearchCache(useRecoveryStore.getState().meetingCache)).length > 0, [])

  const runSearch = useCallback(
    async (location: Coordinates, radius: number, searchFilters: SearchFilters) => {
      if (!apiRoot) return
      setError(null)
      setEmpty(false)
      setShowAll(false)
      if (isOffline) {
        setError(
          hasCache()
            ? "You're offline. Showing your last saved results; check before you travel."
            : "You're offline, and there are no earlier results saved on this phone. Use your saved meetings or text lookup below.",
        )
        return
      }
      setIsLoading(true)
      try {
        // Save every result. "Starting soon" only narrows what is shown, so turning it off brings the rest back.
        const found = await searchMeetings({ apiRoot, apiKey }, location, radius, { ...searchFilters, startsSoon: false })
        setHasSearched(true)
        if (found.length > 0) {
          const merged = withSavedChoices(found, useRecoveryStore.getState().meetingCache?.meetings)
          setMeetingCache(createMeetingCache(merged, location, radius))
        } else {
          setEmpty(true)
        }
      } catch (caught) {
        setError(
          `${searchErrorMessage(caught)} ${
            hasCache()
              ? 'Showing your last saved results; check before you travel.'
              : 'Try again, check the meeting list in Settings, or use your saved meetings and text lookup below.'
          }`,
        )
      } finally {
        setIsLoading(false)
      }
    },
    [apiRoot, apiKey, isOffline, hasCache, setMeetingCache],
  )

  const searchNearMe = async () => {
    haptics.light()
    setError(null)
    if (isOffline) {
      setError(
        hasCache()
          ? "You're offline. Showing your last saved results; check before you travel."
          : "You're offline, and there are no earlier results saved on this phone. Use your saved meetings or text lookup below.",
      )
      return
    }
    setLocating(true)
    const found = await locateForSearch()
    setLocating(false)
    if (!found.coordinates) {
      setError(
        found.reason === 'denied'
          ? 'Location was not shared. Your saved meetings and text lookup below still work.'
          : found.reason === 'unsupported'
            ? "This browser can't share location. Use your saved meetings or text lookup below."
            : "Couldn't find where you are. Try again, or use your saved meetings or text lookup below.",
      )
      return
    }
    setUserLocation(found.coordinates)
    await runSearch(found.coordinates, radiusKm, filters)
  }

  const chooseRadius = (radius: number) => {
    setRadiusKm(radius)
    setEmpty(false)
    if (userLocation && hasSearched) void runSearch(userLocation, radius, filters)
  }

  const toggleStartsSoon = () => {
    updateMeetingSearchFilters({ startsSoon: !filters.startsSoon })
    setEmpty(false)
    setError(null)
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

  const noLocationLinks = (
    <div className="mt-2">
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
        leading={<RowGlyph><Navigation className={GLYPH} strokeWidth={1.75} aria-hidden="true" /></RowGlyph>}
        title="Text for meetings"
        detail="Postcode and state. No location needed."
        testId="button-finder-text"
      />
    </div>
  )

  return (
    <Section id="meetings-find" label="Find a meeting" meta={meta} className="scroll-mt-6" testId="meetings-find">
      {!apiRoot ? (
        <>
          <RowAnchor
            href={NA_AUSTRALIA_MEETINGS.url}
            external
            leading={<RowGlyph><MapIcon className={GLYPH} strokeWidth={1.75} aria-hidden="true" /></RowGlyph>}
            title={NA_AUSTRALIA_MEETINGS.title}
            detail={NA_AUSTRALIA_MEETINGS.detail}
            testId="link-finder-na-map"
          />
          <RowLink
            href="/settings?section=meeting-search"
            leading={<RowGlyph><Settings2 className={GLYPH} strokeWidth={1.75} aria-hidden="true" /></RowGlyph>}
            title="Set up meeting search"
            detail="Add your region's meeting list in Settings"
            testId="button-setup-meeting-search"
          />
          {noLocationLinks}
        </>
      ) : !userLocation ? (
        <>
          <RowButton
            onClick={() => void searchNearMe()}
            disabled={locating || isLoading}
            leading={<RowGlyph strong><Navigation className={GLYPH} aria-hidden="true" /></RowGlyph>}
            title={locating ? 'Finding where you are' : 'Search meetings near me'}
            detail={locating ? 'Your phone may ask for permission' : 'Asks for location only when you tap. Sent only to your meeting list.'}
            testId="button-use-location"
          />
          <div className="flex flex-wrap gap-2 py-2">
            <Choice shape="chip" pressed={!!filters.startsSoon} onPress={toggleStartsSoon} testId="filter-starts-soon">
              Starting soon
            </Choice>
          </div>
          {noLocationLinks}
        </>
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
                <LoaderCircle className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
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

      {isOffline && !isLoading && stored.length === 0 && !error && (
        <p className="mt-2 rounded-2xl bg-foreground/[0.04] px-4 py-3 text-sm leading-snug text-foreground" role="status" data-testid="finder-offline-empty">
          Offline. No earlier results are saved on this phone. Your saved meetings and text lookup still work.
        </p>
      )}

      {isOffline && userLocation && !isLoading && noLocationLinks}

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

      {results.length > 0 && cacheAge && (
        <p className="mt-2 px-1 text-[0.8125rem] leading-snug text-muted-foreground" role="status" data-testid="meeting-cache-age">
          {isOffline ? 'Offline. ' : ''}{cacheAge}. Check times before you travel.
        </p>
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

      {(empty || filteredEmpty) && !isLoading && !error && (
        <p className="mt-2 rounded-2xl bg-foreground/[0.04] px-4 py-3 text-sm leading-snug text-foreground" data-testid="finder-empty">
          No meetings found within {radiusKm} km{filters.startsSoon ? ' starting soon' : ''}. Try a wider radius or your saved meetings below.
        </p>
      )}

      <RowAnchor
        href={AA_FINDER_URL}
        external
        leading={<RowGlyph><ExternalLink className={GLYPH} strokeWidth={1.75} aria-hidden="true" /></RowGlyph>}
        title="AA meeting finder"
        detail="Opens aa.org in your browser"
        testId="button-aa-meeting-guide"
      />
    </Section>
  )
}