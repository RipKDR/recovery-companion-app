// Talking to the mailbox. No store imports: the store itself closes mailboxes on "delete everything".
import { API_BASE, WEB_ORIGIN } from '@/lib/api-base'
import { base64UrlToBytes, bytesToBase64Url, deriveLinkId } from '@/lib/sponsor-link/format'
import type { VoiceLink } from '@/store/types'
import { MAX_AUDIO_BYTES, MAX_NOTE_BYTES, buildLeaveUrl, deriveWriteToken, hashToken, sealNote, type PlainNote } from './format'

export type SendResult = 'sent' | 'gone' | 'full' | 'too-big' | 'busy' | 'offline' | 'server'

type Mailbox = Pick<VoiceLink, 'id' | 'readToken'>

function call(id: string, token: string, method: string, note?: string, body?: BodyInit) {
  const query = `id=${encodeURIComponent(id)}${note ? `&note=${encodeURIComponent(note)}` : ''}`
  return fetch(`${API_BASE}/api/voice-link?${query}`, {
    method,
    headers: { Authorization: `Bearer ${token}`, ...(body ? { 'Content-Type': 'application/octet-stream' } : {}) },
    body,
    cache: 'no-store',
  })
}

export function voiceLinkUrl(link: Pick<VoiceLink, 'id' | 'key'>): string {
  return buildLeaveUrl(WEB_ORIGIN, link.id, link.key)
}

/** Makes the keys on this phone and opens the mailbox. Null when the server could not be reached or said no. */
export async function createVoiceLink(contactId: string, name: string): Promise<VoiceLink | null> {
  const token = crypto.getRandomValues(new Uint8Array(32))
  const key = crypto.getRandomValues(new Uint8Array(32))
  const link: VoiceLink = {
    id: await deriveLinkId(token),
    contactId,
    name,
    key: bytesToBase64Url(key),
    readToken: bytesToBase64Url(token),
    createdAtISO: new Date().toISOString(),
  }
  try {
    const res = await call(link.id, link.readToken, 'POST', undefined, await hashToken(await deriveWriteToken(key)))
    return res.status === 204 ? link : null
  } catch {
    return null
  }
}

/** True once the server has confirmed the mailbox is closed. An HTML fallback or a missing route is not proof. */
export async function closeMailbox(link: Mailbox): Promise<boolean> {
  try {
    return (await call(link.id, link.readToken, 'DELETE')).status === 204
  } catch {
    return false
  }
}

/** Give remote closure a short chance before a local wipe, without keeping the member's data waiting. */
export async function closeMailboxesBeforeWipe(links: readonly Mailbox[]): Promise<boolean> {
  if (!links.length) return true
  let timer: ReturnType<typeof setTimeout> | undefined
  const deadline = new Promise<false>((resolve) => {
    timer = setTimeout(() => resolve(false), 2000)
  })
  try {
    return await Promise.race([
      Promise.all(links.map((link) => closeMailbox(link))).then((closed) => closed.every(Boolean)),
      deadline,
    ])
  } finally {
    if (timer !== undefined) clearTimeout(timer)
  }
}

export async function listNotes(link: Mailbox): Promise<string[] | null> {
  try {
    const res = await call(link.id, link.readToken, 'GET')
    if (res.status !== 200) return null
    const body: unknown = await res.json()
    const notes = typeof body === 'object' && body !== null && 'notes' in body ? body.notes : null
    return Array.isArray(notes) ? notes.filter((name): name is string => typeof name === 'string' && /^[A-Za-z0-9_-]{22}$/.test(name)) : null
  } catch {
    return null
  }
}

/** 'missing' when the mailbox no longer has it, null when it could not be asked. */
export async function fetchNote(link: Mailbox, name: string): Promise<Uint8Array | 'missing' | null> {
  try {
    const res = await call(link.id, link.readToken, 'GET', name)
    if (res.status === 404) return 'missing'
    if (res.status !== 200 || Number(res.headers.get('content-length') ?? 0) > MAX_NOTE_BYTES) return null
    return new Uint8Array(await res.arrayBuffer())
  } catch {
    return null
  }
}

export async function deleteNote(link: Mailbox, name: string): Promise<boolean> {
  try {
    return (await call(link.id, link.readToken, 'DELETE', name)).status === 204
  } catch {
    return false
  }
}

/** From the link page: seals the recording to the key in the link and leaves it. */
export async function sendNote(target: { id: string; key: string }, recording: Blob, duration: number, look?: PlainNote['look']): Promise<SendResult> {
  if (recording.size > MAX_AUDIO_BYTES) return 'too-big'
  const key = base64UrlToBytes(target.key)
  if (!key || key.length !== 32) return 'gone'
  try {
    const audio = new Uint8Array(await recording.arrayBuffer())
    const sealed = await sealNote(key, target.id, { audio, type: recording.type, duration, look })
    const res = await call(target.id, await deriveWriteToken(key), 'PUT', undefined, sealed)
    if (res.status === 204) return 'sent'
    if (res.status === 401 || res.status === 403 || res.status === 404) return 'gone'
    if (res.status === 409) return 'full'
    if (res.status === 413) return 'too-big'
    if (res.status === 429) return 'busy'
    return 'server'
  } catch {
    return navigator.onLine ? 'server' : 'offline'
  }
}
