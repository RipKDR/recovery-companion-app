// AI Sponsor chat endpoint (Vercel function). Port of the original Express route
// (docs/reference/original-server-routes.ts) from Gemini to OpenCode Zen free models
// (OpenAI-compatible chat completions). Env: OPENCODE_API_KEY, optional AI_MODELS (comma list, tried in order).
// Request: { message, conversationHistory, userContext, contextWindow, promptType }
// Response: { response: string } on success and on error (the client shows `response`).

const MAX_CONTEXT_LENGTH = 500
const MAX_TRIGGERS = 50
const MAX_JOURNALS = 3
const MAX_MESSAGE_LENGTH = 20000 // digest and pattern prompts embed user data and run past 5k
const MAX_HISTORY = 10

import {
  EMERGENCY_NUMBERS,
  getCrisisResources,
  getNaHelpline,
  isRegion,
  type Region,
} from '../../src/components/safety-plan/crisis-resources.ts'

// Same lists the Emergency screen shows, so the AI never gives numbers that don't work where the user is.
// The original prompt hard-coded US numbers (988, 911, SAMHSA labelled as an NA/AA hotline).

function crisisBlock(region: Region): string {
  const naHelpline = getNaHelpline(region)
  const resources = naHelpline ? [...getCrisisResources(region), naHelpline] : getCrisisResources(region)
  const lines = resources.map((r) => {
    const how = [r.phone && `call ${r.phone}`, r.text && `text ${r.text}`].filter(Boolean).join(' or ')
    return `- ${r.name}${how ? `: ${how}` : ''}${r.description ? ` (${r.description})` : ''}`
  })
  return `

EMERGENCY RESOURCES TO SHARE IN CRISIS (user's region: ${region}):
- ${EMERGENCY_NUMBERS[region]} - Immediate emergency
${lines.join('\n')}
- Their sponsor (encourage them to call NOW)
- Go to a meeting immediately
- Text a fellowship friend right now

Only give the numbers listed above.`
}

const API_URL = 'https://opencode.ai/inference/openai/v1/chat/completions'
const MODELS = (process.env.AI_MODELS || 'deepseek-v4.1-flash,glm-5.3-flash').split(',').map((m) => m.trim()).filter(Boolean)
const TIMEOUT_MS = 30_000

type ChatMessage = { role: 'system' | 'user' | 'assistant'; content: string }

// Tries each model in order; a 429/5xx/timeout moves on to the next one.
async function complete(messages: ChatMessage[]): Promise<{ status: number; text: string }> {
  const key = process.env.OPENCODE_API_KEY
  if (!key) return { status: 500, text: '' }
  let status = 502
  for (const model of MODELS) {
    try {
      const res = await fetch(API_URL, {
        method: 'POST',
        headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ model, messages, max_tokens: 2048, temperature: 0.8 }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      })
      if (res.ok) {
        const data: unknown = await res.json()
        const text = isObj(data) && Array.isArray(data.choices) && isObj(data.choices[0]) && isObj(data.choices[0].message)
          ? data.choices[0].message.content
          : ''
        if (typeof text === 'string' && text.trim()) return { status: 200, text: text.trim() }
      }
      status = res.status
      console.error('ai-sponsor model failed', model, res.status)
      if (res.status === 400 || res.status === 401 || res.status === 403) break
    } catch (error) {
      status = error instanceof Error && error.name === 'TimeoutError' ? 504 : 502
      console.error('ai-sponsor model error', model, status)
    }
  }
  return { status, text: '' }
}

// Capacitor WebView origins plus local dev. ponytail: add the web origin here if a web build is deployed.
const ALLOWED_ORIGINS = new Set(['capacitor://localhost', 'https://localhost', 'http://localhost', 'http://localhost:5173'])

function cors(origin: string | null): Record<string, string> {
  if (!origin || !ALLOWED_ORIGINS.has(origin)) return {}
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    Vary: 'Origin',
  }
}

function sanitize(text: unknown, max = MAX_CONTEXT_LENGTH): string {
  if (typeof text !== 'string') return ''
  return text.replace(/[\r\n]+/g, ' ').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, max)
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const strArr = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [])
const numArr = (v: unknown): number[] => (Array.isArray(v) ? v.filter((x): x is number => typeof x === 'number' && Number.isFinite(x)) : [])
const avg = (a: number[]) => a.reduce((s, n) => s + n, 0) / a.length

function buildContextWindow(cw: Record<string, unknown>): string {
  let out = '\n\n--- RECOVERY CONTEXT ---\n'
  const list = (title: string, items: string[], max: number) => {
    if (items.length) out += `\n${title}:\n` + items.map((s, i) => `${i + 1}. ${sanitize(s, max)}\n`).join('')
  }
  list('Recent Step Work', strArr(cw.recentStepWork), 300)
  list('Recent Journal Entries', strArr(cw.recentJournals), 300)
  list('Active Recovery Scenes', strArr(cw.activeScenes), 200)
  if (isObj(cw.currentStreaks)) {
    const lines = Object.entries(cw.currentStreaks).filter(([, n]) => typeof n === 'number' && n > 0)
    if (lines.length) out += `\nCurrent Streaks:\n` + lines.map(([t, n]) => `- ${sanitize(t, 50)}: ${n} days\n`).join('')
  }
  const mood = numArr(cw.recentMoodTrend)
  if (mood.length) out += `\nMood Trend (Last 7 Days): Average ${avg(mood).toFixed(1)}/5\n`
  const cravings = numArr(cw.recentCravingsTrend)
  if (cravings.length) out += `\nCravings Trend (Last 7 Days): Average ${avg(cravings).toFixed(1)}/10\n`
  return out + '--- END CONTEXT ---\n'
}

