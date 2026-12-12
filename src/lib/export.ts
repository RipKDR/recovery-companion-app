import { Capacitor } from '@capacitor/core'
import { Directory, Filesystem } from '@capacitor/filesystem'
import { Share } from '@capacitor/share'
interface EncryptedPayload {
  version: 1
  salt: string
  iv: string
  data: string
}

async function deriveKey(passphrase: string, salt: Uint8Array<ArrayBuffer>): Promise<CryptoKey> {
  const encoder = new TextEncoder()
  const baseKey = await crypto.subtle.importKey('raw', encoder.encode(passphrase), { name: 'PBKDF2' }, false, [
    'deriveKey',
  ])
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: 100000, hash: 'SHA-256' },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  )
}

function bytesToBase64(buffer: ArrayBuffer | Uint8Array<ArrayBuffer>): string {
  const bytes = new Uint8Array(buffer)
  let binary = ''
  for (let index = 0; index < bytes.length; index++) binary += String.fromCharCode(bytes[index])
  return btoa(binary)
}

function base64ToBytes(base64: string): Uint8Array<ArrayBuffer> {
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let index = 0; index < binary.length; index++) bytes[index] = binary.charCodeAt(index)
  return bytes
}

export function downloadBlob(blob: Blob, filename: string) {
  if (Capacitor.isNativePlatform()) {
    // WebViews ignore <a download>; write to the cache dir and open the native share sheet instead.
    void shareFileNatively(blob, filename).catch((error) => console.error('Export failed:', error))
    return
  }
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

async function shareFileNatively(blob: Blob, filename: string) {
  const data = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result).split(',')[1] ?? '')
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
  const { uri } = await Filesystem.writeFile({ path: filename, data, directory: Directory.Cache })
  await Share.share({ title: filename, url: uri })
}

function todayStamp(): string {
  return new Date().toISOString().split('T')[0]
}

/** AES-GCM with a PBKDF2 key (100k iterations); returns a JSON envelope string. */
export async function encryptData(plaintext: string, passphrase: string): Promise<string> {
  try {
    const salt = crypto.getRandomValues(new Uint8Array(16))
    const iv = crypto.getRandomValues(new Uint8Array(12))
    const key = await deriveKey(passphrase, salt)
    const ciphertext = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(plaintext))
    const payload: EncryptedPayload = {
      version: 1,
      salt: bytesToBase64(salt),
      iv: bytesToBase64(iv),
      data: bytesToBase64(ciphertext),
    }
    return JSON.stringify(payload)
  } catch (error) {
    console.error('Encryption failed:', error)
    throw new Error('Failed to encrypt data')
  }
}

export async function decryptData(envelope: string, passphrase: string): Promise<string> {
  try {
    const payload: EncryptedPayload = JSON.parse(envelope)
    const key = await deriveKey(passphrase, base64ToBytes(payload.salt))
    const plaintext = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: base64ToBytes(payload.iv) },
      key,
      base64ToBytes(payload.data),
    )
    return new TextDecoder().decode(plaintext)
  } catch (error) {
    // A wrong passphrase lands here too, which is expected, so the caller decides what to say rather than a log.
    throw new Error('Failed to decrypt data. Check your passphrase.', { cause: error })
  }
}

export function exportToJSON(data: unknown) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  downloadBlob(blob, `recovery-companion-backup-${todayStamp()}.json`)
}

export async function exportEncrypted(data: unknown, passphrase: string) {
  try {
    const encrypted = await encryptData(JSON.stringify(data), passphrase)
    downloadBlob(new Blob([encrypted], { type: 'application/octet-stream' }), `recovery-companion-backup-${todayStamp()}.enc`)
  } catch (error) {
    console.error('Export failed:', error)
    throw new Error('Failed to create encrypted backup')
  }
}

export function exportStepAnswers(stepNumber: number, answers: unknown) {
  const payload = { step: stepNumber, exportedAt: new Date().toISOString(), answers }
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
  downloadBlob(blob, `step-${stepNumber}-answers-${todayStamp()}.json`)
}
