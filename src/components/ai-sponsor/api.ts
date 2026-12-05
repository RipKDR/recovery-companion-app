import { Capacitor } from '@capacitor/core'
import { regionFromTimezone } from '@/components/safety-plan/crisis-resources'
// Relative /api URLs do not resolve inside the native (Capacitor) shell, so native builds use the deployed API.
const API_BASE =
  import.meta.env.VITE_API_BASE ?? (Capacitor.isNativePlatform() ? 'https://recovery-companion-app-omega.vercel.app' : '')
const CHAT_URL = API_BASE + '/api/ai-sponsor/chat'

export type PromptType = 'chat' | 'digest' | 'pattern-detection' | 'meeting-prep'

export interface ChatRequestBody {
  message: string
  conversationHistory: unknown[]
  userContext?: unknown
  contextWindow?: unknown
  promptType: PromptType
}

function readResponseField(json: unknown): string | undefined {
  if (typeof json === 'object' && json !== null && 'response' in json && typeof json.response === 'string') {
    return json.response
  }
  return undefined
}

/**
 * POSTs to the AI sponsor endpoint and returns `.response` ('' when missing).
 * On a non-OK status it throws with the server's `.response` text, or `fallbackError`.
 */
export async function postChat(body: ChatRequestBody, fallbackError: string): Promise<string> {
  const res = await fetch(CHAT_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    // Region picks the crisis numbers the AI may share (same rule as the Emergency screen).
    body: JSON.stringify({ ...body, region: regionFromTimezone(Intl.DateTimeFormat().resolvedOptions().timeZone) }),
  })
  if (!res.ok) {
    const errorJson: unknown = await res.json().catch(() => ({}))
    throw new Error(readResponseField(errorJson) || fallbackError)
  }
  const json: unknown = await res.json()
  return readResponseField(json) || ''
}
