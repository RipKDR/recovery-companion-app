// Pure helpers for the AI sponsor: context window, prompts and response parsers.
// No runtime imports, so this file can be checked directly with `node --experimental-strip-types`.
import type { CopilotSettings, DailyCard, JournalEntry, RecoveryScene, StepAnswer, Streaks } from '@/store/types'

export interface ContextWindow {
  recentStepWork?: string[]
  recentJournals?: string[]
  activeScenes?: string[]
  recentMoodTrend?: number[]
  recentCravingsTrend?: number[]
  currentStreaks?: Record<string, number>
}

export interface ContextSources {
  stepAnswers: Record<string, StepAnswer>
  journalEntries: Record<string, JournalEntry>
  recoveryScenes: Record<string, RecoveryScene>
  dailyCards: Record<string, DailyCard>
  streaks: Streaks
}

export interface WeeklyDigest {
  generatedAtISO: string
  themes: string[]
  summary: string
  insights?: string[]
  suggestions?: string[]
  readyToShare: boolean
}

export type PatternType = 'phrase' | 'theme' | 'mood' | 'trigger' | 'behavior'

export interface DetectedPattern {
  id: string
  type: PatternType
  description: string
  frequency: number
  examples: string[]
  detectedAtISO: string
}

// ---------- store value guards (the store keeps digest/patterns as `unknown`) ----------

export function isWeeklyDigest(value: unknown): value is WeeklyDigest {
  return (
    typeof value === 'object' &&
    value !== null &&
    'generatedAtISO' in value &&
    typeof value.generatedAtISO === 'string' &&
    'summary' in value &&
    typeof value.summary === 'string'
  )
}

function isDetectedPattern(value: unknown): value is DetectedPattern {
  return (
    typeof value === 'object' &&
    value !== null &&
    'id' in value &&
    typeof value.id === 'string' &&
    'description' in value &&
    typeof value.description === 'string'
  )
}

export function toDetectedPatterns(value: unknown): DetectedPattern[] | undefined {
  return Array.isArray(value) ? value.filter(isDetectedPattern) : undefined
}

// ---------- context window ----------

function truncate(text: string, max: number) {
  return text.length > max ? text.substring(0, max) + '...' : text
}

function recentStepWork(stepAnswers: Record<string, StepAnswer>, limit = 5) {
  return Object.values(stepAnswers)
    .sort((a, b) => new Date(b.updatedAtISO).getTime() - new Date(a.updatedAtISO).getTime())
    .slice(0, limit)
    .map((answer) => `Step ${answer.stepNumber}: ${truncate(answer.answer, 150)}`)
}

function recentJournals(journalEntries: Record<string, JournalEntry>, limit = 5) {
  return Object.values(journalEntries)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, limit)
    .map((entry) => {
      const date = new Date(entry.date).toLocaleDateString()
      const mood = entry.mood !== undefined ? ` (Mood: ${entry.mood}/10)` : ''
      const trigger = entry.isTrigger ? ' [Trigger]' : ''
      return `${date}${mood}${trigger}: ${truncate(entry.content, 200)}`
    })
}

function sceneLabel(scene: RecoveryScene): string {
  if ('label' in scene && typeof scene.label === 'string') return scene.label
  return scene.name ?? ''
}

function sceneActionLabels(scene: RecoveryScene): string {
  if (!('actions' in scene) || !Array.isArray(scene.actions)) return ''
  return scene.actions
    .map((action: unknown) =>
      typeof action === 'object' && action !== null && 'label' in action && typeof action.label === 'string' ? action.label : '',
    )
    .join(', ')
}

function activeScenes(recoveryScenes: Record<string, RecoveryScene>) {
  return Object.values(recoveryScenes)
    .filter((scene) => scene.active)
    .map((scene) => `${sceneLabel(scene)}: Triggers (${scene.triggers.join(', ')}), Actions (${sceneActionLabels(scene)})`)
}

function currentStreaks(streaks: Streaks) {
  return {
    journaling: streaks.journaling.current,
    dailyCards: streaks.dailyCards.current,
    meetings: streaks.meetings.current,
    stepWork: streaks.stepWork.current,
    recoveryRhythm: streaks.recoveryRhythm.current,
  }
}

