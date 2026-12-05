/**
 * Per-relationship message encryption, as in the original: a random 32-byte hex secret and a 16-byte salt
 * live in localStorage; PBKDF2-SHA256 (100k iterations) derives an AES-GCM 256 key.
 */
const SECRET_PREFIX = 'sponsor_secret_'
const SALT_PREFIX = 'sponsor_salt_'

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
}

function toBase64(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes))
}

function fromBase64(base64: string): Uint8Array<ArrayBuffer> {
  return Uint8Array.from(atob(base64), (char) => char.charCodeAt(0))
}

function createSharedSecret(relationshipId: string): string {
  const secret = toHex(crypto.getRandomValues(new Uint8Array(32)))
  try {
    localStorage.setItem(`${SECRET_PREFIX}${relationshipId}`, secret)
  } catch (error) {
    console.error('Failed to store shared secret:', error)
    throw new Error('Failed to store encryption key')
  }
  return secret
}

function getSharedSecret(relationshipId: string): string | null {
  try {
    return localStorage.getItem(`${SECRET_PREFIX}${relationshipId}`)
  } catch (error) {
    console.error('Failed to retrieve shared secret:', error)
    return null
  }
}

function getOrCreateSalt(relationshipId: string): string {
  try {
    const existing = localStorage.getItem(`${SALT_PREFIX}${relationshipId}`)
    if (existing) return existing
    const salt = toBase64(crypto.getRandomValues(new Uint8Array(16)))
    localStorage.setItem(`${SALT_PREFIX}${relationshipId}`, salt)
    return salt
  } catch (error) {
    console.error('Failed to get/create salt:', error)
    return ''
  }
}

async function deriveKey(secret: string, salt: string): Promise<CryptoKey> {
  const baseKey = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'PBKDF2' }, false, [
    'deriveKey',
  ])
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: fromBase64(salt), iterations: 100000, hash: 'SHA-256' },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  )
}

export async function encryptMessage(text: string, relationshipId: string): Promise<{ ciphertext: string; nonce: string }> {
  try {
    const secret = getSharedSecret(relationshipId) || createSharedSecret(relationshipId)
    const key = await deriveKey(secret, getOrCreateSalt(relationshipId))
    const iv = crypto.getRandomValues(new Uint8Array(12))
    const encrypted = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(text))
    return { ciphertext: toBase64(new Uint8Array(encrypted)), nonce: toBase64(iv) }
  } catch (error) {
    console.error('Failed to encrypt message:', error)
    throw new Error('Failed to encrypt message')
  }
}

export async function decryptMessage(ciphertext: string, nonce: string, relationshipId: string): Promise<string> {
  try {
    const secret = getSharedSecret(relationshipId)
    if (!secret) throw new Error('Shared secret not found for this relationship')
    const salt = getOrCreateSalt(relationshipId)
    if (!salt) throw new Error('Salt not found for this relationship')
    const key = await deriveKey(secret, salt)
    const decrypted = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromBase64(nonce) }, key, fromBase64(ciphertext))
    return new TextDecoder().decode(decrypted)
  } catch (error) {
    console.error('Failed to decrypt message:', error)
    throw new Error('Failed to decrypt message')
  }
}
