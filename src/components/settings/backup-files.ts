import { PLAIN } from '@/components/avatar/catalogue'
import { decryptData } from '@/lib/export'
import { isMediaType, type MediaBackup } from '@/lib/media'
import { STORE_VERSION, type RecoveryData } from '@/store/state'

/** A backup file: the record, and the recordings and pictures it names. */
export type Backup = Partial<RecoveryData> & { media?: Record<string, MediaBackup> }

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
    return repairLegacyDraftCards(JSON.parse(text))
  } catch {
    throw new Error('Invalid JSON file')
  }
}

export async function readEncryptedBackup(file: File, passphrase: string): Promise<unknown> {
  const text = await readFileText(file)
  try {
    return repairLegacyDraftCards(JSON.parse(await decryptData(text, passphrase)))
  } catch {
    throw new Error('Failed to decrypt file. Check your passphrase.')
  }
}

function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

/** Repair only the exact empty/draft-only card shape emitted before draft timestamps were added.
 * Unknown timestamps sort before saved cards; never invent a recent completion or relax validation.
 */
function repairLegacyDraftCards(data: unknown): unknown {
  if (!record(data) || !record(data.dailyCards)) return data
  const allowed = ['id', 'date', 'morningCompleted', 'middayCompleted', 'eveningCompleted', 'checkInDrafts']
  const cards = Object.entries(data.dailyCards).map(([key, card]) => {
    if (record(card) && card.id === key && card.date === key && /^\d{4}-\d{2}-\d{2}$/.test(key)
      && card.morningCompleted === false && card.middayCompleted === false && card.eveningCompleted === false
      && Object.keys(card).every((field) => allowed.includes(field))) {
      return [key, { ...card, updatedAtISO: '1970-01-01T00:00:00.000Z' }]
    }
    return [key, card]
  })
  return { ...data, dailyCards: Object.fromEntries(cards) }
}

function numeric(value: unknown, min: number, max: number): boolean {
  return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max
}

function validConnected(value: unknown): boolean {
  return record(value) && ['meetings', 'sponsor', 'recoveryFriends'].every((key) => value[key] === undefined || typeof value[key] === 'boolean')
}

function validDraftFields(draft: Record<string, unknown>): boolean {
  return ['morningIntention', 'morningIntentionCustom', 'morningReminder', 'eveningGratitude', 'eveningImprovement'].every((key) => draft[key] === undefined || typeof draft[key] === 'string')
    && (draft.eveningStayedClean === undefined || ['yes', 'no', 'close-call'].includes(String(draft.eveningStayedClean)))
    && (draft.middayMood === undefined || numeric(draft.middayMood, 1, 5))
    && (draft.middayCraving === undefined || numeric(draft.middayCraving, 0, 10))
    && (draft.middayContext === undefined || (Array.isArray(draft.middayContext) && draft.middayContext.length <= 25 && draft.middayContext.every((v) => typeof v === 'string')))
    && (draft.eveningStayedConnected === undefined || validConnected(draft.eveningStayedConnected))
}

function validDailyCard(card: unknown): boolean {
  if (!record(card) || typeof card.id !== 'string' || typeof card.date !== 'string' || typeof card.updatedAtISO !== 'string') return false
  if (!['morningCompleted', 'middayCompleted', 'eveningCompleted'].every((key) => card[key] === undefined || typeof card[key] === 'boolean')) return false
  if (!['morningIntention', 'morningIntentionCustom', 'morningReminder', 'eveningGratitude', 'eveningImprovement'].every((key) => card[key] === undefined || typeof card[key] === 'string')) return false
  if (card.morningReminder !== undefined && typeof card.morningReminder !== 'string') return false
  if (card.gratitudeItems !== undefined && (!Array.isArray(card.gratitudeItems) || !card.gratitudeItems.every((v) => typeof v === 'string'))) return false
  if (card.eveningStayedClean !== undefined && !['yes', 'no', 'close-call'].includes(String(card.eveningStayedClean))) return false
  if (card.eveningStayedConnected !== undefined && !validConnected(card.eveningStayedConnected)) return false
  if (card.middayPulseCheck !== undefined) {
    const pulse = card.middayPulseCheck
    if (!record(pulse) || (pulse.mood !== undefined && !numeric(pulse.mood, 1, 5))
      || (pulse.craving !== undefined && !numeric(pulse.craving, 0, 10))
      || !Array.isArray(pulse.context) || pulse.context.length > 25 || !pulse.context.every((v) => typeof v === 'string')
      || typeof pulse.timestampISO !== 'string') return false
  }
  if (card.checkInDrafts !== undefined) {
    if (!record(card.checkInDrafts)) return false
    const allowed = ['morning', 'midday', 'evening']
    if (!Object.entries(card.checkInDrafts).every(([part, draft]) => allowed.includes(part) && record(draft) && validDraftFields(draft))) return false
  }
  return true
}

