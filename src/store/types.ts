export type StayedCleanAnswer = 'yes' | 'no' | 'close-call'

export interface StayedConnected {
  meetings: boolean
  sponsor: boolean
  recoveryFriends: boolean
}

// Persisted entity types for the recovery companion store.
// Fields the store itself reads or writes are required; fields only pages use are optional.
// Page agents may add optional fields here, but must not rename or remove existing ones.

export type ISODateString = string

export interface Profile {
  id: string
  name: string
  cleanDate: ISODateString
  timezone: string
  hasPasscode: boolean
  sponsorName?: string
  sponsorPhone?: string
}

export interface StepAnswer {
  questionId: string
  stepNumber: number
  answer: string
  updatedAtISO: ISODateString
}

export interface MiddayPulseCheck {
  mood: number
  craving: number
  context: string[]
  timestampISO: ISODateString
}

export interface DailyCard {
  id: string
  date: string
  morningCompleted: boolean
  eveningCompleted: boolean
  middayCompleted: boolean
  morningIntention?: string
  morningIntentionCustom?: string
  morningReminder?: string
  middayPulseCheck?: MiddayPulseCheck
  eveningStayedClean?: StayedCleanAnswer
  eveningStayedConnected?: StayedConnected
  eveningGratitude?: string
  eveningImprovement?: string
  gratitudeItems?: string[]
  updatedAtISO: ISODateString
}

export interface JournalEntry {
  id: string
  date: ISODateString
  content: string
  mood?: number
  tags: string[]
  isTrigger?: boolean
  triggerType?: string
  triggerIntensity?: number
  copingActions?: string[]
  audioData?: string
  audioDuration?: number
  updatedAtISO: ISODateString
}
export type NewJournalEntry = Omit<JournalEntry, 'id' | 'updatedAtISO'>

export interface WorksheetResponse {
  id: string
  templateId: string
  responses: Record<string, unknown>
  createdAtISO: ISODateString
  updatedAtISO: ISODateString
}
export type NewWorksheetResponse = Omit<WorksheetResponse, 'id' | 'createdAtISO' | 'updatedAtISO'>

export interface Meeting {
  id: string
  date: ISODateString
  name?: string
  isFavorite?: boolean
  reminderEnabled?: boolean
  reminderMinutesBefore?: number
  [key: string]: unknown
}

export interface MeetingCache {
  meetings: Meeting[]
  expiresAtISO: ISODateString
  [key: string]: unknown
}

export type MeetingSearchFilters = Record<string, unknown>

export interface EmergencyAction {
  id: string
  label: string
  type: 'call' | 'exercise' | 'timer' | 'notes' | string
  data: string
  icon: string
}

export type RelationshipType = 'sponsor' | 'friend' | string

export interface FellowshipContact {
  id: string
  name: string
  phone?: string
  email?: string
  relationshipType: RelationshipType
  isEmergencyContact: boolean
  notes?: string
  createdAtISO: ISODateString
  updatedAtISO: ISODateString
}
export type NewFellowshipContact = Omit<FellowshipContact, 'id' | 'createdAtISO' | 'updatedAtISO'>

export interface TimeSetting {
  enabled: boolean
  time: string
}

export interface NotificationSettings {
  enabled: boolean
  permission: NotificationPermission
  morningCheckIn: TimeSetting
  eveningReflection: TimeSetting
  middayPulseCheck: TimeSetting
  milestoneAlerts: boolean
  streakReminders: boolean
  challengeReminders: boolean
  quietHours: { enabled: boolean; start: string; end: string }
  jitaiNotifications: { enabled: boolean; respectQuietHours: boolean; maxPerDay: number }
  meetingReminders: { enabled: boolean; minutesBefore: number[]; respectQuietHours: boolean }
}

export interface AnalyticsSettings {
  enabled: boolean
  collectUsageData: boolean
  collectPerformanceData: boolean
  retentionDays: number
}

export interface Settings {
  theme: 'system' | 'light' | 'dark'
  highContrast: boolean
  reducedMotion: boolean
  cloudSync: boolean
  notifications: NotificationSettings
  enableVoiceRecording: boolean
  analytics: AnalyticsSettings
}

export type StreakType = 'journaling' | 'dailyCards' | 'meetings' | 'stepWork' | 'recoveryRhythm'

