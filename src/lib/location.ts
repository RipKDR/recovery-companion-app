export interface Coordinates {
  lat: number
  lng: number
}

export type LocationReason = 'denied' | 'unavailable' | 'timeout' | 'unsupported'

export interface LocationSearchResult {
  coordinates: Coordinates | null
  reason: LocationReason | null
}

/**
 * Only after a tap. Never request location in the background; never save or send the exact fix: it is
 * rounded here, before anything else sees it.
 * An Android phone with no recent position may never answer the low-power request, so ask once more, precisely. Not once
 * the member has moved on: that would start the GPS for nothing.
 */
export async function locateForSearch(signal: AbortSignal): Promise<LocationSearchResult> {
  const quick = await askPosition({ timeout: 8000, maximumAge: 60_000, enableHighAccuracy: false })
  if (signal.aborted || (quick.reason !== 'timeout' && quick.reason !== 'unavailable')) return quick
  return askPosition({ timeout: 20_000, maximumAge: 60_000, enableHighAccuracy: true })
}

function askPosition(options: PositionOptions): Promise<LocationSearchResult> {
  if (!navigator.geolocation) return Promise.resolve({ coordinates: null, reason: 'unsupported' })
  return new Promise((resolve) => {
    try {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude: lat, longitude: lng, accuracy } = position.coords
          if (Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 && (!Number.isFinite(accuracy) || accuracy <= 100000)) {
            resolve({ coordinates: coarse({ lat, lng }), reason: null })
          } else {
            resolve({ coordinates: null, reason: 'unavailable' })
          }
        },
        (error) => resolve({ coordinates: null, reason: error.code === error.PERMISSION_DENIED ? 'denied' : error.code === error.TIMEOUT ? 'timeout' : 'unavailable' }),
        options,
      )
    } catch {
      resolve({ coordinates: null, reason: 'unsupported' })
    }
  })
}

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180
}

/**
 * To about a kilometre: the only form in which the member's position may be saved or sent, on its own or inside a distance.
 * Distances from an exact fix to a few meetings give that fix back to within metres.
 */
export function coarse({ lat, lng }: Coordinates): Coordinates {
  return { lat: Math.round(lat * 100) / 100, lng: Math.round(lng * 100) / 100 }
}

/** Haversine distance in whole km, and at least 1: the point it is measured from is only known that well. */
export function calculateDistance(from: Coordinates, to: Coordinates): number {
  const deltaLat = toRadians(to.lat - from.lat)
  const deltaLng = toRadians(to.lng - from.lng)
  const a =
    Math.sin(deltaLat / 2) ** 2 + Math.cos(toRadians(from.lat)) * Math.cos(toRadians(to.lat)) * Math.sin(deltaLng / 2) ** 2
  return Math.max(1, Math.round(6371 * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)))))
}

export function formatDistance(km: number): string {
  return `${Math.max(1, Math.round(km))} km`
}
