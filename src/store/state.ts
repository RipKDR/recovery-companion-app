import { createDefaultRecoveryPoints } from '@/lib/points'
import { createStreak } from '@/lib/streaks'
import type {
  StayedCleanAnswer,
  StayedConnected,
  AISponsorChat,
  AnalyticsEvent,
  AnalyticsSettings,
  AwardPointsInput,
  CelebratedMilestone,
  CompletedChallenge,
  CopilotSettings,
  CopingToolEffectiveness,
  CopingToolUsage,
  DailyCard,
  EmergencyAction,
  FellowshipContact,
  InterventionActionType,
  InterventionFeedback,
  JITAIRule,
  JournalEntry,
  Meeting,
  MeetingCache,
  MeetingSearchFilters,
  NewAISponsorMessage,
  NewFellowshipContact,
  NewJITAIRule,
  NewJournalEntry,
  NewRecoveryScene,
  NewSafetyPlan,
  NewWorksheetResponse,
  NotificationSettings,
  Profile,
  RecoveryPoints,
  RecoveryPointsSummary,
  RecoveryScene,
  RiskSignal,
  SafetyPlan,
  SafetyPlanUsage,
  SceneUsage,
  Settings,
  SharedItem,
  SponsorMessage,
  SponsorRelationship,
  SponsorSummary,
  StepAnswer,
  Streak,
  StreakType,
  Streaks,
  SuggestionContext,
  ToolContext,
  ToolOutcome,
  ToolRecommendation,
  UnlockedAchievement,
  AISponsorMessage,
  WorksheetResponse,
} from './types'

export const STORE_VERSION = 10
export const STORE_NAME = 'recovery-companion-storage'

/** Everything persisted. `version` is a real state field read by the migration runner. */
export interface RecoveryData {
  version: number
  profile: Profile | undefined
  stepAnswers: Record<string, StepAnswer>
  dailyCards: Record<string, DailyCard>
  journalEntries: Record<string, JournalEntry>
  worksheetResponses: Record<string, WorksheetResponse>
  meetings: Meeting[]
  emergencyActions: EmergencyAction[]
  fellowshipContacts: Record<string, FellowshipContact>
  favoriteQuotes: string[]
  settings: Settings
  onboardingComplete: boolean
  streaks: Streaks
  celebratedMilestones: Record<string, CelebratedMilestone>
  unlockedAchievements: Record<string, UnlockedAchievement>
  completedChallenges: Record<string, CompletedChallenge>
  analyticsEvents: Record<string, AnalyticsEvent>
  recoveryPoints: RecoveryPoints
  aiSponsorChat: AISponsorChat
  recoveryScenes: Record<string, RecoveryScene>
  sceneUsages: Record<string, SceneUsage>
  sponsorRelationships: Record<string, SponsorRelationship>
  sharedItems: Record<string, SharedItem>
  sponsorMessages: Record<string, SponsorMessage>
  sponsorSummaries: Record<string, SponsorSummary>
  riskSignals: Record<string, RiskSignal>
  jitaiRules: Record<string, JITAIRule>
  interventionFeedback: Record<string, InterventionFeedback>
  copingToolUsage: Record<string, CopingToolUsage>
  copingToolEffectiveness: Record<string, CopingToolEffectiveness>
  safetyPlanUsages: Record<string, SafetyPlanUsage>
  meetingSearchFilters: MeetingSearchFilters
  // Not in the defaults; set later by actions.
  safetyPlan?: SafetyPlan
  bmltApiRoot?: string
  bmltApiKey?: string
  meetingCache?: MeetingCache
}

