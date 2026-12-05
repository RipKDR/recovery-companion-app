import { decryptData } from '@/lib/export'
import type { RecoveryData } from '@/store/state'

function readFileText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => (typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('Failed to read file')))
    reader.onerror = () => reject(new Error('Failed to read file'))
    reader.readAsText(file)
  })
}

export async function readJSONBackup(file: File): Promise<unknown> {
  const text = await readFileText(file)
  try {
    return JSON.parse(text)
  } catch {
    throw new Error('Invalid JSON file')
  }
}

export async function readEncryptedBackup(file: File, passphrase: string): Promise<unknown> {
  const text = await readFileText(file)
  try {
    return JSON.parse(await decryptData(text, passphrase))
  } catch {
    throw new Error('Failed to decrypt file. Check your passphrase.')
  }
}

/** Same checks as the original: an object, a numeric version if present, and a profile with a clean date if present. */
export function isImportableBackup(data: unknown): data is Partial<RecoveryData> {
  if (typeof data !== 'object' || data === null) return false
  if ('version' in data && typeof data.version !== 'number') return false
  if ('profile' in data && data.profile !== undefined) {
    const profile = data.profile
    if (typeof profile !== 'object' || profile === null || !('cleanDate' in profile) || !profile.cleanDate) return false
  }
  return true
}
