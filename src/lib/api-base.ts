import { Capacitor } from '@capacitor/core'

const DEPLOYED_ORIGIN = 'https://recovery-companion-app-omega.vercel.app'

/** Empty on the web build so /api stays same-origin. Native shell cannot use relative URLs. */
export const API_BASE =
  import.meta.env?.VITE_API_BASE ?? (Capacitor.isNativePlatform() ? DEPLOYED_ORIGIN : '')

/** Origin baked into the QR. The Android app origin is https://localhost, which a sponsor's phone cannot open. */
export const WEB_ORIGIN =
  API_BASE || (typeof window !== 'undefined' ? window.location.origin : DEPLOYED_ORIGIN)
