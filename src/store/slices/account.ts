import { deleteSponsorSnapshot } from '@/lib/sponsor-link/client'
import { BASELINE } from '@/lib/unlocks'
import { closeMailbox } from '@/lib/voice-link/client'
import { createStreak, isStreakBroken, recordStreakActivity, resetStreak } from '@/lib/streaks'
import { clearMedia } from '@/lib/media'
import { NA_LIST_KEY, ONLINE_LIST_KEY, storageManager } from '@/lib/storage'
import { sanitizeCleanDateISO } from '@/lib/time'
import { createDefaultCopilotSettings, initialRecoveryData, longIdSuffix } from '../state'
import { mergeBooks } from '../step-books'
import { backupMeetings, restoreMeetings } from '../meeting-backup'
import type { Slice } from '../slice-types'
import type { AISponsorChat, AISponsorMessage, DailyCard, DailyNote, FoundKeepsake, Garden, HardDayPlan, RecoveryPoints, Reflection, ReflectionDraft, RoomSession, StreakType, Streaks } from '../types'

// A restored edit keeps both versions, but importing the same file twice adds nothing.
function mergePlans(plans: HardDayPlan[]) {
  const unique = new Map<string, HardDayPlan>()
  for (const plan of plans) {
    const key = JSON.stringify([plan.date, plan.name, plan.person, plan.meeting])
    if (!unique.has(key)) unique.set(key, plan)
  }
  return [...unique.values()]
}

/** A backup file is untrusted, and the chat screen sorts and prints these. */
function isChatMessage(value: unknown): value is AISponsorMessage {
  const message = value as Partial<AISponsorMessage> | null
  return (
    typeof message?.id === 'string' &&
    (message.role === 'user' || message.role === 'assistant') &&
    typeof message.content === 'string' &&
    typeof message.timestamp === 'string'
  )
}

/** The chat comes back. What may be sent stays this phone's choice, except that a saved opt-out is kept. */
function restoreChat(current: AISponsorChat, saved?: AISponsorChat): AISponsorChat {
  const messages = Object.fromEntries(Object.values(saved?.messages ?? {}).filter(isChatMessage).map((message) => [message.id, message]))
  const optOuts = Object.entries(saved?.settings ?? {}).filter(([key, value]) => key.startsWith('include') && value === false)
  return {
    ...current,
    messages: { ...messages, ...current?.messages },
    settings: { ...createDefaultCopilotSettings(), ...current?.settings, ...Object.fromEntries(optOuts) },
    weeklyDigest: current?.weeklyDigest ?? saved?.weeklyDigest,
    detectedPatterns: current?.detectedPatterns ?? saved?.detectedPatterns,
  }
}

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

/** Everything grown on either phone. What is planted here stays put; the backup fills the empty plots. */
function mergeGardens(local: Garden, incoming: Garden | undefined): Garden {
  if (!incoming) return local
  const planted = new Set(Object.values(local.plots))
  const plots = { ...local.plots }
  for (const [plot, seed] of Object.entries(incoming.plots ?? {})) if (!plots[plot] && !planted.has(seed)) plots[plot] = seed
  const standing = [...local.standing]
  for (const tree of incoming.standing ?? []) if (!standing.some((other) => other.cleanDateISO === tree.cleanDateISO)) standing.push(tree)
  return { seeds: { ...local.seeds, ...incoming.seeds }, visitors: { ...local.visitors, ...incoming.visitors }, plots, standing }
}

/** Found on either phone is found, on the earlier day; seen on either is seen. A new phone finds things again before a restore. */
function mergeKeepsakes(local: Record<string, FoundKeepsake>, incoming: Record<string, FoundKeepsake>): Record<string, FoundKeepsake> {
  const merged = { ...local }
  Object.entries(incoming).forEach(([id, record]) => {
    const existing = merged[id]
    if (!existing) {
      merged[id] = record
      return
    }
    const first = Date.parse(record.foundAtISO) < Date.parse(existing.foundAtISO) ? record : existing
    merged[id] = { ...first, seenAtISO: existing.seenAtISO ?? record.seenAtISO }
  })
  return merged
}

/** True when `part` is already in `whole` as whole words in order, however they are spaced. */
function holds(whole: string, part: string): boolean {
  const spaced = (text: string) => ` ${text.trim().split(/\s+/).join(' ')} `
  return !part.trim() || spaced(whole).includes(spaced(part))
}

/** The member's words from both sides. Only what this phone does not hold is added, so restoring a file again changes nothing. */
function mergeWords(mine = '', theirs = '', gap = '\n\n'): string {
  if (holds(mine, theirs)) return mine
  if (holds(theirs, mine)) return theirs
  return [mine, ...theirs.split(gap).filter((part) => !holds(mine, part))].join(gap)
}

