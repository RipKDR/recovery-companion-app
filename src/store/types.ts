export type StayedCleanAnswer = 'yes' | 'no' | 'close-call'

export interface HardDayPlan {
  date: string
  name: string
  person: string
  meeting: string
}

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
  /** Later passes at the same question are 2, 3 …; absent means the first. */
  round?: number
  /** The question's wording when it was answered, so a later content change never moves old words. */
  questionText?: string
}

/** Through a step with a sponsor: their first name, and the day. A step is finished by this, not by a count. */
import type { StepSignoff } from '@/lib/step-signoff'

export type { StepSignoff }

/** What the member put on the front of a step book. */
export interface BookCover {
  title: string
  /** A second, smaller line. */
  line?: string
  /** A cover id from the book catalogue, or a #rrggbb colour of their own. */
  colour: string
  /** A pattern id from the book catalogue. */
  pattern?: string
  /** Their own picture or drawing, by lib/media id. */
  pictureId?: string
}

/** One time through the steps. Read through allBooks: the open book keeps its answers in `stepAnswers`. */
export interface StepBook {
  id: string
  cover: BookCover
  /** Empty for the first book when it was begun before books existed. */
  startedAtISO: ISODateString
  answers: Record<string, StepAnswer>
  lastStepQuestion: Record<number, string>
  updatedAtISO: ISODateString
  /** Steps gone through with a sponsor, by step number. Absent on books made before signoff. */
  signoffs?: Record<number, StepSignoff>
}

/** A recording someone left for the member. The sound is in lib/media, under `mediaId`. */
export interface VoiceNote {
  id: string
  /** Copied, so it still reads if the contact is removed. */
  from: string
  contactId?: string
  /** The keytag it hangs on. */
  tagId: string
  mediaId: string
  /** Seconds. */
  duration: number
  source: 'link' | 'here' | 'file'
  /** Its name in the mailbox, so a note collected once is never collected twice. */
  remoteName?: string
  /** How they chose to look. It came sealed inside the note, and goes when the note does. */
  look?: Look
  /** Set when the member picked this look over others from the same person. The latest one counts. */
  lookKeptAtISO?: ISODateString
  receivedAtISO: ISODateString
  heardAtISO?: ISODateString
  updatedAtISO: ISODateString
}
export type NewVoiceNote = Omit<VoiceNote, 'id' | 'receivedAtISO' | 'heardAtISO' | 'updatedAtISO'>

/** One contact's private link for leaving voice notes. The read token never leaves this phone except to collect them. */
export interface VoiceLink {
  id: string
  contactId: string
  name: string
  key: string
  readToken: string
  createdAtISO: ISODateString
  /** Set when Stop did not reach the server, so it is tried again. */
  stopRequested?: boolean
}

export type SponsorLinkError = 'offline' | 'server' | 'rejected' | 'too-large'

/** Write token stays on this phone. The link carries id and key only. */
export interface SponsorLink {
  id: string
  key: string
  writeToken: string
  createdAtISO: ISODateString
  publishedAtISO?: ISODateString
  /** Block fresh uploads across restarts until Stop sharing succeeds. */
  stopRequested?: boolean
  publishedFingerprint?: string
  tooLargeFingerprint?: string
  lastError?: SponsorLinkError
  publishDay?: string
  publishCount?: number
  /** New links send only an explicitly selected, previewed and confirmed subset. Legacy links omit this. */
  reviewedOnly?: true
  /** Store keys ("step:questionId") in the last confirmed upload for a reviewed link. */
  sharedAnswerKeys?: string[]
}

export interface MiddayPulseCheck {
  mood?: number
  craving?: number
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
  /** Unfinished edits, kept separate from saved check-ins and their summaries. */
  checkInDrafts?: Partial<Record<'morning' | 'midday' | 'evening', CheckInDraft>>
}