function validDraft(value: unknown) {
  if (!record(value) || typeof value.content !== 'string' || typeof value.tagsText !== 'string') return false
  return (value.isTrigger === undefined || typeof value.isTrigger === 'boolean') &&
    ['copingActions', 'triggerType', 'audioData'].every((key) => value[key] === undefined || typeof value[key] === 'string') &&
    ['mood', 'triggerIntensity', 'audioDuration'].every((key) => value[key] === undefined || Number.isFinite(value[key]))
}

const DAY = /^\d{4}-\d{2}-\d{2}$/
const optionalText = (value: Record<string, unknown>, keys: string[]) => keys.every((key) => value[key] === undefined || typeof value[key] === 'string')
const stamped = (value: unknown) => typeof value === 'string' && Number.isFinite(Date.parse(value))
const everyEntry = (value: unknown, valid: (item: Record<string, unknown>, key: string) => boolean) =>
  value === undefined || (record(value) && Object.entries(value).every(([key, item]) => record(item) && valid(item, key)))

/** Part names only. One this version does not know is drawn plain. */
const validLook = (look: unknown) => record(look) && optionalText(look, Object.keys(PLAIN))

/** What a member keeps for themselves (version 14). Older backups have none of these. */
function validKeeping(data: Record<string, unknown>): boolean {
  const words = (item: Record<string, unknown>) =>
    typeof item.spoke === 'string' && typeof item.date === 'string' && DAY.test(item.date) && optionalText(item, ['share', 'label', 'meetingId', 'meetingName'])
  const avatar = data.avatar
  return everyEntry(data.reflections, (item, key) => item.id === key && words(item) && stamped(item.createdAtISO) && stamped(item.updatedAtISO))
    && everyEntry(data.reflectionDrafts, (item, key) => (key === 'new' || key.startsWith('edit:')) && words(item))
    && everyEntry(data.dailyNotes, (item, key) => item.date === key && DAY.test(key) && optionalText(item, ['readingTitle', 'share', 'reflection']) && stamped(item.updatedAtISO))
    && everyEntry(data.keepsakes, (item, key) => item.id === key && stamped(item.foundAtISO) && (item.seenAtISO === undefined || stamped(item.seenAtISO)))
    && (avatar === undefined || (record(avatar)
      && ['skin', 'hair', 'hairColour', 'face', 'glasses', 'clothing', 'clothingColour'].every((key) => typeof avatar[key] === 'string')
      && validLook(avatar)
      && Array.isArray(avatar.wearing) && avatar.wearing.every((id) => typeof id === 'string')))
}

/** The garden, reading days and an unfinished meeting (version 15). Older backups have none of these. */
function validGarden(data: Record<string, unknown>): boolean {
  const { garden, readingDays, room } = data
  const texts = (value: unknown) => Array.isArray(value) && value.every((item) => typeof item === 'string')
  const textMap = (value: unknown) => value === undefined || (record(value) && Object.values(value).every((item) => typeof item === 'string'))
  return (garden === undefined || (record(garden)
      && textMap(garden.seeds) && textMap(garden.plots) && textMap(garden.visitors)
      && (garden.standing === undefined || (Array.isArray(garden.standing) && garden.standing.every((tree) => record(tree) && typeof tree.cleanDateISO === 'string')))))
    && (readingDays === undefined || texts(readingDays))
    && (room === undefined || (record(room)
      && stamped(room.startedAtISO) && texts(room.lines) && typeof room.share === 'string'
      && Array.isArray(room.marked) && room.marked.every((square) => Number.isInteger(square))
      && optionalText(room, ['draft', 'meetingId', 'meetingName', 'meetingProgram'])))
}

