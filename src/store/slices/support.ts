import { calculateToolEffectiveness, getPersonalPlaybook, getRecommendedTools } from '@/lib/coping-tools'
import { detectRiskSignals, getPersonalizedSuggestions } from '@/lib/risk-signals'
import { NA_AUSTRALIA_LIST } from '@/components/meetings/meeting-utils'
import { shortIdSuffix } from '../state'
import type { Slice } from '../slice-types'
import type {
  CopingToolEffectiveness,
  CopingToolUsage,
  InterventionFeedback,
  JITAIRule,
  Meeting,
  MeetingCache,
  RiskSignal,
  SafetyPlan,
  SafetyPlanUsage,
} from '../types'

function updateMeetingEverywhere(
  meetings: Meeting[],
  cache: MeetingCache | undefined,
  meetingId: string,
  changes: Partial<Meeting>,
): { meetings: Meeting[]; meetingCache?: MeetingCache } {
  const apply = (meeting: Meeting) => (meeting.id === meetingId ? { ...meeting, ...changes } : meeting)
  const updatedMeetings = meetings.map(apply)
  if (cache) return { meetings: updatedMeetings, meetingCache: { ...cache, meetings: cache.meetings.map(apply) } }
  return { meetings: updatedMeetings }
}

/** Saved meetings first, then cached meetings not already saved. */
function allKnownMeetings(meetings: Meeting[], cache: MeetingCache | undefined): Meeting[] {
  const seen = new Set(meetings.map((meeting) => meeting.id))
  const combined = [...meetings]
  cache?.meetings.forEach((meeting) => {
    if (!seen.has(meeting.id)) {
      seen.add(meeting.id)
      combined.push(meeting)
    }
  })
  return combined
}

/**
 * What the meeting cache keeps when the member changes meeting list: starred and reminded meetings only, so no result from
 * the old list shows under the new one. Lists number their meetings separately, so a kept id gains its list's address.
 */
function leaveList(cache: MeetingCache | undefined, list = ''): MeetingCache | undefined {
  if (!cache) return undefined
  const kept = cache.meetings
    .filter((meeting) => meeting.isFavorite || meeting.reminderEnabled)
    .map((meeting) => ({
      ...meeting,
      id: meeting.id.includes('@') ? meeting.id : `${meeting.id}@${list}`,
      distanceKm: undefined,
      keptAfterSearch: true,
    }))
  return { meetings: kept, expiresAtISO: cache.expiresAtISO }
}

/** A dismissed note stays away this long. Without it the same note came back the next time Home opened. */
const DISMISSED_FOR_MS = 3 * 86_400_000

export const createSupportSlice: Slice<
  | 'detectRiskSignals'
  | 'dismissRiskSignal'
  | 'actOnRiskSignal'
  | 'recordInterventionFeedback'
  | 'createJITAIRule'
  | 'updateJITAIRule'
  | 'deleteJITAIRule'
  | 'getActiveJITAIRules'
  | 'updateRuleEffectiveness'
  | 'getPersonalizedSuggestions'
  | 'recordToolUsage'
  | 'recordToolOutcome'
  | 'getToolUsage'
  | 'getRecentToolUsage'
  | 'calculateToolEffectiveness'
  | 'updateAllEffectiveness'
  | 'getRecommendedTools'
  | 'getPersonalPlaybook'
  | 'createSafetyPlan'
  | 'updateSafetyPlan'
  | 'getSafetyPlan'
  | 'deleteSafetyPlan'
  | 'activateSafetyPlan'
  | 'completeSafetyPlanAction'
  | 'contactSafetyPlanPerson'
  | 'recordSafetyPlanOutcome'
  | 'setBMLTConfig'
  | 'setMeetingCache'
  | 'getCachedMeetings'
  | 'keepMeeting'
  | 'refreshKeptMeetings'
  | 'addFavoriteMeeting'
  | 'removeFavoriteMeeting'
  | 'setHomeGroup'
  | 'isFavoriteMeeting'
  | 'setMeetingReminder'
  | 'getFavoriteMeetings'
  | 'getMeetingsWithReminders'
  | 'updateMeetingSearchFilters'
