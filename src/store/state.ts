import { createDefaultRecoveryPoints } from '@/lib/points'
import { createStreak } from '@/lib/streaks'
import type {
  StayedCleanAnswer,
  StayedConnected,
  AISponsorChat,
  AnalyticsEvent,
  AnalyticsSettings,
  AwardPointsInput,
  CheckInDraft,
  CelebratedMilestone,
  CompletedChallenge,
  CopilotSettings,
  CopingToolEffectiveness,
  CopingToolUsage,
  DailyCard,
  EmergencyAction,
  FellowshipContact,
  HardDayPlan,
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
  SponsorLink,
  StepAnswer,
  StepSignoff,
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
  KeytagNote,
  ShareCard,
  Avatar,
  DailyNote,
  FoundKeepsake,
  Garden,
  RoomSession,
  Reflection,
  ReflectionDraft,
  BookCover,
  NewVoiceNote,
  StepBook,
  VoiceLink,
  VoiceNote,
} from './types'

export const STORE_VERSION = 15
export const STORE_NAME = 'recovery-companion-storage'

/** Private editor state. Never an entry, sponsor answer or AI context. */
export interface JournalDraft {
  content: string
  tagsText: string
  mood?: number
  isTrigger?: boolean
  triggerType?: string
  triggerIntensity?: number
  copingActions?: string
  audioData?: string
  audioDuration?: number
}

/** Everything persisted. `version` is a real state field read by the migration runner. */
export interface RecoveryData {
  version: number
  profile: Profile | undefined
  stepAnswers: Record<string, StepAnswer>
  dailyCards: Record<string, DailyCard>
  journalEntries: Record<string, JournalEntry>
  journalDrafts: Record<string, JournalDraft>
  /** Meeting reflections. Kept apart from the journal so nothing that reads entries, the Writing Helper included, sees them. */
  reflections: Record<string, Reflection>
  /** Unfinished reflections: "new" or "edit:<id>". */
  reflectionDrafts: Record<string, ReflectionDraft>
  /** By local date, YYYY-MM-DD. */
  dailyNotes: Record<string, DailyNote>
  /** Absent until the member makes one. */
  avatar?: Avatar
  /** By keepsake id. Only ever added to. */
  keepsakes: Record<string, FoundKeepsake>
  garden: Garden
  /** The days today's JFT was opened from here, YYYY-MM-DD. */
  readingDays: string[]
  /** Absent unless a meeting is on. */
  room?: RoomSession
  lastStepQuestion: Record<number, string>
  /** Every book but the one being written, whose entry here holds only its cover. Read through allBooks. */
  stepBooks: Record<string, StepBook>
  openBookId: string
  voiceNotes: Record<string, VoiceNote>
  voiceLinks: Record<string, VoiceLink>
  worksheetResponses: Record<string, WorksheetResponse>
  meetings: Meeting[]
  emergencyActions: EmergencyAction[]
  hardDayPlans: HardDayPlan[]
  fellowshipContacts: Record<string, FellowshipContact>
  favoriteQuotes: string[]
  settings: Settings
  onboardingComplete: boolean
  /** By keytag id. Kept when the clean date changes: what was written stays the member's. */
  keytagNotes: Record<string, KeytagNote>
  /** The member's own words, pinned on Home if they choose to show them. */
  homeWords: string
  shareCard?: ShareCard
  streaks: Streaks
  celebratedMilestones: Record<string, CelebratedMilestone>
  unlockedAchievements: Record<string, UnlockedAchievement>
  completedChallenges: Record<string, CompletedChallenge>
  analyticsEvents: Record<string, AnalyticsEvent>
  recoveryPoints: RecoveryPoints
  aiSponsorChat: AISponsorChat
  recoveryScenes: Record<string, RecoveryScene>
  sceneUsages: Record<string, SceneUsage>
  /** Absent until the member creates a sponsor link. Explicit undefined so clear-all drops it. */
  sponsorLink?: SponsorLink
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
  updateProfile: (updates: Partial<Profile>, correction?: boolean) => void
  completeOnboarding: () => void
  setKeytagNote: (tagId: string, text: string) => void
  setHomeWords: (text: string) => void
  setShareCard: (card: ShareCard) => void
  // Step work
  saveStepAnswer: (answer: StepAnswer) => void
  getStepAnswers: (stepNumber: number) => StepAnswer[]
  setBookCover: (id: string, cover: BookCover) => void
  /** Puts the open book on the shelf as it is and opens an empty one. Returns the new book's id. */
  startNewBook: (cover: BookCover) => string
  saveBookAnswer: (id: string, answer: StepAnswer) => void
  /** Never the open book. */
  deleteBook: (id: string) => void
  /** Marks a step gone through with a sponsor (first name and date), or clears it with undefined. */
  setStepSignoff: (bookId: string, stepNumber: number, signoff: StepSignoff | undefined) => void
  /** Store the question wording with each answer that does not have it yet, once the questions load. */
  recordQuestionTexts: (bookId: string, stepNumber: number, prompts: Record<string, string>) => void