/** Pulse-check values for the last `days` days, oldest first. Cards are looked up by UTC date, as in the original. */
function pulseTrend(dailyCards: Record<string, DailyCard>, pick: (card: DailyCard) => number | undefined, days = 7) {
  const values: number[] = []
  const now = new Date()
  for (let offset = days - 1; offset >= 0; offset--) {
    const day = new Date(now)
    day.setDate(day.getDate() - offset)
    const card = dailyCards[day.toISOString().split('T')[0]]
    const value = card ? pick(card) : undefined
    if (value !== undefined) values.push(value)
  }
  return values
}

export function buildContextWindow(settings: CopilotSettings, sources: ContextSources): ContextWindow {
  const context: ContextWindow = {}
  if (settings.includeStepWork) context.recentStepWork = recentStepWork(sources.stepAnswers)
  if (settings.includeJournals) context.recentJournals = recentJournals(sources.journalEntries)
  if (settings.includeScenes) context.activeScenes = activeScenes(sources.recoveryScenes)
  if (settings.includeDailyCards) {
    // Mood 0 is skipped (truthiness check) while craving 0 counts, as in the original.
    context.recentMoodTrend = pulseTrend(sources.dailyCards, (card) => card.middayPulseCheck?.mood || undefined)
    context.recentCravingsTrend = pulseTrend(sources.dailyCards, (card) => card.middayPulseCheck?.craving)
  }
  context.currentStreaks = currentStreaks(sources.streaks)
  return context
}

function average(values: number[]) {
  return values.reduce((sum, value) => sum + value, 0) / values.length
}

export function formatContext(context: ContextWindow): string {
  const lines: string[] = []
  const numbered = (heading: string, items?: string[]) => {
    if (!items || items.length === 0) return
    lines.push(heading)
    items.forEach((item, index) => lines.push(`${index + 1}. ${item}`))
  }
  numbered('## Recent Step Work', context.recentStepWork)
  numbered('\n## Recent Journal Entries', context.recentJournals)
  numbered('\n## Active Recovery Scenes', context.activeScenes)
  if (context.currentStreaks) {
    lines.push('\n## Current Streaks')
    for (const [name, days] of Object.entries(context.currentStreaks)) {
      if (days > 0) lines.push(`- ${name}: ${days} days`)
    }
  }
  if (context.recentMoodTrend && context.recentMoodTrend.length > 0) {
    lines.push('\n## Mood Trend (Last 7 Days)')
    lines.push(`Average mood: ${average(context.recentMoodTrend).toFixed(1)}/5`)
  }
  if (context.recentCravingsTrend && context.recentCravingsTrend.length > 0) {
    lines.push('\n## Cravings Trend (Last 7 Days)')
    lines.push(`Average cravings intensity: ${average(context.recentCravingsTrend).toFixed(1)}/10`)
  }
  return lines.join('\n')
}

// ---------- prompts (copied verbatim from the original) ----------

const SYSTEM_PROMPT = `You are a recovery companion helping someone in 12-step recovery.

YOUR ROLE:
- You are NOT a therapist or sponsor - you're a digital companion
- Always encourage human connection (sponsor, meetings, recovery friends)
- Never quote copyrighted recovery literature - paraphrase and summarize only
- Ground your responses in the user's own data (step work, journals, scenes, daily check-ins)
- Be supportive, empathetic, and recovery-focused
- Help users process their own thoughts, not give medical advice

COMMUNICATION STYLE:
- Warm but real - like talking to a trusted friend who's been there
- Direct when needed - recovery companions give honest feedback
- Reference their personal data to show you know them
- Ask follow-up questions about previous conversations
- Use "we" and "us" language (the recovery community)
- Be conversational, not clinical

CRISIS DETECTION:
If you detect any of these, provide an immediate action plan:
- Mention of using or strong cravings
- Suicidal thoughts or self-harm
- Extreme isolation or hopelessness
- Talk of giving up on recovery
- Dangerous situations

EMERGENCY RESOURCES TO SHARE IN CRISIS:
- 988 - Mental Health Crisis Lifeline
- 911 - Immediate emergency
- Their sponsor (encourage them to call NOW)
- NA/AA Hotline: 1-800-662-4357
- Go to a meeting immediately
- Text a fellowship friend right now

Remember: You're their recovery companion. You know their journey. Reference it. Build on it. Help them grow.`