export interface Streak {
  type: StreakType
  current: number
  longest: number
  lastActivityDate: ISODateString
  startDate: ISODateString
  history: { date: string; completed: boolean }[]
}

export type Streaks = Record<StreakType, Streak>

export interface CelebratedMilestone {
  id: string
  [key: string]: unknown
}

export interface UnlockedAchievement {
  achievementId: string
  [key: string]: unknown
}

export interface CompletedChallenge {
  id: string
  challengeId: string
  completedAtISO: ISODateString
  notes?: string
}

export interface AnalyticsEvent {
  id: string
  type: string
  timestamp: ISODateString
  metadata?: Record<string, unknown>
}

export interface PointsBalance {
  current: number
  lifetimeEarned: number
  lifetimeRedeemed: number
}

export interface PointsTransaction {
  id: string
  type: 'award' | 'redeem'
  amount: number
  reason: string
  source: string
  relatedId?: string
  timestamp: ISODateString
  metadata?: Record<string, unknown>
}

export interface Reward {
  id: string
  name: string
  description: string
  cost: number
  category: string
  available: boolean
  tags: string[]
}

export interface Redemption {
  id: string
  rewardId: string
  redeemedAtISO: ISODateString
  notes?: string
  transactionId: string
}

export interface RecoveryPoints {
  balance: PointsBalance
  transactions: Record<string, PointsTransaction>
  rewards: Record<string, Reward>
  redemptions: Record<string, Redemption>
}

export interface AwardPointsInput {
  amount: number
  reason: string
  source: string
  relatedId?: string
  metadata?: Record<string, unknown>
}

export interface RecoveryPointsSummary {
  currentBalance: number
  lifetimeEarned: number
  lifetimeRedeemed: number
  transactionCount: number
  awardsBySource: Record<string, number>
  lastAwardedAt?: ISODateString
  lastRedeemedAt?: ISODateString
}

export interface AISponsorMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: ISODateString
}
export type NewAISponsorMessage = Omit<AISponsorMessage, 'id' | 'timestamp'>

export interface CopilotSettings {
  includeStepWork: boolean
  includeJournals: boolean
  includeScenes: boolean
  includeDailyCards: boolean
  autoGenerateDigest: boolean
}

export interface AISponsorChat {
  messages: Record<string, AISponsorMessage>
  isTyping: boolean
  /** Partial: updateCopilotSettings merges onto whatever exists, which may be nothing after addAISponsorMessage. */
  settings?: Partial<CopilotSettings>
  lastMessageTimestamp?: ISODateString
  weeklyDigest?: unknown
  detectedPatterns?: unknown
}

export interface RecoveryScene {
  id: string
  name?: string
  triggers: string[]
  active: boolean
  timeTriggers?: { dayOfWeek?: number[]; timeRange?: { start: string; end: string } }
  usageCount: number
  lastUsedISO?: ISODateString
  createdAtISO: ISODateString
  updatedAtISO: ISODateString
}
export type NewRecoveryScene = Omit<RecoveryScene, 'id' | 'createdAtISO' | 'updatedAtISO' | 'usageCount'>

export interface SceneUsage {
  id: string
  sceneId: string
  activatedAtISO: ISODateString
  activationType: string
  actionsCompleted: string[]
  outcome?: string
  notes?: string
}

export type RelationshipRole = 'sponsor' | 'sponsee'
export type RelationshipStatus = 'pending' | 'active' | 'revoked'

export interface SponsorRelationship {
  id: string
  sponsorId: string
  sponsorCode: string
  sponseeId?: string
  role: RelationshipRole
  status: RelationshipStatus
  createdAtISO: ISODateString
  acceptedAtISO?: ISODateString
  revokedAtISO?: ISODateString
  sponsorName?: string
  sponsorPhone?: string
  sponseeName?: string
  updatedAtISO?: ISODateString
}

export interface SharedItem {
  id: string
  itemType: string
  itemId: string
  relationshipId: string
  sharedAtISO: ISODateString
  version?: number
  revokedAtISO?: ISODateString
  lastViewedAtISO?: ISODateString
  updatedAtISO?: ISODateString
}

export interface SponsorMessage {
  id: string
  threadId: string
  relationshipId: string
  senderId: string
  recipientId: string
  contentCiphertext: string
  nonce: string
  createdAtISO: ISODateString
  readAtISO?: ISODateString
  updatedAtISO?: ISODateString
}