const validAnswerFields = (answer: Record<string, unknown>) =>
  typeof answer.answer === 'string' &&
  typeof answer.questionId === 'string' &&
  Number.isInteger(answer.stepNumber) &&
  (answer.round === undefined || (typeof answer.round === 'number' && Number.isInteger(answer.round) && answer.round >= 1)) &&
  (answer.questionText === undefined || typeof answer.questionText === 'string')

const validAnswers = (value: unknown) =>
  record(value) && Object.values(value).every((answer) => record(answer) && validAnswerFields(answer))

/** Step books, voice notes and the media they name. Older backups have none of these. */
function validBooksAndVoices(data: Record<string, unknown>): boolean {
  return (data.openBookId === undefined || (typeof data.openBookId === 'string' && data.openBookId.length > 0))
    && everyEntry(data.stepBooks, (book, key) => book.id === key && validAnswers(book.answers) && record(book.lastStepQuestion)
      && typeof book.startedAtISO === 'string' && typeof book.updatedAtISO === 'string'
      && record(book.cover) && typeof book.cover.title === 'string' && typeof book.cover.colour === 'string'
      && optionalText(book.cover, ['line', 'pattern', 'pictureId'])
      && (book.signoffs === undefined || (record(book.signoffs) && Object.values(book.signoffs).every((signoff) =>
        record(signoff) && typeof signoff.name === 'string' && typeof signoff.dateISO === 'string'))))
    && everyEntry(data.voiceNotes, (note, key) => note.id === key && ['from', 'tagId', 'mediaId'].every((field) => typeof note[field] === 'string')
      && numeric(note.duration, 0, 86_400) && stamped(note.receivedAtISO) && stamped(note.updatedAtISO)
      && optionalText(note, ['contactId', 'heardAtISO', 'lookKeptAtISO']) && (note.look === undefined || validLook(note.look)))
    && everyEntry(data.media, (item, key) => /^media_[\w-]+$/.test(key) && typeof item.type === 'string' && isMediaType(item.type)
      && typeof item.data === 'string' && /^[A-Za-z0-9+/]*={0,2}$/.test(item.data) && item.data.length % 4 === 0)
}