export interface RecoveryActions {
  // Profile and onboarding
  setProfile: (profile: Profile) => void
  updateProfile: (updates: Partial<Profile>) => void
  completeOnboarding: () => void
  // Step work
  saveStepAnswer: (answer: StepAnswer) => void
  getStepAnswers: (stepNumber: number) => StepAnswer[]
  // Daily cards
  getDailyCard: (date: string) => DailyCard | undefined
  updateDailyCard: (date: string, updates: Partial<DailyCard>) => void
  setMorningIntention: (date: string, intention: string, custom?: string, reminder?: string) => void
  setMiddayPulseCheck: (date: string, mood: number, craving: number, context: string[]) => void
  setEveningInventory: (
    date: string,
    stayedClean: StayedCleanAnswer,
    stayedConnected: StayedConnected,
    gratitude?: string,
    improvement?: string,
  ) => void
  // Journal
  addJournalEntry: (entry: NewJournalEntry) => void
  updateJournalEntry: (id: string, updates: Partial<JournalEntry>) => void
  deleteJournalEntry: (id: string) => void
  getJournalEntries: () => JournalEntry[]
  // Worksheets
  saveWorksheetResponse: (response: NewWorksheetResponse) => void
  updateWorksheetResponse: (id: string, responses: WorksheetResponse['responses']) => void
  getWorksheetResponses: (templateId: string) => WorksheetResponse[]
  // Emergency and contacts
  updateEmergencyAction: (id: string, updates: Partial<EmergencyAction>) => void
  addContact: (contact: NewFellowshipContact) => void
  updateContact: (id: string, updates: Partial<FellowshipContact>) => void
  deleteContact: (id: string) => void
  getContacts: () => FellowshipContact[]
  getEmergencyContacts: () => FellowshipContact[]
  // Quotes
  toggleFavoriteQuote: (quoteId: string) => void
  isFavoriteQuote: (quoteId: string) => boolean
  // Settings
  updateSettings: (updates: Partial<Settings>) => void
  updateNotificationPermission: (permission: NotificationPermission) => void
  updateNotificationSettings: (updates: Partial<NotificationSettings>) => void
  enableNotifications: () => void
  disableNotifications: () => void
  // Data
  exportData: () => RecoveryStore
  importData: (data: Partial<RecoveryData>) => void
  clearAllData: () => void
  // Streaks
  updateStreakForJournal: () => void
  updateStreakForDailyCard: () => void
  updateStreakForMeeting: () => void
  updateStreakForStepWork: () => void
  checkAllStreaks: () => void
  getStreak: (type: StreakType) => Streak
  // Milestones, achievements, challenges
  celebrateMilestone: (milestone: CelebratedMilestone) => void
  getCelebratedMilestones: () => Record<string, CelebratedMilestone>
  unlockAchievement: (achievement: UnlockedAchievement) => void
  getUnlockedAchievements: () => Record<string, UnlockedAchievement>
  completeChallenge: (challengeId: string, notes?: string) => void
  getCompletedChallenges: () => Record<string, CompletedChallenge>
  // Points
  awardPoints: (input: AwardPointsInput) => void
  redeemReward: (rewardId: string, notes?: string) => void
  exportRecoveryPointsSummary: () => RecoveryPointsSummary
  // Analytics
  trackAnalyticsEvent: (type: string, metadata?: Record<string, unknown>) => void
  getAnalyticsEvents: () => Record<string, AnalyticsEvent>
  clearOldAnalyticsEvents: () => void
  updateAnalyticsSettings: (updates: Partial<AnalyticsSettings>) => void
  // AI sponsor
  addAISponsorMessage: (message: NewAISponsorMessage) => void
  getAISponsorMessages: () => AISponsorMessage[]
  setAISponsorTyping: (isTyping: boolean) => void
  clearAISponsorChat: () => void
  updateCopilotSettings: (updates: Partial<CopilotSettings>) => void
  setWeeklyDigest: (digest: unknown) => void
  setDetectedPatterns: (patterns: unknown) => void
  clearWeeklyDigest: () => void
  clearDetectedPatterns: () => void
  // Recovery scenes
  createRecoveryScene: (scene: NewRecoveryScene) => string
  updateRecoveryScene: (id: string, updates: Partial<RecoveryScene>) => void
  deleteRecoveryScene: (id: string) => void
  getRecoveryScene: (id: string) => RecoveryScene | undefined
  getAllRecoveryScenes: () => RecoveryScene[]
  getActiveRecoveryScenes: () => RecoveryScene[]
  activateScene: (sceneId: string, activationType: string) => string
  completeSceneAction: (usageId: string, action: string) => void
  recordSceneOutcome: (usageId: string, outcome: string, notes?: string) => void
  getScenesForTime: (time: Date) => RecoveryScene[]
  getScenesForContext: (mood?: number, craving?: number, contextTags?: string[]) => RecoveryScene[]
  // Sponsor connection
  generateSponsorCode: () => string
  connectToSponsor: (code: string, sponseeName?: string) => Promise<void>
  acceptConnection: (relationshipId: string) => void
  revokeConnection: (relationshipId: string) => void
  getActiveRelationships: () => SponsorRelationship[]
  getRelationshipByCode: (code: string) => SponsorRelationship | undefined
  shareItem: (itemType: string, itemId: string, relationshipId: string, version?: number) => void
  revokeSharing: (sharedItemId: string) => void
  getSharedItems: (relationshipId: string) => SharedItem[]
  isItemShared: (itemType: string, itemId: string, relationshipId: string) => boolean
  getSharedItemsForItem: (itemType: string, itemId: string) => SharedItem[]
  markSharedItemViewed: (sharedItemId: string) => void
  sendSponsorMessage: (relationshipId: string, contentCiphertext: string, nonce?: string) => Promise<void>
  getMessages: (relationshipId: string) => SponsorMessage[]
  markMessageRead: (messageId: string) => void
  generateWeeklySummary: (relationshipId: string) => Promise<SponsorSummary>
  sendSummaryToSponsor: (summaryId: string, relationshipId?: string) => void
  // Risk signals and JITAI
  detectRiskSignals: () => RiskSignal[]
  dismissRiskSignal: (signalId: string) => void
  actOnRiskSignal: (signalId: string, action?: InterventionActionType) => void
  recordInterventionFeedback: (signalId: string, helpful: boolean, notes?: string) => void
  createJITAIRule: (rule: NewJITAIRule) => string
  updateJITAIRule: (id: string, updates: Partial<JITAIRule>) => void
  deleteJITAIRule: (id: string) => void
  getActiveJITAIRules: () => JITAIRule[]
  updateRuleEffectiveness: (ruleId: string) => void
  getPersonalizedSuggestions: (context: SuggestionContext) => InterventionActionType[]
  // Coping tools
  recordToolUsage: (toolName: string, context?: ToolContext) => string
  recordToolOutcome: (usageId: string, outcome: ToolOutcome) => void
  getToolUsage: (toolName: string) => CopingToolUsage[]
  getRecentToolUsage: (limit?: number) => CopingToolUsage[]
  calculateToolEffectiveness: (toolName: string) => CopingToolEffectiveness
  updateAllEffectiveness: () => void
  getRecommendedTools: (context: ToolContext) => ToolRecommendation[]
  getPersonalPlaybook: () => Record<string, string>
  // Safety plan
  createSafetyPlan: (plan: NewSafetyPlan) => void
  updateSafetyPlan: (updates: Partial<SafetyPlan>) => void
  getSafetyPlan: () => SafetyPlan | undefined
  deleteSafetyPlan: () => void
  activateSafetyPlan: (activationType: string) => string
  completeSafetyPlanAction: (action: string) => void
  contactSafetyPlanPerson: (person: string) => void
  recordSafetyPlanOutcome: (usageId: string, outcome: string, notes?: string) => void
  // Meetings (BMLT)
  setBMLTConfig: (apiRoot: string, apiKey?: string) => void
  setMeetingCache: (cache: MeetingCache) => void
  getCachedMeetings: () => Meeting[] | null
  addFavoriteMeeting: (meetingId: string) => void
  removeFavoriteMeeting: (meetingId: string) => void
  isFavoriteMeeting: (meetingId: string) => boolean
  setMeetingReminder: (meetingId: string, enabled: boolean, minutesBefore?: number) => void
  getFavoriteMeetings: () => Meeting[]
  getMeetingsWithReminders: () => Meeting[]
  updateMeetingSearchFilters: (updates: Partial<MeetingSearchFilters>) => void
}

