import { recordStreakActivity } from '@/lib/streaks'
import { earnedKeytags } from '@/components/home/keytags'
import { getCleanDays, parseCleanDate, sanitizeCleanDateISO } from '@/lib/time'
import { longIdSuffix } from '../state'
import { stepAnswerKey } from '../step-answer-key'
import type { Slice } from '../slice-types'
import type { DailyCard, Garden, Profile } from '../types'

function allPartsComplete(card: DailyCard | undefined): boolean {
  return Boolean(card?.morningCompleted && card?.middayCompleted && card?.eveningCompleted)
}

function emptyDailyCard(date: string): Omit<DailyCard, 'updatedAtISO'> {
  return { id: date, date, morningCompleted: false, eveningCompleted: false, middayCompleted: false }
}

function draftsWithout(card: DailyCard, part: 'morning' | 'midday' | 'evening') {
  if (!card.checkInDrafts) return undefined
  const drafts = { ...card.checkInDrafts }
  delete drafts[part]
  return Object.keys(drafts).length ? drafts : undefined
}

/** Under a week is more likely a date being corrected than a tree worth keeping. */
const WORTH_KEEPING_DAYS = 7

/** A later clean date starts a new tree. The old one stays where it grew. */
function withStandingTree(garden: Garden, before: string, after: string): Garden {
  const days = getCleanDays(before, Date.parse(after))
  if (!(Date.parse(after) > Date.parse(before)) || days === null || days < WORTH_KEEPING_DAYS || garden.standing.some((tree) => tree.cleanDateISO === before)) return garden
  return { ...garden, standing: [...garden.standing, { id: `tree_${Date.now()}`, cleanDateISO: before, days }] }
}

export const createDailyPracticeSlice: Slice<
  | 'setProfile'
  | 'updateProfile'
  | 'completeOnboarding'
  | 'saveStepAnswer'
  | 'getStepAnswers'
  | 'setCheckInDraft'
  | 'getDailyCard'
  | 'updateDailyCard'
  | 'setMorningIntention'
  | 'setMiddayPulseCheck'
  | 'setEveningInventory'
  | 'addJournalEntry'
  | 'setJournalDraft'
  | 'deleteJournalEntry'
  | 'getJournalEntries'
  | 'saveWorksheetResponse'
  | 'updateWorksheetResponse'
  | 'getWorksheetResponses'