/** Older files can have an entire search. Only its starred listings are read, even without a date or timestamp. */
function validMeeting(value: unknown, cached = false): boolean {
  if (!record(value)) return false
  if (cached && value.isFavorite !== true) return value.isFavorite === undefined || value.isFavorite === false
  // A finder star with a partial schedule travels in the saved list with its full list-qualified ID.
  const partialStar = value.keptAfterSearch === true && value.isFavorite === true && value.date === ''
    && typeof value.name === 'string' && (value.dayOfWeek === undefined || value.time === undefined)
  return typeof value.id === 'string' && value.id.length > 0 && value.id.length < (cached || partialStar ? 2048 : 180)
    && optionalText(value, ['name', 'notes', 'time', 'date'])
    && ['isFavorite', 'isHomeGroup', 'reminderEnabled'].every((key) => value[key] === undefined || typeof value[key] === 'boolean')
    && (value.dayOfWeek === undefined || (Number.isInteger(value.dayOfWeek) && numeric(value.dayOfWeek, 0, 6)))
    && (value.reminderMinutesBefore === undefined || (typeof value.reminderMinutesBefore === 'number' && value.reminderMinutesBefore >= 0 && value.reminderMinutesBefore < 10080))
    && (cached ? !value.date && typeof value.name === 'string' && value.dayOfWeek !== undefined
      && typeof value.time === 'string' && /^([01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(value.time)
      : typeof value.updatedAtISO === 'string' || typeof value.date === 'string')
}

/** Validate editor fields before they can replace a usable profile. Older backups may omit drafts. */
export function isImportableBackup(data: unknown): data is Backup {
  if (!record(data) || !['profile', 'stepAnswers', 'journalEntries', 'journalDrafts', 'dailyCards', 'settings', 'reflections', 'dailyNotes'].some((key) => key in data)) return false
  if ('version' in data && (typeof data.version !== 'number' || !Number.isInteger(data.version) || data.version > STORE_VERSION || data.version < 0)) return false
  if (!validKeeping(data) || !validGarden(data) || !validBooksAndVoices(data)) return false
  if ('dailyCards' in data && (!record(data.dailyCards) || !Object.values(data.dailyCards).every(validDailyCard))) return false
  if ('journalDrafts' in data && (!record(data.journalDrafts) || !Object.entries(data.journalDrafts).every(([key, draft]) =>
    (key === 'new' || key.startsWith('edit:')) && validDraft(draft)))) return false
  if ('journalEntries' in data && (!record(data.journalEntries) || !Object.values(data.journalEntries).every((entry) =>
    record(entry) && typeof entry.content === 'string' && typeof entry.date === 'string' && Number.isFinite(Date.parse(entry.date)) &&
    typeof entry.id === 'string' && Array.isArray(entry.tags) && entry.tags.every((tag) => typeof tag === 'string')))) return false
  if ('stepAnswers' in data && (!record(data.stepAnswers) || !Object.values(data.stepAnswers).every((answer) =>
    record(answer) && validAnswerFields(answer)))) return false
  if ('hardDayPlans' in data && (!Array.isArray(data.hardDayPlans) || !data.hardDayPlans.every((plan) =>
    record(plan) && typeof plan.date === 'string' && DAY.test(plan.date) && plan.date >= '0001-01-01'
    && Number.isFinite(Date.parse(plan.date)) && new Date(plan.date).toISOString().startsWith(plan.date)
    && typeof plan.name === 'string' && plan.name.trim() && plan.name.length <= 80
    && typeof plan.person === 'string' && plan.person.length <= 160
    && typeof plan.meeting === 'string' && plan.meeting.length <= 240))) return false
  if ('fellowshipContacts' in data && (!record(data.fellowshipContacts) || !Object.values(data.fellowshipContacts).every((contact) =>
    record(contact) && typeof contact.id === 'string' && typeof contact.name === 'string' &&
    ['phone', 'email', 'notes'].every((key) => contact[key] === undefined || contact[key] === null || typeof contact[key] === 'string')))) return false
  if ('meetings' in data && (!Array.isArray(data.meetings) || !data.meetings.every((row) => validMeeting(row)))) return false
  if ('meetingCache' in data && (!record(data.meetingCache) || !Array.isArray(data.meetingCache.meetings)
    || !data.meetingCache.meetings.every((row) => validMeeting(row, true)) || !optionalText(data, ['bmltApiRoot']))) return false
  if ('settings' in data) {
    const settings = data.settings
    if (!record(settings)) return false
    if (settings.talkWords !== undefined && (typeof settings.talkWords !== 'string' || settings.talkWords.length > 160)) return false
    if (settings.talkContactId !== undefined && typeof settings.talkContactId !== 'string') return false
    if (settings.talkRegion !== undefined && typeof settings.talkRegion !== 'string') return false
    if (settings.discreetMode !== undefined && typeof settings.discreetMode !== 'boolean') return false
    if (settings.notifications !== undefined && !record(settings.notifications)) return false
  }
  if ('profile' in data && data.profile !== undefined) {
    const profile = data.profile
    if (!record(profile) || typeof profile.cleanDate !== 'string' || !profile.cleanDate) return false
    if (profile.name !== undefined && typeof profile.name !== 'string') return false
    if (profile.timezone !== undefined) {
      if (typeof profile.timezone !== 'string') return false
      try { new Intl.DateTimeFormat('en', { timeZone: profile.timezone }) } catch { return false }
    }
  }
  return true
}
