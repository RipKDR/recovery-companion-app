// Shared by the phone, the link page and the server function, so it imports nothing but the sponsor link's helpers.
import { ID_PATTERN, KEY_PATTERN, base64UrlToBytes, bytesToBase64Url, bytesToBuffer } from '../sponsor-link/format.ts'

export const LINK_VERSION = '1'
export const NOTE_FORMAT_VERSION = 1
export const MAX_NOTE_BYTES = 2_621_440
export const MAX_WAITING = 5
export const NOTE_TTL_MS = 30 * 24 * 60 * 60_000
export const NOTE_NAME_PATTERN = /^[A-Za-z0-9_-]{22}$/
/** The link page stops a recording here. */
export const LINK_PAGE_SECONDS = 120
export const MAX_SECONDS = 600
/** Padding hides the exact length of what was said. */
const PAD = 16_384
/** Format byte, IV and authentication tag. */
const OVERHEAD = 1 + 12 + 16
/** The biggest recording that still fits under MAX_NOTE_BYTES once framed, padded and sealed. */
export const MAX_AUDIO_BYTES = Math.floor((MAX_NOTE_BYTES - OVERHEAD) / PAD) * PAD - 1024
export const MIN_NOTE_BYTES = OVERHEAD + PAD

export interface PlainNote {
  audio: Uint8Array
  type: string
  /** Seconds. */
  duration: number
  /** Names of the parts they picked to look like themselves. Written by someone else: only known names may be used. */
  look?: Record<string, string>
}

/** What a header may take of the room MAX_AUDIO_BYTES leaves for it. */
const MAX_HEADER = 1000
const LOOK_WORD = /^[a-zA-Z]{1,16}$/

/** Short plain words only, and not many. Which of them mean anything is for the phone that draws it. */
function lookWords(value: unknown): Record<string, string> | undefined {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return undefined
  const words = Object.entries(value).filter((entry): entry is [string, string] => LOOK_WORD.test(entry[0]) && typeof entry[1] === 'string' && LOOK_WORD.test(entry[1]))
  return words.length > 0 ? Object.fromEntries(words.slice(0, 40)) : undefined
}

export function boxPath(id: string): string {
  return `voice-link/${id}/box.json`
}

export function notePath(id: string, name: string): string {
  if (!ID_PATTERN.test(id) || !NOTE_NAME_PATTERN.test(name)) throw new Error('Bad note path')
  return `voice-link/${id}/${name}.bin`
}

export function buildLeaveUrl(origin: string, id: string, key: string): string {
  return `${origin}/leave#${LINK_VERSION}.${id}.${key}`
}

export function parseLeaveFragment(hash: string): { id: string; key: string } | null {
  const [version, id, key, ...rest] = (hash.startsWith('#') ? hash.slice(1) : hash).split('.')
  if (rest.length || version !== LINK_VERSION || !id || !key) return null
  return ID_PATTERN.test(id) && KEY_PATTERN.test(key) ? { id, key } : null
}

/**
 * What lets a link holder add a note. Derived from the key so the link need not carry it, and one-way: it cannot be
 * turned into the read token, which never leaves the member's phone except to collect.
 */
export async function deriveWriteToken(key: Uint8Array): Promise<string> {
  const hmac = await crypto.subtle.importKey('raw', bytesToBuffer(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  return bytesToBase64Url(new Uint8Array(await crypto.subtle.sign('HMAC', hmac, new TextEncoder().encode('write'))))
}

/** All the server keeps of a write token. */
export async function hashToken(token: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token))
  return bytesToBase64Url(new Uint8Array(digest))
}

const AUDIO_TYPE = /^audio\/[a-z0-9.+-]{1,40}(; ?codecs="?[a-z0-9., +-]{1,60}"?)?$/i

export function isAudioType(type: unknown): type is string {
  return typeof type === 'string' && AUDIO_TYPE.test(type)
}

async function aesKey(key: Uint8Array, use: 'encrypt' | 'decrypt') {
  return crypto.subtle.importKey('raw', bytesToBuffer(key), 'AES-GCM', false, [use])
}

/** [format][iv][AES-GCM of: header length, header JSON, audio, zero padding]. The mailbox id is authenticated too. */
export async function sealNote(key: Uint8Array, id: string, note: PlainNote): Promise<Uint8Array<ArrayBuffer>> {
  const about = { type: note.type, duration: note.duration, size: note.audio.length }
  const encode = (value: object) => new TextEncoder().encode(JSON.stringify(value))
  // Older apps read the first three and pass over the look. The voice matters more, so a look that will not fit is left out.
  const withLook = encode({ ...about, look: note.look })
  const header = withLook.length <= MAX_HEADER ? withLook : encode(about)
  const plain = new Uint8Array(Math.ceil((2 + header.length + note.audio.length) / PAD) * PAD)
  new DataView(plain.buffer).setUint16(0, header.length)
  plain.set(header, 2)
  plain.set(note.audio, 2 + header.length)
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const sealed = new Uint8Array(await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv, additionalData: new TextEncoder().encode(id) },
    await aesKey(key, 'encrypt'),
    plain,
  ))
  const out = new Uint8Array(1 + iv.length + sealed.length)
  out[0] = NOTE_FORMAT_VERSION
  out.set(iv, 1)
  out.set(sealed, 13)
  return out
}

/** Null for anything that does not open or is not a recording. What is inside was written by someone else: check it all. */
export async function openNote(key: Uint8Array, id: string, bytes: Uint8Array): Promise<PlainNote | null> {
  if (bytes.length < OVERHEAD || bytes.length > MAX_NOTE_BYTES || bytes[0] !== NOTE_FORMAT_VERSION) return null
  try {
    const plain = new Uint8Array(await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: bytesToBuffer(bytes.subarray(1, 13)), additionalData: new TextEncoder().encode(id) },
      await aesKey(key, 'decrypt'),
      bytesToBuffer(bytes.subarray(13)),
    ))
    const headerLength = new DataView(plain.buffer).getUint16(0)
    const header: unknown = JSON.parse(new TextDecoder().decode(plain.subarray(2, 2 + headerLength)))
    if (typeof header !== 'object' || header === null) return null
    const { type, duration, size, look: sent } = header as Record<string, unknown>
    if (!isAudioType(type)) return null
    if (typeof duration !== 'number' || !(duration > 0 && duration <= MAX_SECONDS)) return null
    if (typeof size !== 'number' || !Number.isInteger(size) || size <= 0 || 2 + headerLength + size > plain.length) return null
    const look = lookWords(sent)
    return { audio: plain.slice(2 + headerLength, 2 + headerLength + size), type, duration, ...(look && { look }) }
  } catch {
    return null
  }
}

/** A 32 byte value as it travels, or null. */
export function readSecret(text: string): Uint8Array | null {
  if (!KEY_PATTERN.test(text)) return null
  const bytes = base64UrlToBytes(text)
  return bytes?.length === 32 ? bytes : null
}
