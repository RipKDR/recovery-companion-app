import { shortIdSuffix } from '../state'
import type { Slice } from '../slice-types'
import type { RecoveryScene, SceneUsage, SharedItem, SponsorMessage, SponsorRelationship, SponsorSummary } from '../types'

function byUpdatedDesc(a: RecoveryScene, b: RecoveryScene): number {
  return new Date(b.updatedAtISO).getTime() - new Date(a.updatedAtISO).getTime()
}

export const createConnectionSlice: Slice<
  | 'createRecoveryScene'
  | 'updateRecoveryScene'
  | 'deleteRecoveryScene'
  | 'getRecoveryScene'
  | 'getAllRecoveryScenes'
  | 'getActiveRecoveryScenes'
  | 'activateScene'
  | 'completeSceneAction'
  | 'recordSceneOutcome'
  | 'getScenesForTime'
  | 'getScenesForContext'
  | 'generateSponsorCode'
  | 'connectToSponsor'
  | 'acceptConnection'
  | 'revokeConnection'
  | 'getActiveRelationships'
  | 'getRelationshipByCode'
  | 'shareItem'
  | 'revokeSharing'
  | 'getSharedItems'
  | 'isItemShared'
  | 'getSharedItemsForItem'
  | 'markSharedItemViewed'
  | 'sendSponsorMessage'
  | 'getMessages'
  | 'markMessageRead'
  | 'generateWeeklySummary'
  | 'sendSummaryToSponsor'
