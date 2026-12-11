import {
  BLOB_FORMAT_VERSION,
  MIN_BLOB_BYTES,
  bytesToBuffer,
  isSnapshotV1,
  type OpenResult,
  type SnapshotV1,
} from './format.ts'

const AAD_PREFIX = 'rc-sponsor-link/1/'

async function importKey(bytes: Uint8Array): Promise<CryptoKey> {
  // Copy into a fresh ArrayBuffer. A view over a shared or pooled buffer is rejected by importKey.
  const raw = new Uint8Array(bytes)
  return crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt'])
}

export async function seal(keyBytes: Uint8Array, id: string, snapshot: SnapshotV1): Promise<Uint8Array> {
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const key = await importKey(keyBytes)
  const ciphertext = new Uint8Array(
    await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv, additionalData: new TextEncoder().encode(AAD_PREFIX + id) },
      key,
      new TextEncoder().encode(JSON.stringify(snapshot)),
    ),
  )
  const blob = new Uint8Array(1 + iv.length + ciphertext.length)
  blob[0] = BLOB_FORMAT_VERSION
  blob.set(iv, 1)
  blob.set(ciphertext, 13)
  return blob
}

export async function open(keyBytes: Uint8Array, id: string, blob: Uint8Array): Promise<OpenResult> {
  if (blob.length < MIN_BLOB_BYTES || blob[0] !== BLOB_FORMAT_VERSION) return { ok: false, reason: 'format' }
  try {
    const key = await importKey(keyBytes)
    const plain = await crypto.subtle.decrypt(
      {
        name: 'AES-GCM',
        iv: bytesToBuffer(blob.subarray(1, 13)),
        additionalData: new TextEncoder().encode(AAD_PREFIX + id),
      },
      key,
      bytesToBuffer(blob.subarray(13)),
    )
    const parsed: unknown = JSON.parse(new TextDecoder().decode(plain))
    if (!isSnapshotV1(parsed)) return { ok: false, reason: 'version' }
    return { ok: true, snapshot: parsed }
  } catch {
    return { ok: false, reason: 'auth' }
  }
}