export interface CheckInDraft {
  morningIntention?: string
  morningIntentionCustom?: string
  morningReminder?: string
  middayMood?: number
  middayCraving?: number
  middayContext?: string[]
  eveningStayedClean?: StayedCleanAnswer
  eveningStayedConnected?: StayedConnected
  eveningGratitude?: string
  eveningImprovement?: string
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

/** What a member heard at a meeting that stayed with them. Never an entry, sponsor answer or AI context. */
export interface Reflection {
  id: string
  /** The day it is about, YYYY-MM-DD. */
  date: string
  /** What spoke to them. The only part a saved reflection needs. */
  spoke: string
  /** What they might share, in their own words. */
  share?: string
  label?: string
  /** The logged or listed meeting it came from. The name is copied, so it still reads if that meeting is removed. */
  meetingId?: string
  meetingName?: string
  createdAtISO: ISODateString
  updatedAtISO: ISODateString
}
export type ReflectionDraft = Pick<Reflection, 'date' | 'spoke' | 'share' | 'label' | 'meetingId' | 'meetingName'>

/** One day's private note beside that day's reading. Keyed by the member's local date. Holds only what they typed. */
export interface DailyNote {
  /** YYYY-MM-DD in the member's own time zone. */
  date: string
  readingTitle?: string
  share?: string
  reflection?: string
  updatedAtISO: ISODateString
}

/** A tree from an earlier clean date. It stays: those days happened. */
export interface StandingTree {
  id: string
  /** The clean date it grew from. */
  cleanDateISO: ISODateString
  days: number
}

export interface Garden {
  /** When each seed was found, by keytag id. Only ever added to. */
  seeds: Record<string, ISODateString>
  /** What is planted where: plot number to seed id. */
  plots: Record<string, string>
  /** When each visitor first turned up. Only ever added to. */
  visitors: Record<string, ISODateString>
  standing: StandingTree[]
}

/** The meeting the member is sitting in, kept so a locked phone loses nothing. Cleared when they leave the room. */
export interface RoomSession {
  startedAtISO: ISODateString
  meetingId?: string
  meetingName?: string
  meetingProgram?: string
  lines: string[]
  /** A line still being typed, kept so a page the phone drops from memory comes back with it. */
  draft?: string
  /** Their own words for a share, or a starter they are holding on to. */
  share: string
  /** Squares marked on the bingo card. */
  marked: number[]
}

/** What someone looks like. Every part is an id from the avatar catalogue; an unknown id is drawn plain. */
export interface Look {
  skin: string
  hair: string
  hairColour: string
  face: string
  facialHair?: string
  glasses: string
  clothing: string
  clothingColour: string
  age?: string
  shape?: string
  build?: string
  chest?: string
  wrap?: string
  eyes?: string
  iris?: string
  brows?: string
  nose?: string
  lips?: string
  lipstick?: string
  frames?: string
  earring?: string
  freckles?: string
  lashes?: string
  nosering?: string
  browcut?: string
  neck?: string
  tattoo?: string
  holding?: string
  pattern?: string
}

/** The member's own figure. */
export interface Avatar extends Look {
  /** Keepsakes worn or carried, by id. */
  wearing: string[]
}

/** A keepsake once found stays found, whatever happens to the clean date. */
export interface FoundKeepsake {
  id: string
  foundAtISO: ISODateString
  /** Absent until the member has opened the drawer since it arrived. */
  seenAtISO?: ISODateString
}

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
  isHomeGroup?: boolean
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

/** What the Home keyring does when it is handled or a keytag arrives: sound and haptics, haptics only, or nothing. */
export type KeyringFeedback = 'jingle' | 'touch' | 'silent'

export interface Settings {
  theme: 'system' | 'light' | 'dark'
  highContrast: boolean
  reducedMotion: boolean
  cloudSync: boolean
  notifications: NotificationSettings
  enableVoiceRecording: boolean
  /** The invitation on Home to ask for a voice: dismissed, or done its job. */
  voiceInviteOff?: boolean
  analytics: AnalyticsSettings
  /** Shared-phone mode: plain shapes instead of keytags and no recovery words on Home. */
  discreetMode: boolean
  keyringFeedback: KeyringFeedback
  /** Optional next action pinned above the member’s chosen sections. */
  homeAction?: 'contacts' | 'meetings' | 'none'
  /** Absent until the member arranges Home. */
  homeSections?: HomeSectionPref[]
  /** Keep the shared-phone arrangement independent of the member’s personal one. */
  discreetSections?: HomeSectionPref[]
  homeCover?: 'keyring' | 'pocket' | 'today'
  /**
   * Where the app's colour comes from. Absent or 'keytag' follows the newest keytag on the ring; 'tag' holds on to the
   * one named in inkTag; 'custom' is the member's own inkColour. The rest are fixed looks.
   */
  ink?: 'keytag' | 'tag' | 'custom' | 'graphite' | 'jade' | 'berry' | 'ocean'
  inkTag?: string
  /** #rrggbb. */
  inkColour?: string
  /** How far the colour reaches into the background. Absent means soft. */
  inkDepth?: 'none' | 'soft' | 'deep'
  /** The background kept, or 'none'. Absent follows the newest one unlocked. */
  scene?: string
  /** References a contact rather than keeping a second copy of their details. */
  talkContactId?: string
  talkWords?: string
  talkRegion?: string
  /** Absent until the member changes the keyring's look. */
  keyringMetal?: string
  keyringStrap?: string
  /** The share timer's chosen buzzer and share length, for whoever keeps time at a meeting. */
  shareTimerBuzzer?: string
  shareTimerSeconds?: number
  /** The member's figure beside their Home. Off until they turn it on; never shown in discreet mode. */
  avatarOnHome?: boolean
  /** Where to look for meetings: { state }, { area } or { near }, a point rounded to about a kilometre. Read through meetingPlace. */
  meetingPlace?: unknown
  /** One local intention for an exact start, never a recurring reminder or attendance. */
  meetingPlan?: { id: string; start: number }
}

/** One part of Home and whether it shows. The order of the list is the order on the screen. */
export interface HomeSectionPref {
  id: string
  shown: boolean
}

/** What the member wrote on the back of a keytag: where they got it, who was there. */
export interface KeytagNote {
  text: string
  updatedAtISO: ISODateString
}

/** The first name and number behind the member's own code on Contacts. Never shown until they open it. */
export interface ShareCard {
  name: string
  phone: string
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
