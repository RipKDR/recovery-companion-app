import { createDefaultCopilotSettings, longIdSuffix, shortIdSuffix } from '../state'
import type { Slice } from '../slice-types'
import type {
  AISponsorChat,
  AISponsorMessage,
  AnalyticsEvent,
  PointsTransaction,
  RecoveryPointsSummary,
  Redemption,
} from '../types'

/** Rebuilds the chat object the way the original did: messages/isTyping kept, settings defaulted. */
function chatWith(chat: AISponsorChat | undefined, changes: Partial<AISponsorChat>): AISponsorChat {
  return {
    ...chat,
    messages: chat?.messages || {},
    isTyping: chat?.isTyping || false,
    settings: chat?.settings || createDefaultCopilotSettings(),
    ...changes,
  }
}

export const createEngagementSlice: Slice<
  | 'awardPoints'
  | 'redeemReward'
  | 'exportRecoveryPointsSummary'
  | 'trackAnalyticsEvent'
  | 'getAnalyticsEvents'
  | 'clearOldAnalyticsEvents'
  | 'updateAnalyticsSettings'
  | 'addAISponsorMessage'
  | 'getAISponsorMessages'
  | 'setAISponsorTyping'
  | 'clearAISponsorChat'
  | 'removeAISponsorMessage'
  | 'clearAISponsorMessagesThrough'
  | 'updateCopilotSettings'
  | 'setWeeklyDigest'
  | 'setDetectedPatterns'
  | 'clearWeeklyDigest'
  | 'clearDetectedPatterns'
