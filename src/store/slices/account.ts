import { deleteSponsorSnapshot } from '@/lib/sponsor-link/client'
import { createStreak, isStreakBroken, recordStreakActivity, resetStreak } from '@/lib/streaks'
import { sanitizeCleanDateISO } from '@/lib/time'
import { initialRecoveryData, longIdSuffix } from '../state'
import { rekeyStepAnswers } from '../step-answer-key'
import type { Slice } from '../slice-types'
import type { RecoveryPoints, StreakType, Streaks } from '../types'

interface Timestamped {
  updatedAtISO?: string
}

/** Keeps an imported record when it is new or has a later updatedAtISO than the local one. */
function mergeByUpdatedAt<T extends Timestamped>(local: Record<string, T>, incoming: Record<string, T>): Record<string, T> {
  const merged = { ...local }
  Object.entries(incoming).forEach(([id, record]) => {
    const existing = merged[id]
    if (
      !existing ||
      (record.updatedAtISO && existing.updatedAtISO && new Date(record.updatedAtISO) > new Date(existing.updatedAtISO))
    ) {
      merged[id] = record
    }
  })
  return merged
}

function mergeRecoveryPoints(local: RecoveryPoints, incoming: RecoveryPoints | undefined): RecoveryPoints {
  if (!incoming) return local
  return {
    balance: {
      current: typeof incoming.balance?.current === 'number' ? incoming.balance.current : local.balance.current,
      lifetimeEarned: Math.max(local.balance.lifetimeEarned, incoming.balance?.lifetimeEarned ?? 0),
      lifetimeRedeemed: Math.max(local.balance.lifetimeRedeemed, incoming.balance?.lifetimeRedeemed ?? 0),
    },
    transactions: { ...local.transactions, ...incoming.transactions },
    rewards: { ...local.rewards, ...incoming.rewards },
    redemptions: { ...local.redemptions, ...incoming.redemptions },
  }
}

const STREAK_TYPES: StreakType[] = ['journaling', 'dailyCards', 'meetings', 'stepWork', 'recoveryRhythm']

function streakUpdater(type: StreakType) {
  return (state: { streaks: Streaks }) => ({
    streaks: { ...state.streaks, [type]: recordStreakActivity(state.streaks[type], new Date().toISOString()) },
  })
}

export const createAccountSlice: Slice<
  | 'updateEmergencyAction'
  | 'addContact'
  | 'updateContact'
  | 'deleteContact'
  | 'getContacts'
  | 'getEmergencyContacts'
  | 'toggleFavoriteQuote'
  | 'isFavoriteQuote'
  | 'updateSettings'
  | 'updateNotificationPermission'
  | 'updateNotificationSettings'
  | 'enableNotifications'
  | 'disableNotifications'
  | 'setKeytagNote'
  | 'setHomeWords'
  | 'setShareCard'
  | 'exportData'
  | 'importData'
  | 'clearAllData'
  | 'updateStreakForJournal'
  | 'updateStreakForDailyCard'
  | 'updateStreakForMeeting'
  | 'updateStreakForStepWork'
  | 'checkAllStreaks'
  | 'getStreak'
  | 'celebrateMilestone'
  | 'getCelebratedMilestones'
  | 'unlockAchievement'
  | 'getUnlockedAchievements'
  | 'completeChallenge'
  | 'getCompletedChallenges'
