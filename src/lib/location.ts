export interface Coordinates {
  lat: number
  lng: number
}

export type LocationReason = 'denied' | 'unavailable' | 'timeout' | 'unsupported'

export interface LocationSearchResult {
  coordinates: Coordinates | null
  reason: LocationReason | null
}

/** One request, only after a tap. Never request location in the background; never save the exact fix. */
export function locateForSearch(): Promise<LocationSearchResult> {
  if (!navigator.geolocation) return Promise.resolve({ coordinates: null, reason: 'unsupported' })
  return new Promise((resolve) => {
    try {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude: lat, longitude: lng, accuracy } = position.coords
          if (Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 && (!Number.isFinite(accuracy) || accuracy <= 100000)) {
            resolve({ coordinates: { lat, lng }, reason: null })
          } else {
            resolve({ coordinates: null, reason: 'unavailable' })
          }
        },
        (error) => resolve({ coordinates: null, reason: error.code === error.PERMISSION_DENIED ? 'denied' : error.code === error.TIMEOUT ? 'timeout' : 'unavailable' }),
        { timeout: 8000, maximumAge: 60_000, enableHighAccuracy: false },
      )
    } catch {
      resolve({ coordinates: null, reason: 'unsupported' })
    }
  })
}

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180
}

/** Haversine distance in km, rounded to 0.1. */
export function calculateDistance(from: Coordinates, to: Coordinates): number {
  const deltaLat = toRadians(to.lat - from.lat)
  const deltaLng = toRadians(to.lng - from.lng)
  const a =
    Math.sin(deltaLat / 2) ** 2 + Math.cos(toRadians(from.lat)) * Math.cos(toRadians(to.lat)) * Math.sin(deltaLng / 2) ** 2
  return Math.round(6371 * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))) * 10) / 10
}

export function formatDistance(km: number): string {
  return km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1)} km`
}
