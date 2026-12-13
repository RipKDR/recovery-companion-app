import { shortIdSuffix } from '../state'
import type { Slice } from '../slice-types'
import type { RecoveryScene, SceneUsage } from '../types'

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
  | 'setSponsorLink'
> = (set, get) => ({
  setSponsorLink: (link) => set({ sponsorLink: link }),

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

  completeSceneAction: (usageId, action, done = true) =>
    set((state) => {
      const usage = state.sceneUsages?.[usageId]
      if (!usage) return state
      const others = usage.actionsCompleted.filter((id) => id !== action)
      const actionsCompleted = done ? [...others, action] : others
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
        // A range like 22:00 to 02:00 runs past midnight: after midnight it still belongs to the day it started.
        const overnight = Boolean(timeRange && timeRange.start > timeRange.end)
        if (timeRange) {
          const inRange = overnight
            ? clock >= timeRange.start || clock <= timeRange.end
            : clock >= timeRange.start && clock <= timeRange.end
          if (!inRange) return false
        }
        const startedOn = overnight && timeRange && clock <= timeRange.end ? (day + 6) % 7 : day
        if (dayOfWeek && dayOfWeek.length > 0 && !dayOfWeek.includes(startedOn)) return false
        return Boolean(timeRange) || Boolean(dayOfWeek && dayOfWeek.length > 0)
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
})