> = (set, get) => ({
  setCheckInDraft: (date, part, draft) =>
    set((state) => {
      const existing = state.dailyCards[date]
      const drafts = { ...existing?.checkInDrafts }
      if (draft) drafts[part] = draft
      else delete drafts[part]
      const card: DailyCard = {
        ...(existing ?? emptyDailyCard(date)),
        // Draft edits must not change an existing saved card's restore ordering.
        updatedAtISO: existing?.updatedAtISO ?? new Date().toISOString(),
        checkInDrafts: Object.keys(drafts).length ? drafts : undefined,
      }
      return { dailyCards: { ...state.dailyCards, [date]: card } }
    }),

  setProfile: (profile) => set({ profile: { ...profile, cleanDate: sanitizeCleanDateISO(profile.cleanDate) } }),

  updateProfile: (updates, correction) =>
    set((state) => {
      if (state.profile) {
        const merged = { ...state.profile, ...updates }
        const cleanDate = sanitizeCleanDateISO(merged.cleanDate)
        const profile = { ...merged, cleanDate }
        const old = parseCleanDate(state.profile.cleanDate)
        const start = parseCleanDate(cleanDate)
        if (correction || !old || !start || start <= old) return { profile }
        // Count only the time before the new start, even when it is entered months later.
        const celebratedMilestones = { ...state.celebratedMilestones }
        for (const tag of earnedKeytags(old, start)) {
          const id = `kept-keytag-${tag.id}`
          celebratedMilestones[id] = { id }
        }
        return { profile, celebratedMilestones, garden: withStandingTree(state.garden, state.profile.cleanDate, cleanDate) }
      }
      const profile: Profile = {
        id: `user_${Date.now()}`,
        name: 'User',
        cleanDate: new Date().toISOString(),
        timezone: 'Australia/Melbourne',
        hasPasscode: false,
        ...updates,
      }
      return { profile: { ...profile, cleanDate: sanitizeCleanDateISO(profile.cleanDate) } }
    }),

  completeOnboarding: () => set({ onboardingComplete: true }),

  saveStepAnswer: (answer) => {
    const nowISO = new Date().toISOString()
    set((state) => ({
      lastStepQuestion: { ...state.lastStepQuestion, [answer.stepNumber]: answer.questionId },
      stepAnswers: { ...state.stepAnswers, [stepAnswerKey(answer.stepNumber, answer.questionId, answer.round ?? 1)]: answer },
      streaks: { ...state.streaks, stepWork: recordStreakActivity(state.streaks.stepWork, nowISO) },
    }))
  },

  getStepAnswers: (stepNumber) => Object.values(get().stepAnswers).filter((answer) => answer.stepNumber === stepNumber),

  getDailyCard: (date) => get().dailyCards[date],

  updateDailyCard: (date, updates) => {
    const nowISO = new Date().toISOString()
    set((state) => {
      const existing = state.dailyCards[date]
      const card: DailyCard = existing
        ? { ...existing, ...updates, updatedAtISO: nowISO }
        : { ...emptyDailyCard(date), ...updates, updatedAtISO: nowISO }
      const newlyCompleted =
        (updates.morningCompleted && !existing?.morningCompleted) ||
        (updates.eveningCompleted && !existing?.eveningCompleted)
      return {
        dailyCards: { ...state.dailyCards, [date]: card },
        streaks: newlyCompleted
          ? { ...state.streaks, dailyCards: recordStreakActivity(state.streaks.dailyCards, nowISO) }
          : state.streaks,
      }
    })
  },

  setMorningIntention: (date, intention, custom, reminder) => {
    const nowISO = new Date().toISOString()
    set((state) => {
      const existing = state.dailyCards[date]
      const morning = {
        morningIntention: intention,
        morningIntentionCustom: custom,
        morningReminder: reminder,
        morningCompleted: true,
        updatedAtISO: nowISO,
      }
      const card: DailyCard = existing ? { ...existing, ...morning, checkInDrafts: draftsWithout(existing, 'morning') } : { ...emptyDailyCard(date), ...morning }
      const rhythmCompleted = allPartsComplete(card) && !allPartsComplete(existing)
      return {
        dailyCards: { ...state.dailyCards, [date]: card },
        streaks: rhythmCompleted
          ? { ...state.streaks, recoveryRhythm: recordStreakActivity(state.streaks.recoveryRhythm, nowISO) }
          : state.streaks,
      }
    })
    get().trackAnalyticsEvent('morning_intention_set', { intention, hasCustom: !!custom, hasReminder: !!reminder })
  },

  setMiddayPulseCheck: (date, mood, craving, context) => {
    const nowISO = new Date().toISOString()
    set((state) => {
      const existing = state.dailyCards[date]
      const midday = {
        middayPulseCheck: { mood, craving, context, timestampISO: nowISO },
        middayCompleted: true,
        updatedAtISO: nowISO,
      }
      const card: DailyCard = existing ? { ...existing, ...midday, checkInDrafts: draftsWithout(existing, 'midday') } : { ...emptyDailyCard(date), ...midday }
      const rhythmCompleted = allPartsComplete(card) && !allPartsComplete(existing)
      return {
        dailyCards: { ...state.dailyCards, [date]: card },
        streaks: rhythmCompleted
          ? { ...state.streaks, recoveryRhythm: recordStreakActivity(state.streaks.recoveryRhythm, nowISO) }
          : state.streaks,
      }
    })
    get().trackAnalyticsEvent('midday_pulse_check_completed')
  },

  setEveningInventory: (date, stayedClean, stayedConnected, gratitude, improvement) => {
    const nowISO = new Date().toISOString()
    set((state) => {
      const existing = state.dailyCards[date]
      const evening = {
        eveningStayedClean: stayedClean,
        eveningStayedConnected: stayedConnected,
        eveningGratitude: gratitude,
        eveningImprovement: improvement,
        eveningCompleted: true,
        updatedAtISO: nowISO,
      }
      const card: DailyCard = existing ? { ...existing, ...evening, checkInDrafts: draftsWithout(existing, 'evening') } : { ...emptyDailyCard(date), ...evening }
      const rhythmCompleted = allPartsComplete(card) && !allPartsComplete(existing)
      return {
        dailyCards: { ...state.dailyCards, [date]: card },
        streaks: rhythmCompleted
          ? { ...state.streaks, recoveryRhythm: recordStreakActivity(state.streaks.recoveryRhythm, nowISO) }
          : state.streaks,
      }
    })
    get().trackAnalyticsEvent('evening_inventory_completed', {
      stayedClean,
      hasGratitude: !!gratitude,
      hasImprovement: !!improvement,
    })
  },

  addJournalEntry: (entry) => {
    const id = `journal_${Date.now()}_${longIdSuffix()}`
    const nowISO = new Date().toISOString()
    set((state) => ({
      journalEntries: { ...state.journalEntries, [id]: { ...entry, id, updatedAtISO: nowISO } },
      streaks: { ...state.streaks, journaling: recordStreakActivity(state.streaks.journaling, nowISO) },
    }))
  },

  setJournalDraft: (key, draft) =>
    set((state) => {
      const journalDrafts = { ...state.journalDrafts }
      if (draft) journalDrafts[key] = draft
      else delete journalDrafts[key]
      return { journalDrafts }
    }),

  deleteJournalEntry: (id) =>
    set((state) => {
      const { [id]: _removed, ...remaining } = state.journalEntries
      const journalDrafts = { ...state.journalDrafts }
      delete journalDrafts[`edit:${id}`]
      return { journalEntries: remaining, journalDrafts }
    }),

  getJournalEntries: () =>
    Object.values(get().journalEntries).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()),

  saveWorksheetResponse: (response) =>
    set((state) => {
      const id = `worksheet_${Date.now()}_${longIdSuffix()}`
      const nowISO = new Date().toISOString()
      return {
        worksheetResponses: {
          ...state.worksheetResponses,
          [id]: { ...response, id, createdAtISO: nowISO, updatedAtISO: nowISO },
        },
      }
    }),

  updateWorksheetResponse: (id, responses) =>
    set((state) => {
      const existing = state.worksheetResponses[id]
      if (!existing) return state
      return {
        worksheetResponses: {
          ...state.worksheetResponses,
          [id]: { ...existing, responses, updatedAtISO: new Date().toISOString() },
        },
      }
    }),

  getWorksheetResponses: (templateId) =>
    Object.values(get().worksheetResponses)
      .filter((response) => response.templateId === templateId)
      .sort((a, b) => new Date(b.createdAtISO).getTime() - new Date(a.createdAtISO).getTime()),
})