import { createDefaultRecoveryPoints } from '@/lib/points'
import { createStreak } from '@/lib/streaks'
import { parseCleanDate, sanitizeCleanDateISO } from '@/lib/time'
import {
  STORE_VERSION,
  createDefaultAnalyticsSettings,
  createDefaultGarden,
  createDefaultNotificationSettings,
  createDefaultSettings,
  createDefaultStreaks,
  type RecoveryData,
} from './state'
import { rekeyStepAnswers } from './step-answer-key'
import type { AnalyticsSettings, DailyCard, NotificationSettings, PointsBalance, RecoveryPoints, Settings, Streaks } from './types'

type LegacySettings = Partial<Omit<Settings, 'notifications' | 'analytics'>> & {
  notifications?: Partial<NotificationSettings>
  analytics?: AnalyticsSettings
}

type LegacyDailyCard = Omit<DailyCard, 'middayCompleted'> & { middayCompleted?: boolean }

/** Shape of persisted state from any earlier version: every field may be missing. */
export type PersistedRecoveryState = Omit<
  Partial<RecoveryData>,
  'settings' | 'streaks' | 'dailyCards' | 'recoveryPoints'
> & {
  settings?: LegacySettings
  streaks?: Partial<Streaks>
  dailyCards?: Record<string, LegacyDailyCard>
  recoveryPoints?: Partial<Omit<RecoveryPoints, 'balance'>> & { balance?: Partial<PointsBalance> }
  /** Fake sponsor connection, removed in version 11. */
  sponsorRelationships?: unknown
  sharedItems?: unknown
  sponsorMessages?: unknown
  sponsorSummaries?: unknown
}

type Migration = (state: PersistedRecoveryState) => PersistedRecoveryState

function ensureRecoveryRhythmStreak(state: PersistedRecoveryState) {
  if (!state.streaks) state.streaks = createDefaultStreaks()
  else if (!state.streaks.recoveryRhythm) state.streaks.recoveryRhythm = createStreak('recoveryRhythm')
}

const migrations: Record<number, Migration> = {
  1: (state) => state,
  2: (state) => {
    ensureRecoveryRhythmStreak(state)
    return state
  },
  3: (state) => {
    if (!state.settings) {
      state.settings = createDefaultSettings()
    } else if (!state.settings.notifications) {
      state.settings.notifications = createDefaultNotificationSettings()
    } else {
      const notifications = state.settings.notifications
      if (!notifications.middayPulseCheck) notifications.middayPulseCheck = { enabled: false, time: '14:00' }
      if (!notifications.jitaiNotifications) {
        notifications.jitaiNotifications = { enabled: true, respectQuietHours: true, maxPerDay: 3 }
      }
      if (!notifications.meetingReminders) {
        notifications.meetingReminders = { enabled: false, minutesBefore: [15, 30, 60], respectQuietHours: true }
      }
    }
    return state
  },
  4: (state) => {
    if (!state.celebratedMilestones) state.celebratedMilestones = {}
    return state
  },
  5: (state) => {
    if (!state.unlockedAchievements) state.unlockedAchievements = {}
    return state
  },
  6: (state) => {
    if (!state.completedChallenges) state.completedChallenges = {}
    return state
  },
  7: (state) => {
    if (state.settings && state.settings.enableVoiceRecording === undefined) state.settings.enableVoiceRecording = false
    return state
  },
  8: (state) => {
    if (!state.analyticsEvents) state.analyticsEvents = {}
    if (state.settings && !state.settings.analytics) state.settings.analytics = createDefaultAnalyticsSettings()
    return state
  },
  9: (state) => {
    if (!state.recoveryPoints) {
      state.recoveryPoints = createDefaultRecoveryPoints()
      return state
    }
    const defaults = createDefaultRecoveryPoints()
    const points = state.recoveryPoints
    points.balance = {
      current: points.balance?.current ?? defaults.balance.current,
      lifetimeEarned: points.balance?.lifetimeEarned ?? defaults.balance.lifetimeEarned,
      lifetimeRedeemed: points.balance?.lifetimeRedeemed ?? defaults.balance.lifetimeRedeemed,
    }
    points.transactions = points.transactions || {}
    points.redemptions = points.redemptions || {}
    points.rewards = { ...defaults.rewards, ...(points.rewards || {}) }
    return state
  },
  10: (state) => {
    ensureRecoveryRhythmStreak(state)
    if (state.dailyCards) {
      const cards: Record<string, LegacyDailyCard> = {}
      Object.entries(state.dailyCards).forEach(([date, card]) => {
        cards[date] = { ...card, middayCompleted: card.middayCompleted ?? false }
      })
      state.dailyCards = cards
    }
    if (state.settings?.notifications && !state.settings.notifications.middayPulseCheck) {
      state.settings.notifications.middayPulseCheck = { enabled: false, time: '14:00' }
    }
    return state
  },
  11: (state) => {
    state.stepAnswers = rekeyStepAnswers(state.stepAnswers)
    delete state.sponsorRelationships
    delete state.sharedItems
    delete state.sponsorMessages
    delete state.sponsorSummaries
    try {
      for (const key of Object.keys(localStorage)) {
        if (key.startsWith('sponsor_secret_') || key.startsWith('sponsor_salt_')) localStorage.removeItem(key)
      }
    } catch {
      // Storage blocked. Leftover keys are harmless.
    }
    return state
  },
  12: (state) => {
    if (state.profile && !parseCleanDate(state.profile.cleanDate)) {
      state.profile = { ...state.profile, cleanDate: sanitizeCleanDateISO(state.profile.cleanDate) }
      if (state.celebratedMilestones) {
        state.celebratedMilestones = Object.fromEntries(
          Object.entries(state.celebratedMilestones).filter(([id]) => !id.startsWith('sobriety-')),
        )
      }
    }
    return state
  },
  13: (state) => {
    if (state.settings) {
      if (state.settings.discreetMode === undefined) state.settings.discreetMode = false
      if (state.settings.keyringFeedback === undefined) state.settings.keyringFeedback = 'jingle'
    }
    return state
  },
  14: (state) => {
    if (!state.reflections) state.reflections = {}
    if (!state.reflectionDrafts) state.reflectionDrafts = {}
    if (!state.dailyNotes) state.dailyNotes = {}
    if (!state.keepsakes) state.keepsakes = {}
    return state
  },
  15: (state) => {
    if (!state.garden) state.garden = createDefaultGarden()
    if (!state.readingDays) state.readingDays = []
    return state
  },
}

/** Only an absent version means an unversioned legacy record. */
export function savedVersion(record: object): number {
  if (!('version' in record)) return 0
  const { version } = record
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 0 || version > STORE_VERSION) {
    throw new Error('Unsupported data version')
  }
  return version
}

/** Runs every migration after the state's own `version` field, up to STORE_VERSION. */
export function migrateState(persisted: PersistedRecoveryState): PersistedRecoveryState {
  const fromVersion = savedVersion(persisted)
  if (fromVersion === STORE_VERSION) return persisted
  let state = { ...persisted }
  for (let version = fromVersion + 1; version <= STORE_VERSION; version++) {
    const migration = migrations[version]
    if (migration) {
      state = migration(state)
      state.version = version
    }
  }
  return state
}
