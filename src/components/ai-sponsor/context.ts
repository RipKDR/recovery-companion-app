// Pure helpers for the AI sponsor: context window, prompts and response parsers.
// Runtime imports stay relative, so this file can be checked directly with `node --experimental-strip-types`.
import { getTodayDateKey } from '../../lib/time.ts'
import type { CopilotSettings, DailyCard, JournalEntry, StepAnswer } from '@/store/types'

/** The day key `offset` days from today on the member's calendar, the way check-ins are keyed. UTC's day runs late. */
const dayFromToday = (offset: number, timeZone?: string) =>
  new Date(Date.parse(`${getTodayDateKey(timeZone)}T00:00:00Z`) + offset * 86_400_000).toISOString().slice(0, 10)

export interface ContextWindow {
  recentStepWork?: string[]
  recentJournals?: string[]
  recentMoodTrend?: number[]
  recentCravingsTrend?: number[]
}

export interface ContextSources {
  stepAnswers: Record<string, StepAnswer>
  journalEntries: Record<string, JournalEntry>
  dailyCards: Record<string, DailyCard>
  timeZone?: string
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

/** Pulse-check values for the last `days` days, oldest first. */
function pulseTrend({ dailyCards, timeZone }: ContextSources, pick: (card: DailyCard) => number | undefined, days = 7) {
  const values: number[] = []
  for (let offset = days - 1; offset >= 0; offset--) {
    const card = dailyCards[dayFromToday(-offset, timeZone)]
    const value = card ? pick(card) : undefined
    if (value !== undefined) values.push(value)
  }
  return values
}

export function buildContextWindow(settings: CopilotSettings, sources: ContextSources): ContextWindow {
  const context: ContextWindow = {}
  if (settings.includeStepWork) context.recentStepWork = recentStepWork(sources.stepAnswers)
  if (settings.includeJournals) context.recentJournals = recentJournals(sources.journalEntries)
  if (settings.includeDailyCards) {
    // Mood 0 is skipped (truthiness check) while craving 0 counts, as in the original.
    context.recentMoodTrend = pulseTrend(sources, (card) => card.middayPulseCheck?.mood || undefined)
    context.recentCravingsTrend = pulseTrend(sources, (card) => card.middayPulseCheck?.craving)
  }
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

// ---------- prompts ----------
// The server puts its own system prompt first. These describe the task and carry any data, so the member can be shown
// exactly what goes. Keep crisis numbers out of them.

export function buildDigestPrompt(context: ContextWindow, start: string, end: string): string {
  const formatted = formatContext(context)
  let prompt = '## TASK: Generate Weekly Recovery Digest\n'
  prompt += `Period: ${start} to ${end}\n\n`
  if (formatted.trim()) prompt += `## USER'S RECENT DATA\n${formatted}\n\n`
  prompt += "Please analyze this week's recovery data and generate a digest that includes:\n"
  prompt += '1. 2-3 key themes you notice in their recovery journey this week\n'
  prompt += '2. A brief summary (2-3 paragraphs) of their week\n'
  prompt += '3. 2-3 insights or observations about patterns or progress\n'
  prompt += '4. 2-3 gentle suggestions for the week ahead\n\n'
  prompt += 'Write in a warm, supportive tone. Celebrate progress, acknowledge challenges, and encourage continued growth.'
  return prompt
}

export function buildMeetingPrepPrompt(share: string): string {
  let prompt = '## TASK: Help Prepare Share for Meeting\n\n'
  prompt += `The user wants to share this at a meeting:\n"${share}"\n\n`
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
  let prompt = '## TASK: Detect Patterns in Recovery Journey\n\n'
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

/** Sunday-to-Saturday range of the member's current week as YYYY-MM-DD strings. */
export function getCurrentWeekRange(timeZone?: string): { start: string; end: string } {
  const sunday = -new Date(`${dayFromToday(0, timeZone)}T00:00:00Z`).getUTCDay()
  return { start: dayFromToday(sunday, timeZone), end: dayFromToday(sunday + 6, timeZone) }
}

// ---------- response parsers ----------

/** Bold and italic markers, which the views show as plain text. */
function plain(text: string) {
  return text.replace(/\*\*(.+?)\*\*/g, '$1').replace(/__(.+?)__/g, '$1')
}

function stripListMarker(line: string) {
  return plain(
    line
      .replace(/^[-•*]\s*/, '')
      .replace(/^\d+\.\s*/, '')
      .trim(),
  )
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

// A section runs until the next line that starts another section's label ("Insights:", "## Suggestions", "**Summary**").
// The original stopped only at "##" headings or the end, so a plain "Summary:" swallowed every section after it.
const SECTION_LABELS = 'themes?|key points?|summary|overview|insights?|observations?|suggestions?|recommendations?'
const LABEL_START = String.raw`[ \t]*(?:#+[ \t]*)?(?:\*\*)?(?:(?:key|main|weekly)[ \t]+)?`
const NEXT_SECTION = String.raw`(?=\n${LABEL_START}(?:${SECTION_LABELS})\b|$)`

function sectionPattern(labels: string): RegExp {
  return new RegExp(String.raw`(?:^|\n)${LABEL_START}(?:${labels})\b[^\n:]*?(?:\*\*)?[ \t]*:?[ \t]*\n?([\s\S]*?)` + NEXT_SECTION, 'i')
}

export function parseDigestResponse(text: string): Omit<WeeklyDigest, 'generatedAtISO' | 'readyToShare'> {
  const themes = collectSection(text, sectionPattern('themes?|key points?'), 10)

  let summary = ''
  const summaryMatch = text.match(sectionPattern('summary|overview'))
  if (summaryMatch && summaryMatch[1].trim()) summary = summaryMatch[1].trim()
  else {
    const longParagraphs = text.split('\n\n').filter((paragraph) => paragraph.trim().length > 50)
    if (longParagraphs.length > 0) summary = longParagraphs[0].trim()
  }

  const insights = collectSection(text, sectionPattern('insights?|observations?'), 20)
  const suggestions = collectSection(text, sectionPattern('suggestions?|recommendations?'), 20)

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

  // Patterns are numbered (or headed) and their examples bulleted under them; when the patterns themselves are
  // bullets, an example is an indented bullet. The original started a new pattern at every bullet, examples included.
  let numbered = false
  for (const rawLine of text.split('\n')) {
    const line = rawLine.trim()
    const startsNumbered = /^\d+\.|^##/.test(line)
    const isBullet = /^[-•*]/.test(line)
    const isExample = isBullet && current !== null && ((section === 'examples' && numbered) || /^\s/.test(rawLine))
    if (startsNumbered || (isBullet && !isExample)) {
      if (!current && startsNumbered) numbered = true
      flush()
      current = {
        type: classifyPattern(line),
        description: plain(
          line
            .replace(/^\d+\.\s*/, '')
            .replace(/^[-•*]\s*/, '')
            .replace(/^##+\s*/, '')
            .trim(),
        ),
        frequency: 1,
        examples: [],
      }
      section = 'description'
    } else if (current) {
      const lower = line.toLowerCase()
      if (isExample) {
        if (line.length > 20) current.examples.push(stripListMarker(line))
      } else if (lower.includes('frequency') || lower.includes('appears')) {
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
      const cleaned = stripListMarker(line)
      if (cleaned.length > 20) suggestions.push(cleaned)
    }
  }
  if (suggestions.length === 0) {
    const paragraphs = text.split('\n\n').filter((paragraph) => paragraph.trim().length > 50)
    suggestions.push(...paragraphs.slice(0, 3).map((paragraph) => paragraph.trim()))
  }
  return suggestions.slice(0, 3)
}