export function buildChatPrompt(userMessage: string, context: ContextWindow): string {
  const formatted = formatContext(context)
  let prompt = `${SYSTEM_PROMPT}\n\n`
  if (formatted.trim()) prompt += `## USER'S RECOVERY CONTEXT\n${formatted}\n\n`
  prompt += `## CURRENT CONVERSATION\nUser: ${userMessage}\n\n`
  prompt += 'Please respond as their recovery companion, using the context above to provide personalized support.'
  return prompt
}

export function buildDigestPrompt(context: ContextWindow, start: string, end: string): string {
  const formatted = formatContext(context)
  let prompt = `${SYSTEM_PROMPT}\n\n`
  prompt += '## TASK: Generate Weekly Recovery Digest\n'
  prompt += `Period: ${start} to ${end}\n\n`
  if (formatted.trim()) prompt += `## USER'S WEEKLY DATA\n${formatted}\n\n`
  prompt += "Please analyze this week's recovery data and generate a digest that includes:\n"
  prompt += '1. 2-3 key themes you notice in their recovery journey this week\n'
  prompt += '2. A brief summary (2-3 paragraphs) of their week\n'
  prompt += '3. 2-3 insights or observations about patterns or progress\n'
  prompt += '4. 2-3 gentle suggestions for the week ahead\n\n'
  prompt += 'Write in a warm, supportive tone. Celebrate progress, acknowledge challenges, and encourage continued growth.'
  return prompt
}

export function buildMeetingPrepPrompt(share: string, context?: ContextWindow): string {
  let prompt = `${SYSTEM_PROMPT}\n\n`
  prompt += '## TASK: Help Prepare Share for Meeting\n\n'
  prompt += `The user wants to share this at a meeting:\n"${share}"\n\n`
  if (context) {
    const formatted = formatContext(context)
    if (formatted.trim()) prompt += `## CONTEXT\n${formatted}\n\n`
  }
  prompt += 'Please help them:\n'
  prompt += '1. Phrase their share in a clear, honest way\n'
  prompt += '2. Identify 2-3 key points they might want to emphasize\n'
  prompt += '3. Suggest how to connect their share to recovery principles\n'
  prompt += '4. Provide encouragement and support\n\n'
  prompt += 'Remember: Meeting shares should be honest, brief, and focused on recovery. Help them find their voice.'
  return prompt
}

export function buildPatternPrompt(context: ContextWindow): string {
  const formatted = formatContext(context)
  let prompt = `${SYSTEM_PROMPT}\n\n`
  prompt += '## TASK: Detect Patterns in Recovery Journey\n\n'
  if (formatted.trim()) prompt += `## USER'S RECOVERY DATA\n${formatted}\n\n`
  prompt += "Please analyze the user's recovery data and identify:\n"
  prompt += '1. Recurring phrases or themes in their journal entries\n'
  prompt += '2. Mood patterns (when do they tend to feel better/worse?)\n'
  prompt += '3. Trigger patterns (what situations or feelings recur?)\n'
  prompt += '4. Behavioral patterns (what actions do they take consistently?)\n'
  prompt += '5. Progress patterns (what improvements do you notice?)\n\n'
  prompt += 'For each pattern, provide:\n'
  prompt += '- A clear description\n'
  prompt += '- How often it appears\n'
  prompt += '- 2-3 examples from their data\n'
  prompt += '- A gentle suggestion for exploration\n\n'
  prompt += 'Be supportive and non-judgmental. Patterns are opportunities for growth.'
  return prompt
}

/** Sunday-to-Saturday range of the current week as UTC YYYY-MM-DD strings. */
export function getCurrentWeekRange(): { start: string; end: string } {
  const now = new Date()
  const start = new Date(now)
  start.setDate(now.getDate() - now.getDay())
  start.setHours(0, 0, 0, 0)
  const end = new Date(start)
  end.setDate(start.getDate() + 6)
  end.setHours(23, 59, 59, 999)
  return { start: start.toISOString().split('T')[0], end: end.toISOString().split('T')[0] }
}

// ---------- response parsers ----------

function stripListMarker(line: string) {
  return line
    .replace(/^[-•*]\s*/, '')
    .replace(/^\d+\.\s*/, '')
    .trim()
}

function collectSection(text: string, pattern: RegExp, minLength: number): string[] {
  const match = text.match(pattern)
  if (!match) return []
  return match[1]
    .split('\n')
    .filter((line) => line.trim())
    .map(stripListMarker)
    .filter((line) => line && line.length > minLength)
}