function buildUserContext(uc: Record<string, unknown>): string {
  let out = '\n\n--- PERSONAL CONTEXT ---\n'
  if (uc.name) out += `Name: ${sanitize(uc.name, 100)}\n`
  if (typeof uc.sobrietyDate === 'string') {
    const d = new Date(uc.sobrietyDate)
    if (!Number.isNaN(d.getTime()) && d <= new Date()) {
      const days = Math.max(0, Math.floor((Date.now() - d.getTime()) / 86_400_000))
      out += `Clean Date: ${d.toLocaleDateString()} (${days} days clean)\n`
    }
  }
  if (Array.isArray(uc.triggers) && uc.triggers.length) {
    out += `\nKnown Triggers:\n`
    for (const t of uc.triggers.slice(0, MAX_TRIGGERS)) {
      if (!isObj(t)) continue
      const sev = Number.isInteger(t.severity) && Number(t.severity) >= 1 && Number(t.severity) <= 10 ? ` (Severity: ${t.severity}/10)` : ''
      const desc = t.description ? `: ${sanitize(t.description, 200)}` : ''
      out += `- ${sanitize(t.name, 100)}${sev}${desc}\n`
    }
  }
  if (Array.isArray(uc.recentJournals) && uc.recentJournals.length) {
    const entries = uc.recentJournals.slice(0, MAX_JOURNALS).filter(isObj)
    out += `\nRecent Journal Entries (Last ${entries.length}):\n`
    for (const e of entries) {
      const content = sanitize(e.content, 200)
      if (!content) continue
      const date = typeof e.date === 'string' ? new Date(e.date).toLocaleDateString() : 'Unknown date'
      out += `- ${date}: ${content}${typeof e.content === 'string' && e.content.length > 200 ? '...' : ''}\n`
    }
  }
  if (isObj(uc.stepProgress)) {
    const sp = uc.stepProgress
    const done = Object.keys(sp).filter((k) => isObj(sp[k]) && sp[k].completed === true)
    if (done.length) out += `\nCompleted Steps: ${done.map((s) => `Step ${sanitize(s, 3)}`).join(', ')}\n`
    const current = Object.keys(sp).find((k) => {
      const s = sp[k]
      return isObj(s) && !s.completed && isObj(s.answers) && Object.keys(s.answers).length > 0
    })
    if (current) out += `Currently Working On: Step ${sanitize(current, 3)}\n`
  }
  const summary = sanitize(uc.conversationSummary, 500)
  if (summary) out += `\nPrevious Conversation Summary:\n${summary}\n`
  return out + '--- END CONTEXT ---\n'
}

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

Remember: You're their recovery companion. You know their journey. Reference it. Build on it. Help them grow.`

export function OPTIONS(request: Request): Response {
  return new Response(null, { status: 204, headers: cors(request.headers.get('origin')) })
}

// Per-IP limit, same as the original's unauthenticated limit (10/min).
// ponytail: in-memory, so it is per warm function instance, not global. Swap for Vercel KV/Upstash if abuse shows up.
const RATE_LIMIT = 10
const RATE_WINDOW_MS = 60_000
const hits = new Map<string, number[]>()

function rateLimited(ip: string): boolean {
  const now = Date.now()
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < RATE_WINDOW_MS)
  recent.push(now)
  hits.set(ip, recent)
  if (hits.size > 5000) hits.clear() // bound memory on a long-lived instance
  return recent.length > RATE_LIMIT
}

export async function POST(request: Request): Promise<Response> {
  const headers = { 'Content-Type': 'application/json', ...cors(request.headers.get('origin')) }
  const reply = (status: number, response: string) => new Response(JSON.stringify({ response }), { status, headers })

  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown'
  if (rateLimited(ip)) {
    return reply(429, "I'm receiving a lot of messages right now. Please wait a moment and try again. If you need immediate support, consider calling your sponsor or attending a meeting.")
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return reply(400, 'Invalid request.')
  }
  if (!isObj(body) || typeof body.message !== 'string' || !body.message.trim()) return reply(400, 'Message is required.')
  if (body.message.length > MAX_MESSAGE_LENGTH) return reply(400, `Message must be under ${MAX_MESSAGE_LENGTH} characters.`)

  const context = isObj(body.contextWindow)
    ? buildContextWindow(body.contextWindow)
    : isObj(body.userContext)
      ? buildUserContext(body.userContext)
      : ''

  const history: ChatMessage[] = (Array.isArray(body.conversationHistory) ? body.conversationHistory : [])
    .slice(-MAX_HISTORY)
    .filter(isObj)
    .map((m): ChatMessage => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: sanitize(m.content, MAX_MESSAGE_LENGTH) }))
    .filter((m) => m.content)

  const { status, text } = await complete([
    { role: 'system', content: SYSTEM_PROMPT + crisisBlock(isRegion(body.region) ? body.region : 'AU') + context },
    ...history,
    { role: 'user', content: sanitize(body.message, MAX_MESSAGE_LENGTH) },
  ])
  if (status === 200) return reply(200, text)
  if (status === 429) {
    return reply(429, "I'm receiving a lot of messages right now. Please wait a moment and try again. If you need immediate support, consider calling your sponsor or attending a meeting.")
  }
  if (status === 504) {
    return reply(504, 'The request took too long to process. Please try again, or reach out to your sponsor if you need immediate support.')
  }
  if (status === 401 || status === 403 || status === 500) {
    return reply(503, "I'm having trouble with my configuration. Please try again later or reach out to a human sponsor.")
  }
  return reply(500, "I'm having trouble responding right now. Please try again in a moment, or reach out to your sponsor or a trusted person if you need immediate support.")
}