export interface SponsorSummary {
  id: string
  relationshipId: string
  periodStartISO: ISODateString
  periodEndISO: ISODateString
  summary: string
  sharedAtISO: ISODateString
  updatedAtISO?: ISODateString
}

export type RiskSignalType =
  | 'high-cravings'
  | 'low-mood'
  | 'skipped-meetings'
  | 'isolation'
  | 'trigger-scene'
  | 'custom'

export type InterventionActionType =
  | 'show-safety-plan'
  | 'suggest-meeting'
  | 'suggest-tool'
  | 'open-scene'
  | string

export interface RiskSignalInputs {
  days?: number
  avgCraving?: number
  avgMood?: number
  gapDays?: number
  activationCount?: number
  ruleId?: string
  explanation?: string
}

export interface RiskSignal {
  id: string
  type: RiskSignalType
  severity: number
  detectedAtISO: ISODateString
  inputs: RiskSignalInputs
  suggestedActions: InterventionActionType[]
  dismissedAtISO?: ISODateString
  actedUponAtISO?: ISODateString
  outcome?: 'helped' | 'didnt-help'
}

export interface JITAICondition {
  type: 'craving-threshold' | 'mood-trend' | 'meeting-gap' | 'scene-usage' | 'custom'
  operator: 'greater-than' | 'less-than' | 'equals' | 'trending-down' | 'trending-up'
  threshold: number
  windowDays: number
}

export interface JITAIRule {
  id: string
  enabled: boolean
  condition: JITAICondition
  action: { type: InterventionActionType; priority: number; [key: string]: unknown }
  explanation?: string
  triggerCount: number
  lastTriggeredAtISO?: ISODateString
  effectivenessScore?: number
  createdAtISO: ISODateString
}
export type NewJITAIRule = Omit<JITAIRule, 'id' | 'createdAtISO' | 'triggerCount'>

export interface InterventionFeedback {
  id: string
  signalId: string
  ruleId: string
  interventionType: RiskSignalType
  helpful: boolean
  notes?: string
  timestampISO: ISODateString
}

export interface ToolContext {
  mood?: number
  craving?: number
  sceneId?: string
  triggerType?: string
}

export interface ToolOutcome {
  checkedAtISO?: ISODateString
  result: 'better' | 'same' | 'worse'
  notes?: string
  cravingChange?: number
  moodChange?: number
}

export interface CopingToolUsage {
  id: string
  toolName: string
  usedAtISO: ISODateString
  context?: ToolContext
  outcome?: ToolOutcome & { checkedAtISO: ISODateString }
}

export interface ToolBestContext {
  mood?: [number, number]
  craving?: [number, number]
  scenes?: string[]
  triggerTypes?: string[]
}

export interface CopingToolEffectiveness {
  toolName: string
  totalUses: number
  betterCount: number
  sameCount: number
  worseCount: number
  effectivenessScore: number
  averageCravingChange?: number
  averageMoodChange?: number
  bestContext: ToolBestContext
  confidenceScore: number
  lastUpdatedISO: ISODateString
}

export interface ToolRecommendation {
  toolName: string
  reason: string
  confidence: 'high' | 'medium' | 'low'
  contextMatch: boolean
}

export interface SuggestionContext {
  craving?: number
  mood?: number
  scene?: string
}

export interface SafetyPlan {
  id: string
  version: number
  active: boolean
  usageCount: number
  lastUsedISO?: ISODateString
  createdAtISO: ISODateString
  updatedAtISO: ISODateString
  contacts?: { name: string; phone?: string; [key: string]: unknown }[]
  reasonsNotToUse?: string[]
  actionsBeforeUsing?: { label: string; [key: string]: unknown }[]
  messageFromSoberMe?: string
  crisisResources?: unknown
}
export type NewSafetyPlan = Omit<SafetyPlan, 'id' | 'version' | 'createdAtISO' | 'updatedAtISO' | 'usageCount' | 'active'> & {
  active?: boolean
}

export interface SafetyPlanUsage {
  id: string
  planId: string
  activatedAtISO: ISODateString
  activationType: string
  actionsCompleted: string[]
  contactedPerson?: string
  outcome?: string
  notes?: string
}