> = (set, get) => ({
  awardPoints: (input) => {
    if (!input || input.amount <= 0) return
    const id = `points_${Date.now()}_${longIdSuffix()}`
    const transaction: PointsTransaction = {
      id,
      type: 'award',
      amount: input.amount,
      reason: input.reason,
      source: input.source,
      relatedId: input.relatedId,
      timestamp: new Date().toISOString(),
      metadata: input.metadata,
    }
    set((state) => ({
      recoveryPoints: {
        ...state.recoveryPoints,
        balance: {
          current: state.recoveryPoints.balance.current + input.amount,
          lifetimeEarned: state.recoveryPoints.balance.lifetimeEarned + input.amount,
          lifetimeRedeemed: state.recoveryPoints.balance.lifetimeRedeemed,
        },
        transactions: { ...state.recoveryPoints.transactions, [id]: transaction },
      },
    }))
    get().trackAnalyticsEvent('recovery_points_awarded', {
      amount: input.amount,
      source: input.source,
      reason: input.reason,
      relatedId: input.relatedId,
      ...input.metadata,
    })
  },

  redeemReward: (rewardId, notes) => {
    const state = get()
    const reward = state.recoveryPoints.rewards[rewardId]
    if (!reward || !reward.available || state.recoveryPoints.balance.current < reward.cost) return
    const nowISO = new Date().toISOString()
    const transactionId = `points_${Date.now()}_${longIdSuffix()}`
    const redemptionId = `redemption_${Date.now()}_${longIdSuffix()}`
    const transaction: PointsTransaction = {
      id: transactionId,
      type: 'redeem',
      amount: reward.cost,
      reason: `Redeemed ${reward.name}`,
      source: 'redemption',
      relatedId: rewardId,
      timestamp: nowISO,
      metadata: notes ? { notes } : undefined,
    }
    const redemption: Redemption = { id: redemptionId, rewardId, redeemedAtISO: nowISO, notes, transactionId }
    set((current) => ({
      recoveryPoints: {
        ...current.recoveryPoints,
        balance: {
          current: current.recoveryPoints.balance.current - reward.cost,
          lifetimeEarned: current.recoveryPoints.balance.lifetimeEarned,
          lifetimeRedeemed: current.recoveryPoints.balance.lifetimeRedeemed + reward.cost,
        },
        transactions: { ...current.recoveryPoints.transactions, [transactionId]: transaction },
        redemptions: { ...current.recoveryPoints.redemptions, [redemptionId]: redemption },
      },
    }))
    get().trackAnalyticsEvent('recovery_reward_redeemed', { rewardId, cost: reward.cost, notes })
  },

  exportRecoveryPointsSummary: () => {
    const state = get()
    const transactions = Object.values(state.recoveryPoints.transactions || {})
    const awardsBySource: Record<string, number> = {}
    let lastAwardedAt: string | undefined
    let lastRedeemedAt: string | undefined
    transactions.forEach((transaction) => {
      if (transaction.type === 'award') {
        awardsBySource[transaction.source] = (awardsBySource[transaction.source] || 0) + transaction.amount
        if (!lastAwardedAt || transaction.timestamp > lastAwardedAt) lastAwardedAt = transaction.timestamp
      } else if (transaction.type === 'redeem' && (!lastRedeemedAt || transaction.timestamp > lastRedeemedAt)) {
        lastRedeemedAt = transaction.timestamp
      }
    })
    const summary: RecoveryPointsSummary = {
      currentBalance: state.recoveryPoints.balance.current,
      lifetimeEarned: state.recoveryPoints.balance.lifetimeEarned,
      lifetimeRedeemed: state.recoveryPoints.balance.lifetimeRedeemed,
      transactionCount: transactions.length,
      awardsBySource,
      lastAwardedAt,
      lastRedeemedAt,
    }
    get().trackAnalyticsEvent('recovery_points_summary_exported', {
      transactionCount: summary.transactionCount,
      currentBalance: summary.currentBalance,
      lifetimeEarned: summary.lifetimeEarned,
      lifetimeRedeemed: summary.lifetimeRedeemed,
    })
    return summary
  },

  trackAnalyticsEvent: (type, metadata) => {
    if (!get().settings.analytics.enabled) return
    const id = `analytics_${Date.now()}_${longIdSuffix()}`
    const event: AnalyticsEvent = { id, type, timestamp: new Date().toISOString(), metadata }
    set((state) => ({ analyticsEvents: { ...state.analyticsEvents, [id]: event } }))
  },

  getAnalyticsEvents: () => get().analyticsEvents || {},

  clearOldAnalyticsEvents: () =>
    set((state) => {
      // Clamped as Settings clamps it, so a half-typed "1" left in the field can't wipe the counts.
      const days = Math.min(365, Math.max(7, state.settings.analytics.retentionDays || 90))
      const cutoff = new Date()
      cutoff.setDate(cutoff.getDate() - days)
      const cutoffISO = cutoff.toISOString()
      const kept: Record<string, AnalyticsEvent> = {}
      for (const [id, event] of Object.entries(state.analyticsEvents || {})) {
        if (event.timestamp >= cutoffISO) kept[id] = event
      }
      return { analyticsEvents: kept }
    }),

  updateAnalyticsSettings: (updates) =>
    set((state) => ({ settings: { ...state.settings, analytics: { ...state.settings.analytics, ...updates } } })),

  addAISponsorMessage: (message) => {
    const id = `msg_${Date.now()}_${shortIdSuffix()}`
    const nowISO = new Date().toISOString()
    // Keep settings/digest/patterns: the original replaced the whole chat object here and lost them (bug fixed).
    set((state) => ({
      aiSponsorChat: {
        ...state.aiSponsorChat,
        messages: { ...state.aiSponsorChat?.messages, [id]: { id, timestamp: nowISO, ...message } },
        isTyping: state.aiSponsorChat?.isTyping || false,
        lastMessageTimestamp: nowISO,
      },
    }))
    if (get().settings.analytics.enabled) {
      const eventType = message.role === 'user' ? 'ai_sponsor_message_sent' : 'ai_sponsor_message_received'
      get().trackAnalyticsEvent(eventType, { messageLength: message.content.length })
    }
  },

  getAISponsorMessages: () =>
    Object.values(get().aiSponsorChat?.messages || {}).sort(
      (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime(),
    ),

  setAISponsorTyping: (isTyping) =>
    set((state) => ({
      aiSponsorChat: { ...state.aiSponsorChat, messages: state.aiSponsorChat?.messages || {}, isTyping },
    })),

  clearAISponsorChat: () =>
    set({
      aiSponsorChat: {
        messages: {},
        isTyping: false,
        settings: get().aiSponsorChat?.settings || createDefaultCopilotSettings(),
      },
    }),

  removeAISponsorMessage: (id) =>
    set((state) => {
      const kept: Record<string, AISponsorMessage> = {}
      for (const [key, message] of Object.entries(state.aiSponsorChat?.messages || {})) {
        if (key !== id) kept[key] = message
      }
      return { aiSponsorChat: chatWith(state.aiSponsorChat, { messages: kept }) }
    }),

  clearAISponsorMessagesThrough: (cutoffISO) =>
    set((state) => {
      const kept: Record<string, AISponsorMessage> = {}
      for (const [key, message] of Object.entries(state.aiSponsorChat?.messages || {})) {
        if (message.timestamp > cutoffISO) kept[key] = message
      }
      return { aiSponsorChat: chatWith(state.aiSponsorChat, { messages: kept, isTyping: false }) }
    }),

  updateCopilotSettings: (updates) =>
    set((state) => ({
      aiSponsorChat: {
        ...state.aiSponsorChat,
        messages: state.aiSponsorChat?.messages || {},
        isTyping: state.aiSponsorChat?.isTyping || false,
        settings: { ...state.aiSponsorChat?.settings, ...updates },
      },
    })),

  setWeeklyDigest: (weeklyDigest) => set((state) => ({ aiSponsorChat: chatWith(state.aiSponsorChat, { weeklyDigest }) })),

  setDetectedPatterns: (detectedPatterns) =>
    set((state) => ({ aiSponsorChat: chatWith(state.aiSponsorChat, { detectedPatterns }) })),

  clearWeeklyDigest: () =>
    set((state) => ({ aiSponsorChat: chatWith(state.aiSponsorChat, { weeklyDigest: undefined }) })),

  clearDetectedPatterns: () =>
    set((state) => ({ aiSponsorChat: chatWith(state.aiSponsorChat, { detectedPatterns: undefined }) })),
})
