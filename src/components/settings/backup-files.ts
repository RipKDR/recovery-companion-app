import { decryptData } from '@/lib/export'
import { STORE_VERSION, type RecoveryData } from '@/store/state'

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

function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function validDraft(value: unknown) {
  if (!record(value) || typeof value.content !== 'string' || typeof value.tagsText !== 'string') return false
  return (value.isTrigger === undefined || typeof value.isTrigger === 'boolean') &&
    ['copingActions', 'triggerType', 'audioData'].every((key) => value[key] === undefined || typeof value[key] === 'string') &&
    ['mood', 'triggerIntensity', 'audioDuration'].every((key) => value[key] === undefined || Number.isFinite(value[key]))
}

/** Validate editor fields before they can replace a usable profile. Older backups may omit drafts. */
export function isImportableBackup(data: unknown): data is Partial<RecoveryData> {
  if (!record(data) || !['profile', 'stepAnswers', 'journalEntries', 'journalDrafts', 'dailyCards', 'settings'].some((key) => key in data)) return false
  if ('version' in data && (typeof data.version !== 'number' || !Number.isInteger(data.version) || data.version > STORE_VERSION || data.version < 0)) return false
  if ('journalDrafts' in data && (!record(data.journalDrafts) || !Object.entries(data.journalDrafts).every(([key, draft]) =>
    (key === 'new' || key.startsWith('edit:')) && validDraft(draft)))) return false
  if ('journalEntries' in data && (!record(data.journalEntries) || !Object.values(data.journalEntries).every((entry) =>
    record(entry) && typeof entry.content === 'string' && typeof entry.date === 'string' && Number.isFinite(Date.parse(entry.date)) &&
    typeof entry.id === 'string' && Array.isArray(entry.tags) && entry.tags.every((tag) => typeof tag === 'string')))) return false
  if ('stepAnswers' in data && (!record(data.stepAnswers) || !Object.values(data.stepAnswers).every((answer) =>
    record(answer) && typeof answer.answer === 'string' && typeof answer.questionId === 'string' && Number.isInteger(answer.stepNumber)))) return false
  if ('fellowshipContacts' in data && (!record(data.fellowshipContacts) || !Object.values(data.fellowshipContacts).every((contact) =>
    record(contact) && typeof contact.id === 'string' && typeof contact.name === 'string' &&
    ['phone', 'email', 'notes'].every((key) => contact[key] === undefined || contact[key] === null || typeof contact[key] === 'string')))) return false
  if ('profile' in data && data.profile !== undefined) {
    const profile = data.profile
    if (typeof profile !== 'object' || profile === null || !('cleanDate' in profile) || !profile.cleanDate) return false
  }
  return true
}