  // Voices on the keytags. Save the recording with putMedia first; remove it with deleteMedia after.
  addVoiceNote: (note: NewVoiceNote) => string
  updateVoiceNote: (id: string, updates: Partial<Pick<VoiceNote, 'tagId' | 'heardAtISO' | 'from' | 'lookKeptAtISO'>>) => void
  removeVoiceNote: (id: string) => void
  setVoiceLink: (link: VoiceLink) => void
  removeVoiceLink: (id: string) => void
  setSponsorLink: (link: SponsorLink | undefined) => void
  // Daily cards
  setCheckInDraft: (date: string, part: 'morning' | 'midday' | 'evening', draft: CheckInDraft | undefined) => void
  getDailyCard: (date: string) => DailyCard | undefined
  updateDailyCard: (date: string, updates: Partial<DailyCard>) => void
  setMorningIntention: (date: string, intention: string, custom?: string, reminder?: string) => void
  setMiddayPulseCheck: (date: string, mood: number | undefined, craving: number | undefined, context: string[]) => void
  setEveningInventory: (
    date: string,
    stayedClean: StayedCleanAnswer,
    stayedConnected: StayedConnected,
    gratitude?: string,
    improvement?: string,
  ) => void
  // Journal
  addJournalEntry: (entry: NewJournalEntry) => void
  setJournalDraft: (key: string, draft: JournalDraft | undefined) => void
  deleteJournalEntry: (id: string) => void
  getJournalEntries: () => JournalEntry[]
  // Reflections and daily notes
  setReflectionDraft: (key: string, draft: ReflectionDraft | undefined) => void
  /** Saves the draft under this key as a reflection and clears it. Returns the id, or null when "what spoke to me" is blank. */
  saveReflection: (key: string) => string | null
  deleteReflection: (id: string) => void
  /** Merges into the day's note. A note with nothing left in it is removed. */
  setDailyNote: (date: string, updates: Partial<Pick<DailyNote, 'readingTitle' | 'share' | 'reflection'>>) => void
  deleteDailyNote: (date: string) => void
  // Avatar and keepsakes
  setAvatar: (avatar: Avatar | undefined) => void
  /** Records keepsakes not found before. Never removes one or moves its date. */
  findKeepsakes: (ids: readonly string[]) => void
  markKeepsakesSeen: () => void
  // Garden
  /** Adds seeds and visitors not there before. Never removes one. */
  addToGarden: (found: { seeds?: readonly string[]; visitors?: readonly string[] }) => void
  /** Plants a seed, moving it if it is already in the ground. Null takes up what is there. */
  plant: (plot: number, seed: string | null) => void
  removeStandingTree: (id: string) => void
  markReadingOpened: (date: string) => void
  // In the room
  setRoom: (room: RoomSession | undefined) => void
  // Worksheets
  saveWorksheetResponse: (response: NewWorksheetResponse) => void
  updateWorksheetResponse: (id: string, responses: WorksheetResponse['responses']) => void
  getWorksheetResponses: (templateId: string) => WorksheetResponse[]
  // Emergency and contacts
  updateEmergencyAction: (id: string, updates: Partial<EmergencyAction>) => void
  saveHardDayPlan: (plan: HardDayPlan | null, previous?: HardDayPlan) => void
  addContact: (contact: NewFellowshipContact) => void
  updateContact: (id: string, updates: Partial<FellowshipContact>) => void
  deleteContact: (id: string) => void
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
  /** Removes one message, e.g. an answer the member asked to replace. */
  removeAISponsorMessage: (id: string) => void
  /** Removes every message sent at or before the cutoff; later ones, the digest, patterns and settings stay. */
  clearAISponsorMessagesThrough: (cutoffISO: string) => void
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
  /** Marks a scene step done on this use of the scene, or not done again when done is false. */
  completeSceneAction: (usageId: string, action: string, done?: boolean) => void
  recordSceneOutcome: (usageId: string, outcome: string, notes?: string) => void
  getScenesForTime: (time: Date) => RecoveryScene[]
  getScenesForContext: (mood?: number, craving?: number, contextTags?: string[]) => RecoveryScene[]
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
  /** Marks one of the plan's actions done or not done, on the opening it was done in. */
  completeSafetyPlanAction: (usageId: string, actionId: string, done: boolean) => void
  /** Records who the member reached from the plan, on the opening they reached them from. */
  contactSafetyPlanPerson: (usageId: string, personId: string) => void
  recordSafetyPlanOutcome: (usageId: string, outcome: string, notes?: string) => void
  // Meetings (BMLT)
  setBMLTConfig: (apiRoot: string, apiKey?: string) => void
  setMeetingCache: (cache: MeetingCache) => void
  getCachedMeetings: () => Meeting[] | null
  /** Puts a meeting from NA's list among the member's own, so it can be starred or given a reminder. */
  keepMeeting: (meeting: Meeting) => void
  /** Brings starred and reminded meetings up to date with NA's list. */
  refreshKeptMeetings: (list: readonly Meeting[]) => void
  addFavoriteMeeting: (meetingId: string) => void
  removeFavoriteMeeting: (meetingId: string) => void
  setHomeGroup: (meetingId: string | null) => void
  isFavoriteMeeting: (meetingId: string) => boolean
  setMeetingReminder: (meetingId: string, enabled: boolean, minutesBefore?: number) => void
  getFavoriteMeetings: () => Meeting[]
  getMeetingsWithReminders: () => Meeting[]
  updateMeetingSearchFilters: (updates: Partial<MeetingSearchFilters>) => void
}

