import { API_BASE } from '@/lib/api-base'
import { hasAIConsent } from './consent'

const CHAT_URL = API_BASE + '/api/ai-sponsor/chat'

export type PromptType = 'chat' | 'digest' | 'pattern-detection' | 'meeting-prep'

function readResponseField(json: unknown): string | undefined {
  if (typeof json === 'object' && json !== null && 'response' in json && typeof json.response === 'string') {
    return json.response
  }
  return undefined
}

/**
 * POSTs to the AI sponsor endpoint and returns `.response` ('' when missing). Throws without consent, offline or on a
 * non-OK status. `message` is the only member text that can be sent: it must be exactly what the member typed or was
 * shown. Do not add context or history fields here.
 */
export async function postChat(message: string, promptType: PromptType): Promise<string> {
  if (!hasAIConsent() || !navigator.onLine) throw new Error('Not sent')
  const res = await fetch(CHAT_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    body: JSON.stringify({ message, conversationHistory: [], promptType }),
  })
  if (!res.ok) throw new Error('Request failed')
  const json: unknown = await res.json()
  return readResponseField(json) || ''
}