> = (set, get) => ({
  updateEmergencyAction: (id, updates) =>
    set((state) => ({
      emergencyActions: state.emergencyActions.map((action) => (action.id === id ? { ...action, ...updates } : action)),
    })),

  addContact: (contact) =>
    set((state) => {
      const id = `contact_${Date.now()}_${longIdSuffix()}`
      const nowISO = new Date().toISOString()
      return {
        fellowshipContacts: {
          ...state.fellowshipContacts,
          [id]: { ...contact, id, createdAtISO: nowISO, updatedAtISO: nowISO },
        },
      }
    }),

  updateContact: (id, updates) =>
    set((state) => {
      const existing = state.fellowshipContacts[id]
      if (!existing) return state
      return {
        fellowshipContacts: {
          ...state.fellowshipContacts,
          [id]: { ...existing, ...updates, updatedAtISO: new Date().toISOString() },
        },
      }
    }),

  deleteContact: (id) =>
    set((state) => {
      const { [id]: _removed, ...remaining } = state.fellowshipContacts
      return { fellowshipContacts: remaining }
    }),

  getContacts: () =>
    Object.values(get().fellowshipContacts).sort(
      (a, b) => new Date(b.createdAtISO).getTime() - new Date(a.createdAtISO).getTime(),
    ),

  getEmergencyContacts: () =>
    Object.values(get().fellowshipContacts)
      .filter((contact) => contact.isEmergencyContact)
      .sort((a, b) => new Date(b.createdAtISO).getTime() - new Date(a.createdAtISO).getTime()),

  toggleFavoriteQuote: (quoteId) =>
    set((state) => ({
      favoriteQuotes: state.favoriteQuotes.includes(quoteId)
        ? state.favoriteQuotes.filter((id) => id !== quoteId)
        : [...state.favoriteQuotes, quoteId],
    })),

  isFavoriteQuote: (quoteId) => get().favoriteQuotes.includes(quoteId),

  updateSettings: (updates) => set((state) => ({ settings: { ...state.settings, ...updates } })),

  updateNotificationPermission: (permission) =>
    set((state) => ({
      settings: { ...state.settings, notifications: { ...state.settings.notifications, permission } },
    })),

  updateNotificationSettings: (updates) =>
    set((state) => ({
      settings: { ...state.settings, notifications: { ...state.settings.notifications, ...updates } },
    })),

  enableNotifications: () =>
    set((state) => ({
      settings: { ...state.settings, notifications: { ...state.settings.notifications, enabled: true } },
    })),

  disableNotifications: () =>
    set((state) => ({
      settings: { ...state.settings, notifications: { ...state.settings.notifications, enabled: false } },
    })),

  setKeytagNote: (tagId, text) =>
    set((state) => {
      const { [tagId]: _previous, ...others } = state.keytagNotes
      return { keytagNotes: text.trim() ? { ...others, [tagId]: { text, updatedAtISO: new Date().toISOString() } } : others }
    }),

  setHomeWords: (homeWords) => set({ homeWords }),

  setShareCard: (shareCard) => set({ shareCard }),

  // Encrypted backup only. Restoring an old file must not restart sharing.
  exportData: () => ({ ...get(), sponsorLink: undefined, bmltApiKey: undefined }),

  importData: (data) =>
    set((state) => ({
      ...state,
      profile: data.profile
        ? { ...data.profile, cleanDate: sanitizeCleanDateISO(data.profile.cleanDate) }
        : state.profile,
      stepAnswers: data.stepAnswers
        ? mergeByUpdatedAt(rekeyStepAnswers(state.stepAnswers), rekeyStepAnswers(data.stepAnswers))
        : state.stepAnswers,
      journalDrafts: { ...data.journalDrafts, ...state.journalDrafts },
      lastStepQuestion: { ...data.lastStepQuestion, ...state.lastStepQuestion },
      celebratedMilestones: { ...data.celebratedMilestones, ...state.celebratedMilestones },
      unlockedAchievements: { ...data.unlockedAchievements, ...state.unlockedAchievements },
      dailyCards: data.dailyCards ? mergeByUpdatedAt(state.dailyCards, data.dailyCards) : state.dailyCards,
      journalEntries: data.journalEntries
        ? mergeByUpdatedAt(state.journalEntries, data.journalEntries)
        : state.journalEntries,
      worksheetResponses: data.worksheetResponses
        ? mergeByUpdatedAt(state.worksheetResponses, data.worksheetResponses)
        : state.worksheetResponses,
      fellowshipContacts: data.fellowshipContacts
        ? mergeByUpdatedAt(state.fellowshipContacts, data.fellowshipContacts)
        : state.fellowshipContacts,
      favoriteQuotes: data.favoriteQuotes || state.favoriteQuotes,
      keytagNotes: mergeByUpdatedAt(
        state.keytagNotes,
        Object.fromEntries(Object.entries(data.keytagNotes || {}).filter(([, note]) => typeof note?.text === 'string')),
      ),
      homeWords: state.homeWords || (typeof data.homeWords === 'string' ? data.homeWords : ''),
      shareCard:
        state.shareCard ||
        (typeof data.shareCard?.name === 'string' && typeof data.shareCard.phone === 'string' ? data.shareCard : undefined),
      // A backup from an older version lacks newer settings: keep the current value for anything it doesn't carry.
      settings: data.settings ? { ...state.settings, ...data.settings } : state.settings,
      recoveryPoints: data.recoveryPoints
        ? mergeRecoveryPoints(state.recoveryPoints, data.recoveryPoints)
        : state.recoveryPoints,
    })),

  clearAllData: () => {
    const link = get().sponsorLink
    set(initialRecoveryData)
    // ponytail: best-effort. Local wipe still happens when the network delete fails.
    if (link) void deleteSponsorSnapshot(link).catch(() => {})
  },

  updateStreakForJournal: () => set(streakUpdater('journaling')),
  updateStreakForDailyCard: () => set(streakUpdater('dailyCards')),
  updateStreakForMeeting: () => set(streakUpdater('meetings')),
  updateStreakForStepWork: () => set(streakUpdater('stepWork')),

  checkAllStreaks: () =>
    set((state) => {
      const streaks: Streaks = { ...state.streaks }
      let changed = false
      if (!streaks.recoveryRhythm) {
        streaks.recoveryRhythm = createStreak('recoveryRhythm')
        changed = true
      }
      STREAK_TYPES.forEach((type) => {
        if (isStreakBroken(streaks[type])) {
          streaks[type] = resetStreak(streaks[type])
          changed = true
        }
      })
      return changed ? { streaks } : state
    }),

  getStreak: (type) => get().streaks[type],

  celebrateMilestone: (milestone) =>
    set((state) => ({ celebratedMilestones: { ...state.celebratedMilestones, [milestone.id]: milestone } })),

  getCelebratedMilestones: () => get().celebratedMilestones || {},

  unlockAchievement: (achievement) =>
    set((state) => ({
      unlockedAchievements: { ...state.unlockedAchievements, [achievement.achievementId]: achievement },
    })),

  getUnlockedAchievements: () => get().unlockedAchievements || {},

  completeChallenge: (challengeId, notes) =>
    set((state) => {
      const id = `challenge_${Date.now()}_${longIdSuffix()}`
      return {
        completedChallenges: {
          ...state.completedChallenges,
          [id]: { id, challengeId, completedAtISO: new Date().toISOString(), notes },
        },
      }
    }),

  getCompletedChallenges: () => get().completedChallenges || {},
})