export type RecoveryStore = RecoveryData & RecoveryActions

export const DEFAULT_EMERGENCY_ACTIONS: EmergencyAction[] = [
  { id: 'call-sponsor', label: 'Call My Sponsor', type: 'call', data: 'tel:+61400000000', icon: 'phone' },
  { id: 'breathing', label: 'Breathing Exercise', type: 'exercise', data: 'breathing', icon: 'heart' },
  { id: 'timer', label: '5 Minute Timer', type: 'timer', data: '300', icon: 'clock' },
  {
    id: 'coping-notes',
    label: 'Coping Notes',
    type: 'notes',
    data: 'Remember: This feeling is temporary. You are strong. Call someone if needed.',
    icon: 'file-text',
  },
]

export function createDefaultStreaks(): Streaks {
  return {
    journaling: createStreak('journaling'),
    dailyCards: createStreak('dailyCards'),
    meetings: createStreak('meetings'),
    stepWork: createStreak('stepWork'),
    recoveryRhythm: createStreak('recoveryRhythm'),
  }
}

export function createDefaultNotificationSettings(): NotificationSettings {
  return {
    enabled: false,
    permission: 'default',
    morningCheckIn: { enabled: true, time: '08:00' },
    eveningReflection: { enabled: true, time: '20:00' },
    middayPulseCheck: { enabled: false, time: '14:00' },
    milestoneAlerts: true,
    streakReminders: true,
    challengeReminders: true,
    quietHours: { enabled: true, start: '22:00', end: '07:00' },
    jitaiNotifications: { enabled: true, respectQuietHours: true, maxPerDay: 3 },
    meetingReminders: { enabled: false, minutesBefore: [15, 30, 60], respectQuietHours: true },
  }
}