> = (set, get) => ({
  detectRiskSignals: () => {
    const state = get()
    const detected = detectRiskSignals({
      dailyCards: state.dailyCards || {},
      journalEntries: state.journalEntries || {},
      meetings: state.meetings || [],
      recoveryScenes: state.recoveryScenes || {},
      sceneUsages: state.sceneUsages || {},
      jitaiRules: state.jitaiRules || {},
    }).filter(
      (signal) =>
        !Object.values(state.riskSignals || {}).some(
          (other) =>
            other.type === signal.type &&
            other.dismissedAtISO &&
            Date.now() - Date.parse(other.dismissedAtISO) < DISMISSED_FOR_MS &&
            (signal.type !== 'custom' || other.inputs.ruleId === signal.inputs.ruleId),
        ),
    )
    if (detected.length > 0) {
      const existing = state.riskSignals || {}
      const newSignals: Record<string, RiskSignal> = {}
      const ruleUpdates: Record<string, Pick<JITAIRule, 'triggerCount' | 'lastTriggeredAtISO'>> = {}
      const nowISO = new Date().toISOString()
      for (const signal of detected) {
        // The original also compared detectedAtISO, which is fresh on every run, so each detection added a copy.
        const duplicate = Object.values(existing).some(
          (other) =>
            other.type === signal.type &&
            !other.dismissedAtISO &&
            (signal.type !== 'custom' || other.inputs.ruleId === signal.inputs.ruleId),
        )
        if (duplicate) continue
        newSignals[signal.id] = signal
        if (signal.type === 'custom' && signal.inputs.ruleId) {
          const rule = state.jitaiRules?.[signal.inputs.ruleId]
          if (rule) ruleUpdates[signal.inputs.ruleId] = { triggerCount: rule.triggerCount + 1, lastTriggeredAtISO: nowISO }
        }
      }
      if (Object.keys(newSignals).length > 0 || Object.keys(ruleUpdates).length > 0) {
        set((current) => {
          const rules = { ...(current.jitaiRules || {}) }
          for (const [ruleId, update] of Object.entries(ruleUpdates)) rules[ruleId] = { ...rules[ruleId], ...update }
          return { riskSignals: { ...(current.riskSignals || {}), ...newSignals }, jitaiRules: rules }
        })
      }
    }
    const combined: Record<string, RiskSignal> = { ...(state.riskSignals || {}) }
    detected.forEach((signal) => {
      combined[signal.id] = signal
    })
    return Object.values(combined).filter((signal) => !signal.dismissedAtISO)
  },

  dismissRiskSignal: (signalId) => {
    const nowISO = new Date().toISOString()
    set((state) => {
      const signals = state.riskSignals || {}
      const signal = signals[signalId]
      return signal ? { riskSignals: { ...signals, [signalId]: { ...signal, dismissedAtISO: nowISO } } } : state
    })
  },

  actOnRiskSignal: (signalId) => {
    const nowISO = new Date().toISOString()
    set((state) => {
      const signals = state.riskSignals || {}
      const signal = signals[signalId]
      return signal ? { riskSignals: { ...signals, [signalId]: { ...signal, actedUponAtISO: nowISO } } } : state
    })
  },

  recordInterventionFeedback: (signalId, helpful, notes) => {
    const signal = (get().riskSignals || {})[signalId]
    if (!signal) return
    const id = `feedback_${Date.now()}_${shortIdSuffix()}`
    const feedback: InterventionFeedback = {
      id,
      signalId,
      ruleId: signal.inputs.ruleId || '',
      interventionType: signal.type,
      helpful,
      notes,
      timestampISO: new Date().toISOString(),
    }
    set((state) => ({
      interventionFeedback: { ...(state.interventionFeedback || {}), [id]: feedback },
      riskSignals: { ...(state.riskSignals || {}), [signalId]: { ...signal, outcome: helpful ? 'helped' : 'didnt-help' } },
    }))
    if (signal.inputs.ruleId) get().updateRuleEffectiveness(signal.inputs.ruleId)
  },

  createJITAIRule: (rule) => {
    const id = `rule_${Date.now()}_${shortIdSuffix()}`
    const created: JITAIRule = { ...rule, id, createdAtISO: new Date().toISOString(), triggerCount: 0 }
    set((state) => ({ jitaiRules: { ...(state.jitaiRules || {}), [id]: created } }))
    return id
  },

  updateJITAIRule: (id, updates) => {
    set((state) => {
      const rules = state.jitaiRules || {}
      const rule = rules[id]
      return rule ? { jitaiRules: { ...rules, [id]: { ...rule, ...updates } } } : state
    })
  },

  deleteJITAIRule: (id) => {
    set((state) => {
      const { [id]: _removed, ...remaining } = state.jitaiRules || {}
      return { jitaiRules: remaining }
    })
  },

  getActiveJITAIRules: () => Object.values(get().jitaiRules || {}).filter((rule) => rule.enabled),

  updateRuleEffectiveness: (ruleId) => {
    const state = get()
    const rule = state.jitaiRules?.[ruleId]
    if (!rule) return
    const feedback = Object.values(state.interventionFeedback || {}).filter((entry) => entry.ruleId === ruleId)
    if (feedback.length === 0) return
    const helpfulCount = feedback.filter((entry) => entry.helpful).length
    const effectivenessScore = Math.round((helpfulCount / feedback.length) * 100)
    set((current) => ({ jitaiRules: { ...(current.jitaiRules || {}), [ruleId]: { ...rule, effectivenessScore } } }))
  },

  getPersonalizedSuggestions: (context) => getPersonalizedSuggestions(context, Object.values(get().jitaiRules || {})),

  recordToolUsage: (toolName, context) => {
    const id = `tool_usage_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`
    const usage: CopingToolUsage = { id, toolName, usedAtISO: new Date().toISOString(), context }
    set((state) => ({ copingToolUsage: { ...(state.copingToolUsage || {}), [id]: usage } }))
    get().trackAnalyticsEvent('tool_used', { toolName, hasContext: !!context })
    return id
  },

  recordToolOutcome: (usageId, outcome) => {
    if (!outcome || !outcome.result) {
      console.warn('recordToolOutcome: outcome.result is required')
      return
    }
    let toolName: string | undefined
    set((state) => {
      const usage = state.copingToolUsage?.[usageId]
      if (!usage) return state
      toolName = usage.toolName
      return {
        copingToolUsage: {
          ...state.copingToolUsage,
          [usageId]: {
            ...usage,
            outcome: {
              checkedAtISO: outcome.checkedAtISO || new Date().toISOString(),
              result: outcome.result,
              notes: outcome.notes,
              cravingChange: outcome.cravingChange,
              moodChange: outcome.moodChange,
            },
          },
        },
      }
    })
    if (toolName) {
      const ratedTool = toolName
      const effectiveness = get().calculateToolEffectiveness(ratedTool)
      set((state) => ({ copingToolEffectiveness: { ...(state.copingToolEffectiveness || {}), [ratedTool]: effectiveness } }))
      get().trackAnalyticsEvent('tool_outcome_recorded', { toolName: ratedTool, outcome: outcome.result })
    }
  },

  getToolUsage: (toolName) =>
    Object.values(get().copingToolUsage || {})
      .filter((usage) => usage.toolName === toolName)
      .sort((a, b) => new Date(b.usedAtISO).getTime() - new Date(a.usedAtISO).getTime()),

  getRecentToolUsage: (limit = 10) =>
    Object.values(get().copingToolUsage || {})
      .sort((a, b) => new Date(b.usedAtISO).getTime() - new Date(a.usedAtISO).getTime())
      .slice(0, limit),

  calculateToolEffectiveness: (toolName) => calculateToolEffectiveness(get().getToolUsage(toolName)),

  updateAllEffectiveness: () => {
    const toolNames = new Set(Object.values(get().copingToolUsage || {}).map((usage) => usage.toolName))
    const effectiveness: Record<string, CopingToolEffectiveness> = {}
    toolNames.forEach((toolName) => {
      effectiveness[toolName] = get().calculateToolEffectiveness(toolName)
    })
    set({ copingToolEffectiveness: effectiveness })
  },

  getRecommendedTools: (context) => getRecommendedTools(context, get().copingToolEffectiveness || {}),

  getPersonalPlaybook: () => getPersonalPlaybook(get().copingToolEffectiveness || {}),

  createSafetyPlan: (plan) => {
    const nowISO = new Date().toISOString()
    const safetyPlan: SafetyPlan = {
      ...plan,
      id: `safety-plan-${Date.now()}`,
      version: 1,
      createdAtISO: nowISO,
      updatedAtISO: nowISO,
      usageCount: 0,
      active: true,
    }
    set({ safetyPlan })
  },

  updateSafetyPlan: (updates) => {
    const current = get().safetyPlan
    if (!current) return
    set({
      safetyPlan: { ...current, ...updates, version: current.version + 1, updatedAtISO: new Date().toISOString() },
    })
  },

  getSafetyPlan: () => get().safetyPlan,

  deleteSafetyPlan: () => {
    set({ safetyPlan: undefined })
  },

  activateSafetyPlan: (activationType) => {
    const state = get()
    const plan = state.safetyPlan
    if (!plan) throw new Error('No safety plan exists')
    const nowISO = new Date().toISOString()
    const usageId = `safety-plan-usage-${Date.now()}-${shortIdSuffix()}`
    const usage: SafetyPlanUsage = {
      id: usageId,
      planId: plan.id,
      activatedAtISO: nowISO,
      activationType,
      actionsCompleted: [],
    }
    set({
      safetyPlanUsages: { ...(state.safetyPlanUsages || {}), [usageId]: usage },
      safetyPlan: { ...plan, lastUsedISO: nowISO, usageCount: plan.usageCount + 1 },
    })
    return usageId
  },

  completeSafetyPlanAction: (usageId, actionId, done) => {
    const usages = get().safetyPlanUsages || {}
    const usage = usages[usageId]
    if (!usage) return
    const others = usage.actionsCompleted.filter((id) => id !== actionId)
    set({
      safetyPlanUsages: { ...usages, [usageId]: { ...usage, actionsCompleted: done ? [...others, actionId] : others } },
    })
  },

  contactSafetyPlanPerson: (usageId, personId) => {
    const usages = get().safetyPlanUsages || {}
    const usage = usages[usageId]
    if (!usage) return
    set({ safetyPlanUsages: { ...usages, [usageId]: { ...usage, contactedPerson: personId } } })
  },

  recordSafetyPlanOutcome: (usageId, outcome, notes) => {
    const usages = get().safetyPlanUsages || {}
    const usage = usages[usageId]
    if (!usage) return
    set({ safetyPlanUsages: { ...usages, [usageId]: { ...usage, outcome, notes } } })
  },

  setBMLTConfig: (apiRoot, apiKey) => {
    // No address means NA Australia's list, so choosing that by name changes nothing.
    const before = get().bmltApiRoot || NA_AUSTRALIA_LIST
    const next = apiRoot || NA_AUSTRALIA_LIST
    const cache = next === before ? undefined : leaveList(get().meetingCache, before)
    // Back on NA Australia's list, the meetings kept from it are its own rows again.
    const home = (id: string) => (next === NA_AUSTRALIA_LIST ? id.replace(`@${NA_AUSTRALIA_LIST}`, '') : id)
    if (cache) set({ meetingCache: { ...cache, meetings: cache.meetings.map((meeting) => ({ ...meeting, id: home(meeting.id) })) } })
    set({ bmltApiRoot: apiRoot, bmltApiKey: apiKey })
  },

  setMeetingCache: (cache) => {
    set({ meetingCache: cache })
  },

  getCachedMeetings: () => {
    const cache = get().meetingCache
    if (!cache) return null
    return new Date() >= new Date(cache.expiresAtISO) ? null : cache.meetings
  },

  keepMeeting: (meeting) => {
    const { meetings, meetingCache } = get()
    if (allKnownMeetings(meetings || [], meetingCache).some(({ id }) => id === meeting.id)) return
    // One that was kept and has since lost its star and reminder has no reason to stay.
    const rest = (meetingCache?.meetings ?? []).filter((other) => !other.keptAfterSearch || other.isFavorite || other.reminderEnabled)
    const kept = { ...meeting, distanceKm: undefined, keptAfterSearch: true }
    set({ meetingCache: { expiresAtISO: new Date().toISOString(), ...meetingCache, meetings: [...rest, kept] } })
  },

  refreshKeptMeetings: (list) => {
    const cache = get().meetingCache
    if (!cache) return
    const fresh = new Map(list.map((meeting) => [meeting.id, meeting]))
    let changed = false
    const meetings = cache.meetings.map((kept) => {
      const now = kept.isFavorite || kept.reminderEnabled ? fresh.get(kept.id) : undefined
      if (!now) return kept
      const facts = ['name', 'dayOfWeek', 'time', 'timeZone', 'durationMinutes', 'format', 'formatKeys', 'location', 'onlineDetails', 'notes']
      if (facts.every((key) => JSON.stringify(kept[key]) === JSON.stringify(now[key]))) return kept
      changed = true
      return { ...kept, ...Object.fromEntries(facts.map((key) => [key, now[key]])) }
    })
    if (changed) set({ meetingCache: { ...cache, meetings } })
  },

  addFavoriteMeeting: (meetingId) => {
    set((state) => updateMeetingEverywhere(state.meetings || [], state.meetingCache, meetingId, { isFavorite: true }))
  },

  removeFavoriteMeeting: (meetingId) => {
    set((state) => updateMeetingEverywhere(state.meetings || [], state.meetingCache, meetingId, { isFavorite: false, isHomeGroup: undefined }))
  },

  setHomeGroup: (meetingId) => {
    const { meetings, meetingCache, getFavoriteMeetings } = get()
    if (meetingId !== null && !getFavoriteMeetings().some(({ id }) => id === meetingId)) return
    // Change both copies in one write, without touching attendance or reminders.
    const choose = (meeting: Meeting) => {
      if (meeting.date) return meeting
      if (meeting.id === meetingId && meeting.isFavorite) return { ...meeting, isHomeGroup: true }
      return meeting.isHomeGroup ? { ...meeting, isHomeGroup: undefined } : meeting
    }
    set({
      meetings: (meetings || []).map(choose),
      meetingCache: meetingCache && { ...meetingCache, meetings: meetingCache.meetings.map(choose) },
    })
  },

  isFavoriteMeeting: (meetingId) => {
    const state = get()
    const saved = (state.meetings || []).find((meeting) => meeting.id === meetingId)
    if (saved) return saved.isFavorite || false
    const cached = state.meetingCache?.meetings.find((meeting) => meeting.id === meetingId)
    if (cached) return cached.isFavorite || false
    return false
  },

  setMeetingReminder: (meetingId, enabled, minutesBefore) => {
    set((state) =>
      updateMeetingEverywhere(state.meetings || [], state.meetingCache, meetingId, {
        reminderEnabled: enabled,
        reminderMinutesBefore: minutesBefore,
      }),
    )
  },

  // A logged attendance carries a date; a listing does not. Logging a starred meeting used to copy its star and
  // reminder onto the log entry, which then showed twice; only listings count.
  getFavoriteMeetings: () => {
    const state = get()
    return allKnownMeetings(state.meetings || [], state.meetingCache).filter((meeting) => meeting.isFavorite && !meeting.date)
  },

  getMeetingsWithReminders: () => {
    const state = get()
    return allKnownMeetings(state.meetings || [], state.meetingCache).filter(
      (meeting) => meeting.reminderEnabled && !meeting.date,
    )
  },

  updateMeetingSearchFilters: (updates) => {
    // Every set writes the whole store to disk, so tapping a choice that is already on must not reach one.
    const before = get().meetingSearchFilters
    if (Object.entries(updates).every(([key, value]) => before[key] === value)) return
    set((state) => ({ meetingSearchFilters: { ...state.meetingSearchFilters, ...updates } }))
  },
})
