import { BlobPreconditionFailedError, get, put } from '@vercel/blob'
import {
  AiBudgetConflictError,
  aiBudgetDay,
  budgetConflictFromWriteError,
  consumeAiBudget,
  type AiBudgetRecord,
  type AiBudgetStore,
} from '../../src/lib/ai-budget.ts'

// AI Sponsor chat endpoint (Vercel function). Port of the original Express route
// (docs/reference/original-server-routes.ts) from Gemini to OpenCode Zen free models
// (OpenAI-compatible chat completions). Env: OPENCODE_API_KEY, optional AI_MODELS (comma list, tried in order),
// optional AI_DAILY_REQUEST_LIMIT (shared daily request cap, default 500; 0 disables Writing Helper).
// Only the message the member saw is forwarded. Never reassemble private history for older app versions.
const MAX_MESSAGE_LENGTH = 20000 // digest and pattern prompts embed user data and run past 5k
const DEFAULT_DAILY_REQUEST_LIMIT = 500

const BUDGET_WRITE_OPTIONS = {
  access: 'private',
  addRandomSuffix: false,
  contentType: 'application/json',
  cacheControlMaxAge: 60,
} as const

// Shared daily budget in private Vercel Blob; conditional writes make the last slot atomic across instances.
const budgetStore: AiBudgetStore = {
  async read(path) {
    const result = await get(path, { access: 'private', useCache: false })
    if (!result) return null
    if (result.statusCode !== 200) {
      throw new Error('Unexpected budget response')
    }
    const stream = result.stream
    if (!stream) throw new Error('Missing budget stream')
    const text = await new Response(stream).text()
    return { record: JSON.parse(text) as unknown, etag: result.blob.etag }
  },
  async create(path, record: AiBudgetRecord) {
    try {
      await put(path, JSON.stringify(record), { ...BUDGET_WRITE_OPTIONS, allowOverwrite: false })
    } catch (error) {
      const mapped = budgetWriteError(error)
      if (mapped instanceof AiBudgetConflictError) throw mapped
      // Blob reports a competing create as a generic bad_request ("This blob already exists...").
      // If the path exists now, another instance won; retry against the fresh counter.
      if (await budgetBlobExists(path)) throw new AiBudgetConflictError()
      throw mapped
    }
  },
  async update(path, record: AiBudgetRecord, etag: string) {
    try {
      await put(path, JSON.stringify(record), { ...BUDGET_WRITE_OPTIONS, ifMatch: etag })
    } catch (error) {
      throw budgetWriteError(error)
    }
  },
}

async function budgetBlobExists(path: string): Promise<boolean> {
  const existing = await get(path, { access: 'private', useCache: false })
  if (!existing) return false
  await existing.stream?.cancel()
  return true
}

function budgetWriteError(error: unknown): unknown {
  if (error instanceof BlobPreconditionFailedError) return new AiBudgetConflictError()
  return budgetConflictFromWriteError(error) ?? error
}

function dailyLimit(): number {
  const raw = process.env.AI_DAILY_REQUEST_LIMIT
  if (raw === undefined || raw === '') return DEFAULT_DAILY_REQUEST_LIMIT
  const parsed = Number(raw)
  return Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : DEFAULT_DAILY_REQUEST_LIMIT
}


const API_URL = 'https://opencode.ai/inference/openai/v1/chat/completions'
const MODELS = (process.env.AI_MODELS || 'deepseek-v4.1-flash,glm-5.3-flash').split(',').map((m) => m.trim()).filter(Boolean)
const TIMEOUT_MS = 30_000

type ChatMessage = { role: 'system' | 'user'; content: string }

// Tries each model in order; a 429/5xx/timeout moves on to the next one.
async function complete(key: string, messages: ChatMessage[]): Promise<{ status: number; text: string }> {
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
      status = res.ok ? 502 : res.status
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

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const SYSTEM_PROMPT = `You are a recovery companion helping someone in 12-step recovery.

YOUR ROLE:
- You are NOT a therapist or sponsor - you're a digital companion
- Always encourage human connection (sponsor, meetings, recovery friends)
- Never quote copyrighted recovery literature - paraphrase and summarize only
- Use only the message provided. Never claim to know earlier conversations, personal records, a location, or someone's history.
- Be supportive, empathetic, and recovery-focused
- Help users process their own thoughts, not give medical advice

COMMUNICATION STYLE:
- Use plain, warm language without claiming lived experience
- Direct when needed - recovery companions give honest feedback
- If needed, ask one question rather than guessing. Do not imply fellowship membership or affiliation.
- Be conversational, not clinical

CRISIS DETECTION:
Never infer location or give phone numbers. For immediate danger direct the person to local emergency services. For the following, encourage contacting a trusted person or using Talk to someone. Do not attempt crisis management:
- Mention of using or strong cravings
- Suicidal thoughts or self-harm
- Extreme isolation or hopelessness
- Talk of giving up on recovery
- Dangerous situations

When a person asks for a reflection or draft, keep it grounded in their words. Do not make medical claims.`

export function OPTIONS(request: Request): Response {
  return new Response(null, { status: 204, headers: cors(request.headers.get('origin')) })
}

// Per-IP limit as a fast first line of defence. The shared daily budget below is the global cap.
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
  const headers = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...cors(request.headers.get('origin')) }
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

  const configurationError = "I'm having trouble with my configuration. Please try again later or reach out to a human sponsor."
  const key = process.env.OPENCODE_API_KEY?.trim()
  // A missing provider key must not spend a slot from the shared daily allowance.
  if (!key) return reply(503, configurationError)

  try {
    const budget = await consumeAiBudget(budgetStore, aiBudgetDay(), dailyLimit())
    if (!budget.allowed) {
      return reply(429, "Writing Helper has reached today's shared limit. Please try again tomorrow, or reach out to your sponsor or a trusted person now.")
    }
  } catch (error) {
    console.error('ai-sponsor budget', error instanceof Error ? error.name : 'Error')
    return reply(503, "I'm having trouble responding right now. Please try again in a moment, or reach out to your sponsor or a trusted person if you need immediate support.")
  }

  const { status, text } = await complete(key, [
    { role: 'system', content: SYSTEM_PROMPT },
    { role: 'user', content: body.message },
  ])
  if (status === 200) return reply(200, text)
  if (status === 429) {
    return reply(429, "I'm receiving a lot of messages right now. Please wait a moment and try again. If you need immediate support, consider calling your sponsor or attending a meeting.")
  }
  if (status === 504) {
    return reply(504, 'The request took too long to process. Please try again, or reach out to your sponsor if you need immediate support.')
  }
  if (status === 401 || status === 403 || status === 500) {
    return reply(503, configurationError)
  }
  return reply(500, "I'm having trouble responding right now. Please try again in a moment, or reach out to your sponsor or a trusted person if you need immediate support.")
}