export function parseDigestResponse(text: string): Omit<WeeklyDigest, 'generatedAtISO' | 'readyToShare'> {
  const themes = collectSection(text, /(?:themes?|key points?)[:\n]+(.*?)(?:\n\n|\n##|$)/is, 10)

  let summary = ''
  const summaryMatch = text.match(/(?:summary|overview)[:\n]+(.*?)(?:\n\n##|\n###|$)/is)
  if (summaryMatch) summary = summaryMatch[1].trim()
  else {
    const longParagraphs = text.split('\n\n').filter((paragraph) => paragraph.trim().length > 50)
    if (longParagraphs.length > 0) summary = longParagraphs[0].trim()
  }

  const insights = collectSection(text, /(?:insights?|observations?)[:\n]+(.*?)(?:\n\n##|\n###|$)/is, 20)
  const suggestions = collectSection(text, /(?:suggestions?|recommendations?)[:\n]+(.*?)(?:\n\n##|\n###|$)/is, 20)

  if (themes.length === 0) {
    for (const line of text.split('\n').slice(0, 5)) {
      const cleaned = stripListMarker(line)
      if (cleaned && cleaned.length > 15 && cleaned.length < 100) themes.push(cleaned)
    }
  }
  if (!summary) summary = text.substring(0, 500).trim()

  return {
    themes: themes.slice(0, 5),
    summary,
    insights: insights.length > 0 ? insights.slice(0, 5) : undefined,
    suggestions: suggestions.length > 0 ? suggestions.slice(0, 5) : undefined,
  }
}

function classifyPattern(line: string): PatternType {
  const lower = line.toLowerCase()
  if (lower.includes('mood') || lower.includes('feeling')) return 'mood'
  if (lower.includes('trigger') || lower.includes('situation')) return 'trigger'
  if (lower.includes('behavior') || lower.includes('action')) return 'behavior'
  if (lower.includes('phrase') || lower.includes('word')) return 'phrase'
  return 'theme'
}

export function parsePatternResponse(text: string): DetectedPattern[] {
  const patterns: DetectedPattern[] = []
  let current: { type: PatternType; description: string; frequency: number; examples: string[] } | null = null
  let section: 'description' | 'examples' = 'description'

  const flush = () => {
    if (current && current.description) {
      patterns.push({
        id: `pattern_${Date.now()}_${patterns.length}`,
        type: current.type,
        description: current.description,
        frequency: current.frequency || 1,
        examples: current.examples,
        detectedAtISO: new Date().toISOString(),
      })
    }
  }

  for (const rawLine of text.split('\n')) {
    const line = rawLine.trim()
    if (/^\d+\.|^[-•*]/.test(line) || /^##|^###/.test(line)) {
      flush()
      current = {
        type: classifyPattern(line),
        description: line
          .replace(/^\d+\.\s*/, '')
          .replace(/^[-•*]\s*/, '')
          .replace(/^##+\s*/, '')
          .trim(),
        frequency: 1,
        examples: [],
      }
      section = 'description'
    } else if (current) {
      const lower = line.toLowerCase()
      if (lower.includes('frequency') || lower.includes('appears')) {
        const count = line.match(/\d+/)
        if (count) current.frequency = parseInt(count[0], 10)
      } else if (lower.includes('example')) {
        section = 'examples'
      } else if (line.length > 20 && section === 'examples') {
        current.examples.push(stripListMarker(line))
      } else if (line.length > 10 && section === 'description') {
        current.description += ' ' + line
      }
    }
  }
  flush()
  return patterns.slice(0, 10)
}

/** Up to 3 suggestions: list items longer than 20 chars, else the first long paragraphs. */
export function parseMeetingPrepResponse(text: string): string[] {
  const suggestions: string[] = []
  for (const rawLine of text.split('\n')) {
    const line = rawLine.trim()
    if (/^\d+\./.test(line) || /^[-•*]/.test(line)) {
      const cleaned = line
        .replace(/^\d+\.\s*/, '')
        .replace(/^[-•*]\s*/, '')
        .trim()
      if (cleaned.length > 20) suggestions.push(cleaned)
    }
  }
  if (suggestions.length === 0) {
    const paragraphs = text.split('\n\n').filter((paragraph) => paragraph.trim().length > 50)
    suggestions.push(...paragraphs.slice(0, 3).map((paragraph) => paragraph.trim()))
  }
  return suggestions.slice(0, 3)
}