/** A page per day. Each part keeps the words from both; neither side's page replaces the other. */
function mergeDailyNotes(local: Record<string, DailyNote>, incoming: Record<string, DailyNote>): Record<string, DailyNote> {
  const merged = { ...local }
  for (const [date, theirs] of Object.entries(incoming)) {
    const mine = merged[date]
    merged[date] = mine
      ? {
          date,
          readingTitle: mergeWords(mine.readingTitle, theirs.readingTitle, ' / '),
          share: mergeWords(mine.share, theirs.share),
          reflection: mergeWords(mine.reflection, theirs.reflection),
          updatedAtISO: Date.parse(theirs.updatedAtISO) > Date.parse(mine.updatedAtISO) ? theirs.updatedAtISO : mine.updatedAtISO,
        }
      : theirs
  }
  return merged
}

/**
 * The newer version stays in its place. When the older has words the newer does not, it stays too, beside it. Its id comes
 * from when it was written, so restoring a file again adds nothing.
 */
function mergeReflections(local: Record<string, Reflection>, incoming: Record<string, Reflection>): Record<string, Reflection> {
  const merged = mergeByUpdatedAt(local, incoming)
  for (const [id, theirs] of Object.entries(incoming)) {
    const mine = local[id], newer = merged[id]
    if (!mine || !newer) continue
    const older = newer === mine ? theirs : mine
    const copyId = `${id}_${Date.parse(older.updatedAtISO)}`
    const nothingLost = (['spoke', 'share', 'label'] as const).every((part) => holds(newer[part] ?? '', older[part] ?? ''))
    if (!nothingLost && !merged[copyId]) merged[copyId] = { ...older, id: copyId }
  }
  return merged
}

/** An unfinished meeting on this phone stays the one in hand, and gains any lines only the backup has. */
function mergeRooms(local: RoomSession | undefined, incoming: RoomSession | undefined): RoomSession | undefined {
  if (!local || !incoming) return local ?? incoming
  const theirs = [...incoming.lines, incoming.draft?.trim() ?? ''].filter(Boolean)
  return { ...local, lines: [...new Set([...local.lines, ...theirs])], share: mergeWords(local.share, incoming.share) }
}

/** A draft with words keeps them, its day and its meeting, and gains the backup's words. A blank one gives way. */
function mergeReflectionDrafts(local: Record<string, ReflectionDraft>, incoming: Record<string, ReflectionDraft>): Record<string, ReflectionDraft> {
  const merged = { ...local }
  for (const [key, theirs] of Object.entries(incoming)) {
    const mine = merged[key]
    merged[key] = [mine?.spoke, mine?.share, mine?.label].some((text) => text?.trim())
      ? {
          ...mine,
          spoke: mergeWords(mine.spoke, theirs.spoke),
          share: mergeWords(mine.share, theirs.share) || undefined,
          label: mergeWords(mine.label, theirs.label, ' / ') || undefined,
        }
      : theirs
  }
  return merged
}

