export interface Coordinates {
  lat: number
  lng: number
}

export interface LocationPermissionResult {
  granted: boolean
  error?: string
}

export async function requestLocationPermission(): Promise<LocationPermissionResult> {
  if (!navigator.geolocation) return { granted: false, error: 'Geolocation is not supported by your browser' }
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      () => resolve({ granted: true }),
      (error) => {
        let message: string
        switch (error.code) {
          case error.PERMISSION_DENIED:
            message = 'Location permission denied. Please enable location access in your browser settings.'
            break
          case error.POSITION_UNAVAILABLE:
            message = 'Location information is unavailable.'
            break
          case error.TIMEOUT:
            message = 'Location request timed out.'
            break
          default:
            message = 'An unknown error occurred while requesting location.'
            break
        }
        resolve({ granted: false, error: message })
      },
      { timeout: 10000, maximumAge: 60000 },
    )
  })
}

export async function getCurrentLocation(): Promise<Coordinates | null> {
  if (!navigator.geolocation) return null
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (position) => resolve({ lat: position.coords.latitude, lng: position.coords.longitude }),
      () => resolve(null),
      { timeout: 10000, maximumAge: 60000, enableHighAccuracy: false },
    )
  })
}

function toRadians(degrees: number): number {
  return degrees * (Math.PI / 180)
}

/** Haversine distance in km, rounded to 0.1. */
export function calculateDistance(from: Coordinates, to: Coordinates): number {
  const deltaLat = toRadians(to.lat - from.lat)
  const deltaLng = toRadians(to.lng - from.lng)
  const a =
    Math.sin(deltaLat / 2) * Math.sin(deltaLat / 2) +
    Math.cos(toRadians(from.lat)) * Math.cos(toRadians(to.lat)) * Math.sin(deltaLng / 2) * Math.sin(deltaLng / 2)
  const distance = 6371 * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)))
  return Math.round(distance * 10) / 10
}

export function formatDistance(km: number): string {
  return km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1)} km`
}
