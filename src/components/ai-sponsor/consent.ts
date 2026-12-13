// Consent to send anything to the AI service, asked once before the first message and withdrawable from "What it can
// see". Kept on this phone only.
const CONSENT_KEY = 'ai-sponsor-consent-v1'

export function hasAIConsent(): boolean {
  try {
    return localStorage.getItem(CONSENT_KEY) === 'granted'
  } catch {
    return false
  }
}

export function grantAIConsent(): void {
  localStorage.setItem(CONSENT_KEY, 'granted')
}

export function withdrawAIConsent(): void {
  localStorage.removeItem(CONSENT_KEY)
}