export type RecoveryStore = RecoveryData & RecoveryActions

export const DEFAULT_EMERGENCY_ACTIONS: EmergencyAction[] = [
  { id: 'call-sponsor', label: 'Call My Sponsor', type: 'call', data: 'tel:+614****0000', icon: 'phone' },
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

export function createDefaultGarden(): Garden {
  return { seeds: {}, plots: {}, visitors: {}, standing: [] }
}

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
    discreetMode: false,
    keyringFeedback: 'jingle',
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
  journalDrafts: {},
  reflections: {},
  reflectionDrafts: {},
  dailyNotes: {},
  avatar: undefined,
  keepsakes: {},
  garden: createDefaultGarden(),
  readingDays: [],
  room: undefined,
  lastStepQuestion: {},
  stepBooks: {},
  openBookId: 'book-1',
  voiceNotes: {},
  voiceLinks: {},
  worksheetResponses: {},
  meetings: [],
  emergencyActions: DEFAULT_EMERGENCY_ACTIONS,
  hardDayPlans: [],
  fellowshipContacts: {},
  favoriteQuotes: [],
  settings: createDefaultSettings(),
  onboardingComplete: false,
  keytagNotes: {},
  homeWords: '',
  shareCard: undefined,
  streaks: createDefaultStreaks(),
  celebratedMilestones: {},
  unlockedAchievements: {},
  completedChallenges: {},
  analyticsEvents: {},
  recoveryPoints: createDefaultRecoveryPoints(),
  aiSponsorChat: { messages: {}, isTyping: false, settings: createDefaultCopilotSettings() },
  recoveryScenes: {},
  sceneUsages: {},
  sponsorLink: undefined,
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