> = (set, get) => ({
  createRecoveryScene: (scene) => {
    const id = `scene_${Date.now()}_${shortIdSuffix()}`
    const nowISO = new Date().toISOString()
    const created: RecoveryScene = { ...scene, id, createdAtISO: nowISO, updatedAtISO: nowISO, usageCount: 0 }
    set((state) => ({ recoveryScenes: { ...(state.recoveryScenes || {}), [id]: created } }))
    return id
  },

  updateRecoveryScene: (id, updates) =>
    set((state) => {
      const existing = state.recoveryScenes?.[id]
      if (!existing) return state
      return {
        recoveryScenes: {
          ...(state.recoveryScenes || {}),
          [id]: { ...existing, ...updates, updatedAtISO: new Date().toISOString() },
        },
      }
    }),

  deleteRecoveryScene: (id) =>
    set((state) => {
      const { [id]: _removed, ...remaining } = state.recoveryScenes || {}
      return { recoveryScenes: remaining }
    }),

  getRecoveryScene: (id) => get().recoveryScenes?.[id],

  getAllRecoveryScenes: () => Object.values(get().recoveryScenes || {}).sort(byUpdatedDesc),

  getActiveRecoveryScenes: () =>
    Object.values(get().recoveryScenes || {})
      .filter((scene) => scene.active)
      .sort(byUpdatedDesc),

  activateScene: (sceneId, activationType) => {
    const scene = get().recoveryScenes?.[sceneId]
    if (!scene) throw new Error(`Scene ${sceneId} not found`)
    const usageId = `usage_${Date.now()}_${shortIdSuffix()}`
    const nowISO = new Date().toISOString()
    const usage: SceneUsage = { id: usageId, sceneId, activatedAtISO: nowISO, activationType, actionsCompleted: [] }
    set((state) => ({
      recoveryScenes: {
        ...(state.recoveryScenes || {}),
        [sceneId]: { ...scene, usageCount: scene.usageCount + 1, lastUsedISO: nowISO, updatedAtISO: nowISO },
      },
      sceneUsages: { ...(state.sceneUsages || {}), [usageId]: usage },
    }))
    return usageId
  },

  completeSceneAction: (usageId, action) =>
    set((state) => {
      const usage = state.sceneUsages?.[usageId]
      if (!usage) return state
      const actionsCompleted = usage.actionsCompleted.includes(action)
        ? usage.actionsCompleted
        : [...usage.actionsCompleted, action]
      return { sceneUsages: { ...(state.sceneUsages || {}), [usageId]: { ...usage, actionsCompleted } } }
    }),

  recordSceneOutcome: (usageId, outcome, notes) =>
    set((state) => {
      const usage = state.sceneUsages?.[usageId]
      if (!usage) return state
      return { sceneUsages: { ...(state.sceneUsages || {}), [usageId]: { ...usage, outcome, notes } } }
    }),

  getScenesForTime: (time) => {
    const day = time.getDay()
    const clock = `${String(time.getHours()).padStart(2, '0')}:${String(time.getMinutes()).padStart(2, '0')}`
    return get()
      .getActiveRecoveryScenes()
      .filter((scene) => {
        if (!scene.timeTriggers) return false
        const { dayOfWeek, timeRange } = scene.timeTriggers
        if (dayOfWeek && !dayOfWeek.includes(day)) return false
        if (timeRange && (clock < timeRange.start || clock > timeRange.end)) return false
        return true
      })
  },

  getScenesForContext: (_mood, _craving, contextTags) => {
    const activeScenes = get().getActiveRecoveryScenes()
    if (!contextTags || contextTags.length === 0) return []
    const tags = contextTags.map((tag) => tag.toLowerCase())
    return activeScenes.filter((scene) =>
      scene.triggers
        .map((trigger) => trigger.toLowerCase())
        .some((trigger) => tags.some((tag) => tag.includes(trigger) || trigger.includes(tag))),
    )
  },

  generateSponsorCode: () => {
    const code = Math.floor(100000 + Math.random() * 900000).toString()
    const profile = get().profile
    const relationship: SponsorRelationship = {
      id: `relationship_${Date.now()}_${shortIdSuffix()}`,
      sponsorId: profile?.id || `user_${Date.now()}`,
      sponsorCode: code,
      role: 'sponsor',
      status: 'pending',
      createdAtISO: new Date().toISOString(),
      sponsorName: profile?.name,
      sponsorPhone: profile?.sponsorPhone,
    }
    set((state) => ({ sponsorRelationships: { ...(state.sponsorRelationships || {}), [relationship.id]: relationship } }))
    return code
  },

  connectToSponsor: async (code, sponseeName) => {
    const state = get()
    const sponsorSide = Object.values(state.sponsorRelationships || {}).find(
      (relationship) => relationship.sponsorCode === code && relationship.status === 'pending',
    )
    if (!sponsorSide) throw new Error('Invalid sponsor code. Please check and try again.')
    const profile = state.profile
    const sponseeId = profile?.id || `user_${Date.now()}`
    const sponseeSide: SponsorRelationship = {
      id: `relationship_${Date.now()}_${shortIdSuffix()}`,
      sponsorId: sponsorSide.sponsorId,
      sponsorCode: code,
      sponseeId,
      role: 'sponsee',
      status: 'pending',
      createdAtISO: new Date().toISOString(),
      sponsorName: sponsorSide.sponsorName,
      sponsorPhone: sponsorSide.sponsorPhone,
    }
    const updatedSponsorSide = { ...sponsorSide, sponseeId, sponseeName: sponseeName || profile?.name }
    set((current) => ({
      sponsorRelationships: {
        ...(current.sponsorRelationships || {}),
        [sponsorSide.id]: updatedSponsorSide,
        [sponseeSide.id]: sponseeSide,
      },
    }))
  },

  acceptConnection: (relationshipId) => {
    const nowISO = new Date().toISOString()
    set((state) => {
      const relationships = state.sponsorRelationships || {}
      const target = relationships[relationshipId]
      if (!target) return state
      const updated: Record<string, SponsorRelationship> = {}
      Object.values(relationships).forEach((relationship) => {
        const sameConnection =
          relationship.sponsorCode === target.sponsorCode &&
          (relationship.id === relationshipId || relationship.sponsorId === target.sponsorId)
        updated[relationship.id] = sameConnection
          ? { ...relationship, status: 'active', acceptedAtISO: nowISO }
          : relationship
      })
      return { sponsorRelationships: updated }
    })
  },

  revokeConnection: (relationshipId) => {
    const nowISO = new Date().toISOString()
    set((state) => {
      const relationships = state.sponsorRelationships || {}
      const target = relationships[relationshipId]
      if (!target) return state
      const updated: Record<string, SponsorRelationship> = {}
      Object.values(relationships).forEach((relationship) => {
        updated[relationship.id] =
          relationship.sponsorCode === target.sponsorCode
            ? { ...relationship, status: 'revoked', revokedAtISO: nowISO }
            : relationship
      })
      return { sponsorRelationships: updated }
    })
  },

  getActiveRelationships: () =>
    Object.values(get().sponsorRelationships || {}).filter((relationship) => relationship.status === 'active'),

  getRelationshipByCode: (code) =>
    Object.values(get().sponsorRelationships || {}).find((relationship) => relationship.sponsorCode === code),

  shareItem: (itemType, itemId, relationshipId, version) => {
    const item: SharedItem = {
      id: `shared_${Date.now()}_${shortIdSuffix()}`,
      itemType,
      itemId,
      relationshipId,
      sharedAtISO: new Date().toISOString(),
      version,
    }
    set((state) => ({ sharedItems: { ...(state.sharedItems || {}), [item.id]: item } }))
  },

  revokeSharing: (sharedItemId) => {
    const nowISO = new Date().toISOString()
    set((state) => {
      const items = state.sharedItems || {}
      const item = items[sharedItemId]
      return item ? { sharedItems: { ...items, [sharedItemId]: { ...item, revokedAtISO: nowISO } } } : state
    })
  },

  getSharedItems: (relationshipId) =>
    Object.values(get().sharedItems || {}).filter(
      (item) => item.relationshipId === relationshipId && !item.revokedAtISO,
    ),

  isItemShared: (itemType, itemId, relationshipId) =>
    Object.values(get().sharedItems || {}).some(
      (item) =>
        item.itemType === itemType && item.itemId === itemId && item.relationshipId === relationshipId && !item.revokedAtISO,
    ),

  getSharedItemsForItem: (itemType, itemId) =>
    Object.values(get().sharedItems || {}).filter(
      (item) => item.itemType === itemType && item.itemId === itemId && !item.revokedAtISO,
    ),

  markSharedItemViewed: (sharedItemId) => {
    const nowISO = new Date().toISOString()
    set((state) => {
      const items = state.sharedItems || {}
      const item = items[sharedItemId]
      return item ? { sharedItems: { ...items, [sharedItemId]: { ...item, lastViewedAtISO: nowISO } } } : state
    })
  },

  sendSponsorMessage: async (relationshipId, contentCiphertext, nonce) => {
    const state = get()
    const senderId = state.profile?.id || `user_${Date.now()}`
    const relationship = state.sponsorRelationships?.[relationshipId]
    if (!relationship) throw new Error('Relationship not found')
    const message: SponsorMessage = {
      id: `msg_${Date.now()}_${shortIdSuffix()}`,
      threadId: relationshipId,
      relationshipId,
      senderId,
      recipientId: relationship.role === 'sponsor' ? relationship.sponseeId || '' : relationship.sponsorId,
      contentCiphertext,
      nonce: nonce || '',
      createdAtISO: new Date().toISOString(),
    }
    set((current) => ({ sponsorMessages: { ...(current.sponsorMessages || {}), [message.id]: message } }))
  },

  getMessages: (relationshipId) =>
    Object.values(get().sponsorMessages || {})
      .filter((message) => message.relationshipId === relationshipId)
      .sort((a, b) => new Date(a.createdAtISO).getTime() - new Date(b.createdAtISO).getTime()),

  markMessageRead: (messageId) => {
    const nowISO = new Date().toISOString()
    set((state) => {
      const messages = state.sponsorMessages || {}
      const message = messages[messageId]
      return message ? { sponsorMessages: { ...messages, [messageId]: { ...message, readAtISO: nowISO } } } : state
    })
  },

  generateWeeklySummary: async (relationshipId) => {
    const nowISO = new Date().toISOString()
    const periodStart = new Date()
    periodStart.setDate(periodStart.getDate() - 7)
    const sharedItems = get().getSharedItems(relationshipId)
    const summary: SponsorSummary = {
      id: `summary_${Date.now()}_${shortIdSuffix()}`,
      relationshipId,
      periodStartISO: periodStart.toISOString(),
      periodEndISO: nowISO,
      summary: `Weekly summary: ${sharedItems.length} items shared this week.`,
      sharedAtISO: nowISO,
    }
    set((state) => ({ sponsorSummaries: { ...(state.sponsorSummaries || {}), [summary.id]: summary } }))
    return summary
  },

  sendSummaryToSponsor: (summaryId) => {
    const nowISO = new Date().toISOString()
    set((state) => {
      const summaries = state.sponsorSummaries || {}
      const summary = summaries[summaryId]
      return summary ? { sponsorSummaries: { ...summaries, [summaryId]: { ...summary, sharedAtISO: nowISO } } } : state
    })
  },
})
