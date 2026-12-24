// Consent to send anything to the AI service, asked once before the first message and withdrawable from "What gets
// sent". Kept on this phone only. Bump the version when what is sent changes, so members are asked again.
const CONSENT_KEY = 'ai-sponsor-consent-v2'
const OLD_CONSENT_KEY = 'ai-sponsor-consent-v1'

// Holds a withdrawal for this session even if the phone refuses to update storage.
let withdrawn = false

export function hasAIConsent(): boolean {
  try {
    return !withdrawn && localStorage.getItem(CONSENT_KEY) === 'granted'
  } catch {
    return false
  }
}

/** False when the phone could not save the choice. */
export function grantAIConsent(): boolean {
  try {
    localStorage.setItem(CONSENT_KEY, 'granted')
    withdrawn = false
    return true
  } catch {
    return false
  }
}

export function withdrawAIConsent(): void {
  withdrawn = true
  try {
    localStorage.removeItem(CONSENT_KEY)
    localStorage.removeItem(OLD_CONSENT_KEY)
  } catch {
    // Storage blocked: `withdrawn` still stops sending until the app is closed.
  }
}