/** The record is a card per day. Keep the saved parts from both, and never discard local drafts on restore. */
function mergeDailyCards(local: Record<string, DailyCard>, incoming: Record<string, DailyCard>): Record<string, DailyCard> {
  const merged = { ...local }
  for (const [id, record] of Object.entries(incoming)) {
    const mine = merged[id]
    if (!mine) { merged[id] = record; continue }
    const stamp = (card: DailyCard) => {
      const value = Date.parse(card.updatedAtISO)
      return Number.isFinite(value) ? value : 0
    }
    const newest = stamp(record) > stamp(mine) ? record : mine
    const older = newest === record ? mine : record
    const card: DailyCard = { ...newest, gratitudeItems: newest.gratitudeItems ?? older.gratitudeItems }
    if (!card.morningCompleted && older.morningCompleted) Object.assign(card, {
      morningCompleted: true, morningIntention: older.morningIntention, morningIntentionCustom: older.morningIntentionCustom, morningReminder: older.morningReminder,
    })
    if (!card.middayCompleted && older.middayCompleted) Object.assign(card, { middayCompleted: true, middayPulseCheck: older.middayPulseCheck })
    if (!card.eveningCompleted && older.eveningCompleted) Object.assign(card, {
      eveningCompleted: true, eveningStayedClean: older.eveningStayedClean, eveningStayedConnected: older.eveningStayedConnected,
      eveningGratitude: older.eveningGratitude, eveningImprovement: older.eveningImprovement,
    })
    // Local drafts win. A draft from the backup only returns for a part that isn't saved yet.
    const drafts = { ...record.checkInDrafts }
    if (card.morningCompleted) delete drafts.morning
    if (card.middayCompleted) delete drafts.midday
    if (card.eveningCompleted) delete drafts.evening
    Object.assign(drafts, mine.checkInDrafts)
    card.checkInDrafts = Object.keys(drafts).length ? drafts : undefined
    merged[id] = card
  }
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
  | 'saveHardDayPlan'
  | 'addContact'
  | 'updateContact'
  | 'deleteContact'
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

  saveHardDayPlan: (plan, previous) =>
    set((state) => {
      const remaining = state.hardDayPlans.filter((item) => item !== previous)
      return { hardDayPlans: plan ? mergePlans([...remaining, plan]) : remaining }
    }),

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
      if (state.settings.talkContactId !== id) return { fellowshipContacts: remaining }
      return { fellowshipContacts: remaining, settings: { ...state.settings, talkContactId: undefined } }
    }),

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
  exportData: () => ({
    ...backupMeetings(get()), sponsorLink: undefined, voiceLinks: {},
    copingToolUsage: Object.fromEntries(Object.entries(get().copingToolUsage ?? {}).filter(([, entry]) => entry?.toolName !== 'Ride it out')),
  }),

  importData: (data) =>
    set((state) => ({
      ...state,
      // Missing restored details fill gaps; current profile choices remain.
      profile: state.profile
        ? { ...data.profile, ...state.profile, cleanDate: sanitizeCleanDateISO(state.profile.cleanDate) }
        : data.profile ? { ...data.profile, cleanDate: sanitizeCleanDateISO(data.profile.cleanDate) } : undefined,
      ...restoreMeetings(state, data),
      ...mergeBooks(state, data),
      aiSponsorChat: restoreChat(state.aiSponsorChat, data.aiSponsorChat),
      voiceNotes: mergeByUpdatedAt(state.voiceNotes, data.voiceNotes ?? {}),
      journalDrafts: { ...data.journalDrafts, ...state.journalDrafts },
      reflections: mergeReflections(state.reflections, data.reflections ?? {}),
      reflectionDrafts: mergeReflectionDrafts(state.reflectionDrafts, data.reflectionDrafts ?? {}),
      dailyNotes: mergeDailyNotes(state.dailyNotes, data.dailyNotes ?? {}),
      avatar: state.avatar ?? data.avatar,
      keepsakes: mergeKeepsakes(state.keepsakes, data.keepsakes ?? {}),
      garden: mergeGardens(state.garden, data.garden),
      room: mergeRooms(state.room, data.room),
      readingDays: [...new Set([...(data.readingDays ?? []), ...state.readingDays])].sort(),
      // What a backup brings back was reached before, so it is not news: without the baseline it is recorded silently.
      celebratedMilestones: Object.fromEntries(
        Object.entries({ ...data.celebratedMilestones, ...state.celebratedMilestones }).filter(([id]) => id !== BASELINE),
      ),
      unlockedAchievements: { ...data.unlockedAchievements, ...state.unlockedAchievements },
      dailyCards: data.dailyCards ? mergeDailyCards(state.dailyCards, data.dailyCards) : state.dailyCards,
      journalEntries: data.journalEntries
        ? mergeByUpdatedAt(state.journalEntries, data.journalEntries)
        : state.journalEntries,
      worksheetResponses: data.worksheetResponses
        ? mergeByUpdatedAt(state.worksheetResponses, data.worksheetResponses)
        : state.worksheetResponses,
      hardDayPlans: mergePlans([...state.hardDayPlans, ...(data.hardDayPlans ?? [])]),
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
      // Existing choices win. Recovered data can never enable background work.
      settings: data.settings ? {
        ...(state.onboardingComplete ? state.settings : { ...state.settings, ...data.settings }),
        discreetMode: state.settings.discreetMode || (!state.onboardingComplete && data.settings.discreetMode === true),
        meetingPlace: state.settings.meetingPlace,
        meetingPlan: state.settings.meetingPlan,
        notifications: state.settings.notifications,
        analytics: state.settings.analytics,
        // A background kept on the old phone comes across when none has been chosen on this one.
        scene: state.settings.scene ?? data.settings.scene,
      } : state.settings,
      recoveryPoints: data.recoveryPoints
        ? mergeRecoveryPoints(state.recoveryPoints, data.recoveryPoints)
        : state.recoveryPoints,
    })),

  clearAllData: () => {
    const link = get().sponsorLink
    const voiceLinks = Object.values(get().voiceLinks)
    // Zustand merges by default: explicitly clear optional fields that older snapshots may carry.
    set({ ...initialRecoveryData, safetyPlan: undefined, meetingCache: undefined, bmltApiRoot: undefined, bmltApiKey: undefined })
    // NA's public meeting lists are nobody's private data, but "delete everything" leaves nothing behind.
    for (const key of [NA_LIST_KEY, ONLINE_LIST_KEY]) void storageManager.removeItem(key).catch(() => {})
    void clearMedia().catch(() => {})
    // ponytail: best-effort. Local wipe still happens when the network delete fails.
    if (link) void deleteSponsorSnapshot(link).catch(() => {})
    for (const voiceLink of voiceLinks) void closeMailbox(voiceLink)
    try {
      localStorage.removeItem('rc-ride')
      localStorage.removeItem('rc-puzzle')
      localStorage.removeItem('rc-voice-kept')
      localStorage.removeItem('rc-voice-removed')
    } catch {
      // Recovery metadata and removal tombstones leave with everything else.
    }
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
