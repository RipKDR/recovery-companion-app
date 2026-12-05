import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { CircleAlert, Clock, Filter, LoaderCircle, MapPin, Navigation, RefreshCw, Search, Star, WifiOff } from 'lucide-react'
import { useRecoveryStore } from '@/store'
import { useToast } from '@/hooks/use-toast'
import { formatDistance, getCurrentLocation, requestLocationPermission, type Coordinates } from '@/lib/location'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { createMeetingCache, getCachedMeetingsFor, isCacheValid, searchMeetings } from './bmlt-client'
import { MeetingDetailDialog } from './MeetingDetailDialog'
import { DAY_NAMES, formatMeetingTime, openMeetingGuide } from './meeting-utils'
import { toMeetingRecord, toSearchCache, toSearchFilters, type MeetingRecord, type SearchFilters } from './types'

function useDebouncedValue<T>(value: T, delay = 500): T {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(timer)
  }, [value, delay])
  return debounced
}

interface MeetingFinderProps {
  onMeetingSelect?: (meeting: MeetingRecord) => void
  initialFilters?: SearchFilters
}

export function MeetingFinder({ onMeetingSelect, initialFilters }: MeetingFinderProps) {
  const [meetings, setMeetings] = useState<MeetingRecord[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [userLocation, setUserLocation] = useState<Coordinates | null>(null)
  // An id, not a snapshot, so the detail dialog shows reminder and favourite changes (the original kept a stale copy).
  const [selectedMeetingId, setSelectedMeetingId] = useState<string | null>(null)
  const [radiusKm, setRadiusKm] = useState(25)
  const [isOffline, setIsOffline] = useState(!navigator.onLine)
  const [hasSearched, setHasSearched] = useState(false)
  const debouncedRadius = useDebouncedValue(radiusKm, 500)
  const lastSearchedRadius = useRef(radiusKm)
  const { toast } = useToast()

  const apiRoot = useRecoveryStore((s) => s.bmltApiRoot)
  const apiKey = useRecoveryStore((s) => s.bmltApiKey)
  const rawCache = useRecoveryStore((s) => s.meetingCache)
  const rawFilters = useRecoveryStore((s) => s.meetingSearchFilters)
  const updateMeetingSearchFilters = useRecoveryStore((s) => s.updateMeetingSearchFilters)
  const setMeetingCache = useRecoveryStore((s) => s.setMeetingCache)
  const addFavoriteMeeting = useRecoveryStore((s) => s.addFavoriteMeeting)
  const removeFavoriteMeeting = useRecoveryStore((s) => s.removeFavoriteMeeting)
  const isFavoriteMeeting = useRecoveryStore((s) => s.isFavoriteMeeting)
  const profile = useRecoveryStore((s) => s.profile)

  const cache = useMemo(() => toSearchCache(rawCache), [rawCache])
  const selectedMeeting = meetings.find((meeting) => meeting.id === selectedMeetingId)
  const filters = useMemo(() => toSearchFilters(rawFilters), [rawFilters])
  const cachedFor = useCallback(
    (location: Coordinates, radius: number) => getCachedMeetingsFor(cache, location, radius)?.map(toMeetingRecord) ?? null,
    [cache],
  )

  useEffect(() => {
    if (initialFilters) updateMeetingSearchFilters(initialFilters)
  }, [initialFilters, updateMeetingSearchFilters])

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

  // Picks up the location silently when permission was already granted.
  useEffect(() => {
    let cancelled = false
    void (async () => {
      if (!(await requestLocationPermission()).granted) return
      const location = await getCurrentLocation()
      if (location && !cancelled) setUserLocation(location)
    })()
    return () => {
      cancelled = true
    }
  }, [])

  // After a first manual search, changing the radius re-runs the search (debounced).
  // The original compared the debounced radius with the live one, so this never fired; compare with the last searched radius.
  useEffect(() => {
    if (!hasSearched || !userLocation || !apiRoot || isOffline || debouncedRadius <= 0) return
    if (debouncedRadius === lastSearchedRadius.current) return
    lastSearchedRadius.current = debouncedRadius
    setIsLoading(true)
    searchMeetings({ apiRoot, apiKey }, userLocation, debouncedRadius, filters)
      .then((results) => {
        setMeetings(results)
        if (results.length > 0) setMeetingCache(createMeetingCache(results, userLocation, debouncedRadius))
      })
      .catch(() => {})
      .finally(() => setIsLoading(false))
  }, [debouncedRadius, userLocation, apiRoot, apiKey, filters, setMeetingCache, hasSearched, isOffline])

  // Shows still-valid cached results for the current location and radius.
  useEffect(() => {
    if (!userLocation || !isCacheValid(cache)) return
    const cached = cachedFor(userLocation, radiusKm)
    if (cached) setMeetings(cached)
  }, [userLocation, cache, radiusKm, cachedFor])

  const runSearch = useCallback(
    async (location: Coordinates | null = userLocation) => {
      if (!apiRoot) {
        setError('BMLT API not configured. Please set up your BMLT API root in Settings.')
        return
      }
      if (!location) {
        setError('Location is required to search for meetings. Please enable location access.')
        return
      }
      if (isOffline) {
        const cached = cachedFor(location, radiusKm)
        if (cached && cached.length > 0) {
          setMeetings(cached)
          toast({ title: 'Showing cached meetings', description: "You're offline. Showing previously cached results." })
        } else {
          setError("You're offline and no cached meetings are available. Please connect to the internet to search.")
        }
        return
      }
      setIsLoading(true)
      setError(null)
      try {
        const results = await searchMeetings({ apiRoot, apiKey }, location, radiusKm, filters)
        lastSearchedRadius.current = radiusKm
        setMeetings(results)
        if (results.length > 0) setMeetingCache(createMeetingCache(results, location, radiusKm))
        if (results.length === 0)
          toast({ title: 'No meetings found', description: 'Try expanding your search radius or adjusting filters.' })
        setHasSearched(true)
      } catch (searchError) {
        const message = searchError instanceof Error ? searchError.message : 'Failed to search meetings'
        setError(message)
        const cached = cachedFor(location, radiusKm)
        if (cached && cached.length > 0) {
          setMeetings(cached)
          toast({
            title: 'Showing cached meetings',
            description: 'Search failed, but showing previously cached results.',
            variant: 'default',
          })
        } else {
          toast({ title: 'Search failed', description: message, variant: 'destructive' })
        }
      } finally {
        setIsLoading(false)
      }
    },
    [apiRoot, apiKey, userLocation, radiusKm, filters, setMeetingCache, toast, isOffline, cachedFor],
  )

  const enableLocation = async () => {
    const permission = await requestLocationPermission()
    if (!permission.granted) {
      toast({
        title: 'Location permission denied',
        description: permission.error || 'Please enable location access to search for meetings.',
        variant: 'destructive',
      })
      return
    }
    const location = await getCurrentLocation()
    if (location) {
      setUserLocation(location)
      // The original searched with the stale (null) location here; pass the fresh one.
      await runSearch(location)
    } else {
      toast({
        title: 'Location unavailable',
        description: 'Could not determine your location. Please try again.',
        variant: 'destructive',
      })
    }
  }

  const toggleFavorite = (meeting: MeetingRecord) => {
    if (isFavoriteMeeting(meeting.id)) {
      removeFavoriteMeeting(meeting.id)
      toast({ title: 'Removed from favorites', description: `${meeting.name} removed from favorites` })
    } else {
      addFavoriteMeeting(meeting.id)
      toast({ title: 'Added to favorites', description: `${meeting.name} added to favorites` })
    }
  }

  const openAAMeetingGuide = () => {
    openMeetingGuide(undefined, profile?.timezone)
    toast({
      title: 'Opening AA Meeting Guide',
      description: 'If the app is not installed, you will be redirected to the website.',
    })
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Search className="h-5 w-5" />
              Find Meetings
            </CardTitle>
            {isOffline && (
              <Badge variant="secondary" className="flex items-center gap-1">
                <WifiOff className="h-3 w-3" />
                Offline
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2">
            <Button
              onClick={enableLocation}
              variant={userLocation ? 'default' : 'outline'}
              className="flex-1"
              disabled={isLoading}
            >
              <Navigation className="h-4 w-4 mr-2" />
              {userLocation ? 'Use Current Location' : 'Enable Location'}
            </Button>
            <Button onClick={() => void runSearch()} disabled={!userLocation || !apiRoot || isLoading}>
              {isLoading ? <LoaderCircle className="h-4 w-4 mr-2 animate-spin" /> : <Search className="h-4 w-4 mr-2" />}
              Search
            </Button>
          </div>

          <div className="space-y-2">
            <label htmlFor="search-radius" className="text-sm font-medium">
              Search Radius: {radiusKm} km
            </label>
            <input
              id="search-radius"
              type="range"
              min="5"
              max="100"
              step="5"
              value={radiusKm}
              onChange={(event) => setRadiusKm(Number(event.target.value))}
              className="w-full"
              aria-label={`Search radius: ${radiusKm} kilometers`}
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => updateMeetingSearchFilters({ program: filters.program === 'NA' ? 'both' : 'NA' })}
            >
              <Filter className="h-3 w-3 mr-1" />
              {filters.program === 'both' ? 'NA & AA' : 'NA Only'}
            </Button>
            <Button variant="outline" size="sm" onClick={() => updateMeetingSearchFilters({ startsSoon: !filters.startsSoon })}>
              {filters.startsSoon ? '✓ Starts Soon' : 'Starts Soon'}
            </Button>
          </div>

          <Button variant="outline" onClick={openAAMeetingGuide} className="w-full">
            <MapPin className="h-4 w-4 mr-2" />
            Open AA Meeting Guide
          </Button>
        </CardContent>
      </Card>

      {error && (
        <Alert variant="destructive">
          <CircleAlert className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {isLoading && (
        <div className="space-y-2">
          {[1, 2, 3].map((key) => (
            <Card key={key}>
              <CardContent className="p-4">
                <Skeleton className="h-4 w-3/4 mb-2" />
                <Skeleton className="h-3 w-1/2" />
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {!isLoading && meetings.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              Found {meetings.length} meeting{meetings.length !== 1 ? 's' : ''}
            </p>
            <Button variant="ghost" size="sm" onClick={() => void runSearch()} disabled={isLoading}>
              <RefreshCw className="h-4 w-4 mr-1" />
              Refresh
            </Button>
          </div>
          {meetings.map((meeting) => {
            const location = typeof meeting.location === 'string' ? undefined : meeting.location
            const isFavorite = isFavoriteMeeting(meeting.id)
            return (
              <Card
                key={meeting.id}
                className="cursor-pointer hover:bg-accent transition-colors"
                role="button"
                tabIndex={0}
                onClick={() => {
                  setSelectedMeetingId(meeting.id)
                  onMeetingSelect?.(meeting)
                }}
                onKeyDown={(event) => {
                  if (event.target !== event.currentTarget || (event.key !== 'Enter' && event.key !== ' ')) return
                  event.preventDefault()
                  setSelectedMeetingId(meeting.id)
                  onMeetingSelect?.(meeting)
                }}
              >
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <Badge variant="outline">{meeting.program}</Badge>
                        <Badge variant={meeting.format === 'online' ? 'secondary' : 'default'}>{meeting.format}</Badge>
                        <CardTitle className="text-base">{meeting.name}</CardTitle>
                      </div>
                      <div className="space-y-1 text-sm text-muted-foreground">
                        <div className="flex items-center gap-2">
                          <Clock className="h-3 w-3" />
                          {DAY_NAMES[meeting.dayOfWeek]} at {formatMeetingTime(meeting)}
                        </div>
                        {location && (
                          <div className="flex items-center gap-2">
                            <MapPin className="h-3 w-3" />
                            {location.city}, {location.state || location.country}
                            {!!meeting.distanceKm && <span className="ml-1">• {formatDistance(meeting.distanceKm)}</span>}
                          </div>
                        )}
                        {meeting.onlineDetails && (
                          <div className="text-xs text-muted-foreground">Online meeting available</div>
                        )}
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      aria-label={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
                      onClick={(event) => {
                        event.stopPropagation()
                        toggleFavorite(meeting)
                      }}
                    >
                      <Star className={`h-4 w-4 ${isFavorite ? 'fill-yellow-400 text-yellow-400' : ''}`} />
                    </Button>
                  </div>
                </CardHeader>
              </Card>
            )
          })}
        </div>
      )}

      {!isLoading && !error && meetings.length === 0 && userLocation && apiRoot && (
        <Alert>
          <CircleAlert className="h-4 w-4" />
          <AlertDescription>No meetings found. Try expanding your search radius or adjusting filters.</AlertDescription>
        </Alert>
      )}

      {selectedMeeting && (
        <MeetingDetailDialog
          meeting={selectedMeeting}
          open={!!selectedMeeting}
          onOpenChange={(open) => {
            if (!open) setSelectedMeetingId(null)
          }}
        />
      )}
    </div>
  )
}