export function createDefaultAnalyticsSettings(): AnalyticsSettings {
  return { enabled: false, collectUsageData: true, collectPerformanceData: false, retentionDays: 90 }
}

export function createDefaultSettings(): Settings {
  return {
    theme: 'system',
    highContrast: false,
    reducedMotion: false,
    cloudSync: false,
    notifications: createDefaultNotificationSettings(),
    enableVoiceRecording: false,
    analytics: createDefaultAnalyticsSettings(),
  }
}

export function createDefaultCopilotSettings(): CopilotSettings {
  return {
    includeStepWork: true,
    includeJournals: true,
    includeScenes: true,
    includeDailyCards: true,
    autoGenerateDigest: false,
  }
}

export const initialRecoveryData: RecoveryData = {
  version: STORE_VERSION,
  profile: undefined,
  stepAnswers: {},
  dailyCards: {},
  journalEntries: {},
  worksheetResponses: {},
  meetings: [],
  emergencyActions: DEFAULT_EMERGENCY_ACTIONS,
  fellowshipContacts: {},
  favoriteQuotes: [],
  settings: createDefaultSettings(),
  onboardingComplete: false,
  streaks: createDefaultStreaks(),
  celebratedMilestones: {},
  unlockedAchievements: {},
  completedChallenges: {},
  analyticsEvents: {},
  recoveryPoints: createDefaultRecoveryPoints(),
  aiSponsorChat: { messages: {}, isTyping: false, settings: createDefaultCopilotSettings() },
  recoveryScenes: {},
  sceneUsages: {},
  sponsorRelationships: {},
  sharedItems: {},
  sponsorMessages: {},
  sponsorSummaries: {},
  riskSignals: {},
  jitaiRules: {},
  interventionFeedback: {},
  copingToolUsage: {},
  copingToolEffectiveness: {},
  safetyPlanUsages: {},
  meetingSearchFilters: {},
}

/** Random id suffixes: the original used substr(2, 9) (9 chars) for some ids and substring(2, 9) (7 chars) for others. */
export function longIdSuffix(): string {
  return Math.random().toString(36).slice(2, 11)
}
export function shortIdSuffix(): string {
  return Math.random().toString(36).slice(2, 9)
}
