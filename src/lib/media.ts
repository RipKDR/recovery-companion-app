import { clear, createStore, del, get, set, type UseStore } from 'idb-keyval'

/**
 * Recordings and cover pictures, kept beside the main record rather than in it: that record is written whole on every
 * keystroke, and a few voice notes would make typing slow. Bytes, not Blobs, because older iOS web views lose Blobs.
 */
interface StoredMedia {
  type: string
  bytes: ArrayBuffer
}

/** One item inside an encrypted backup. */
export interface MediaBackup {
  type: string
  /** Base64. */
  data: string
}

const MEDIA_TYPE = /^(audio\/[\w.+-]+|video\/webm|image\/(jpeg|png|webp))(;.*)?$/

export function isMediaType(type: string): boolean {
  return MEDIA_TYPE.test(type)
}

let store: UseStore | undefined
// Opened on first use, so importing this module never touches storage.
const media = () => (store ??= createStore('recovery-companion-media', 'media'))

export async function putMedia(blob: Blob): Promise<string> {
  if (!isMediaType(blob.type)) throw new Error('Unsupported media type')
  const id = `media_${crypto.randomUUID()}`
  await set(id, { type: blob.type, bytes: await blob.arrayBuffer() } satisfies StoredMedia, media())
  return id
}

export async function getMedia(id: string): Promise<Blob | null> {
  const item = await get<StoredMedia>(id, media())
  return item ? new Blob([item.bytes], { type: item.type }) : null
}

export async function deleteMedia(id: string): Promise<void> {
  await del(id, media())
}

export async function clearMedia(): Promise<void> {
  await clear(media())
}

function toBase64(bytes: Uint8Array): string {
  let binary = ''
  for (let at = 0; at < bytes.length; at += 0x8000) binary += String.fromCharCode(...bytes.subarray(at, at + 0x8000))
  return btoa(binary)
}

/** The named items, for a backup. One that is missing is left out rather than failing the whole backup. */
export async function exportMedia(ids: readonly string[]): Promise<Record<string, MediaBackup>> {
  const out: Record<string, MediaBackup> = {}
  for (const id of ids) {
    const item = await get<StoredMedia>(id, media())
    if (item) out[id] = { type: item.type, data: toBase64(new Uint8Array(item.bytes)) }
  }
  return out
}

/** Restores items under their own ids, so the records that name them still find them. */
export async function importMedia(items: Record<string, MediaBackup>): Promise<void> {
  for (const [id, item] of Object.entries(items)) {
    if (await get(id, media())) continue
    const bytes = Uint8Array.from(atob(item.data), (char) => char.charCodeAt(0))
    await set(id, { type: item.type, bytes: bytes.buffer } satisfies StoredMedia, media())
  }
}
