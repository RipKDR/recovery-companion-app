import { del, get, list, put } from '@vercel/blob'
import { ID_PATTERN, KEY_PATTERN, bytesToBase64Url, deriveLinkId } from '../src/lib/sponsor-link/format.ts'
import {
  MAX_NOTE_BYTES,
  MAX_WAITING,
  MIN_NOTE_BYTES,
  NOTE_FORMAT_VERSION,
  NOTE_NAME_PATTERN,
  NOTE_TTL_MS,
  boxPath,
  hashToken,
  notePath,
  readSecret,
} from '../src/lib/voice-link/format.ts'
import {
  AiBudgetConflictError,
  aiBudgetDay,
  budgetConflictFromWriteError,
  consumeAiBudget,
  type AiBudgetStore,
} from '../src/lib/ai-budget.ts'

// Voice mailboxes (Vercel function). The server holds ciphertext, a hash of the write token and nothing else.
// Env: optional VOICE_LINK_DAILY_LIMIT (opens plus notes across everyone, default 300; 0 disables).
const DEFAULT_DAILY_LIMIT = 300
const BUDGET_PREFIX = 'ops/voice-budget'
const SWEEP_PAGE = 1000
const SWEEP_MARK = 'ops/voice-sweep.txt'

// ponytail: counted per warm instance, not across instances. Same pattern as api/sponsor-link.ts.
const RATE_LIMIT = 30
const RATE_WINDOW_MS = 60_000
const hits = new Map<string, number[]>()

const WRITE_OPTIONS = {
  access: 'private',
  addRandomSuffix: false,
  contentType: 'application/octet-stream',
  cacheControlMaxAge: 60,
} as const

interface Waiting {
  n: string
  at: number
}

/** `w` is the SHA-256 of the write token. A stopped mailbox keeps neither that nor any notes. */
interface Box {
  v: 1
  w?: string
  stopped?: true
  notes: Waiting[]
}

const ALLOWED_ORIGINS = new Set([
  'capacitor://localhost',
  'https://localhost',
  'http://localhost',
  'http://localhost:5173',
])

function cors(origin: string | null): Record<string, string> {
  if (!origin || !ALLOWED_ORIGINS.has(origin)) return {}
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type',
    Vary: 'Origin',
  }
}

function reply(status: number, body: object, origin: string | null): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...cors(origin) },
  })
}

const json = (status: number, error: string, origin: string | null) => reply(status, { error }, origin)

function empty(status: number, origin: string | null): Response {
  return new Response(null, { status, headers: { 'Cache-Control': 'no-store', ...cors(origin) } })
}

function rateLimited(request: Request): boolean {
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown'
  const now = Date.now()
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < RATE_WINDOW_MS)
  recent.push(now)
  hits.set(ip, recent)
  if (hits.size > 5000) hits.clear()
  return recent.length > RATE_LIMIT
}

function bearer(request: Request): string | null {
  const token = /^Bearer (.+)$/i.exec(request.headers.get('authorization') ?? '')?.[1]
  return token && KEY_PATTERN.test(token) ? token : null
}

/** The read token proves itself: the mailbox id is derived from it. */
async function mayRead(id: string, request: Request): Promise<boolean> {
  const token = bearer(request)
  const bytes = token ? readSecret(token) : null
  return bytes !== null && same(await deriveLinkId(bytes), id)
}

/** Takes as long for a near miss as for a far one. */
function same(a: string, b: string): boolean {
  let different = a.length ^ b.length
  for (let i = 0; i < a.length; i++) different |= a.charCodeAt(i) ^ (b.charCodeAt(i) || 0)
  return different === 0
}

function readBoxRecord(value: unknown): Box {
  if (typeof value !== 'object' || value === null) throw new Error('Unreadable mailbox')
  const { v, w, stopped, notes } = value as Record<string, unknown>
  if (v !== 1 || !Array.isArray(notes)) throw new Error('Unreadable mailbox')
  const waiting = notes.filter((note): note is Waiting =>
    typeof note === 'object' && note !== null && typeof note.n === 'string' && NOTE_NAME_PATTERN.test(note.n) && typeof note.at === 'number')
  if (stopped === true) return { v: 1, stopped: true, notes: [] }
  if (typeof w !== 'string') throw new Error('Unreadable mailbox')
  return { v: 1, w, notes: waiting }
}

async function readText(path: string): Promise<{ text: string; etag: string } | null> {
  const result = await get(path, { access: 'private', useCache: false })
  if (!result) return null
  if (result.statusCode !== 200 || !result.stream) throw new Error('Unexpected Blob response')
  return { text: await new Response(result.stream).text(), etag: result.blob.etag }
}

async function readBox(id: string): Promise<{ box: Box; etag: string } | null> {
  const found = await readText(boxPath(id))
  return found ? { box: readBoxRecord(JSON.parse(found.text) as unknown), etag: found.etag } : null
}

/** Writes only if the mailbox is still as it was read, so a stop in between always wins. False when it was not. */
async function swapBox(id: string, box: Box, etag: string): Promise<boolean> {
  try {
    await put(boxPath(id), JSON.stringify(box), { ...WRITE_OPTIONS, ifMatch: etag })
    return true
  } catch (error) {
    if (conflict(error)) return false
    throw error
  }
}

function conflict(error: unknown): boolean {
  if (error instanceof Error && error.name === 'BlobPreconditionFailedError') return true
  return budgetConflictFromWriteError(error) !== null
}

const fresh = (note: Waiting, now = Date.now()) => now - note.at < NOTE_TTL_MS

async function remove(paths: string[]): Promise<void> {
  if (paths.length) await del(paths)
}

const budgetStore: AiBudgetStore = {
  async read(path) {
    const found = await readText(path)
    return found ? { record: JSON.parse(found.text) as unknown, etag: found.etag } : null
  },
  async create(path, record) {
    try {
      await put(path, JSON.stringify(record), { ...WRITE_OPTIONS, allowOverwrite: false })
    } catch (error) {
      // A competing create is reported as a plain bad request. If it is there now, another instance won.
      if (conflict(error) || (await readText(path))) throw new AiBudgetConflictError()
      throw error
    }
  },
  async update(path, record, etag) {
    try {
      await put(path, JSON.stringify(record), { ...WRITE_OPTIONS, ifMatch: etag })
    } catch (error) {
      if (conflict(error)) throw new AiBudgetConflictError()
      throw error
    }
  },
}

function dailyLimit(): number {
  const raw = process.env.VOICE_LINK_DAILY_LIMIT
  if (raw === undefined || raw === '') return DEFAULT_DAILY_LIMIT
  const parsed = Number(raw)
  return Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : DEFAULT_DAILY_LIMIT
}

/** Throws when the budget cannot be counted, so nothing is stored uncounted. */
async function withinBudget(): Promise<boolean> {
  return (await consumeAiBudget(budgetStore, aiBudgetDay(), dailyLimit(), 6, BUDGET_PREFIX)).allowed
}

/** Drops this mailbox's notes nobody collected. Best effort: it never fails the request it rides on. */
async function sweepOwn(id: string, box: Box, etag: string): Promise<Box> {
  const kept = box.notes.filter((note) => fresh(note))
  if (kept.length === box.notes.length) return box
  try {
    const next = { ...box, notes: kept }
    if (!(await swapBox(id, next, etag))) return next
    await remove(box.notes.filter((note) => !fresh(note)).map((note) => notePath(id, note.n)))
    return next
  } catch (error) {
    report(error)
    return box
  }
}

// ponytail: one walk of the whole store a day, by whichever request comes first, so a mailbox nobody polls is
// cleared too. No cron: with no requests at all, nothing is cleared until the next one arrives.
let sweptDay = ''
async function sweepOthers(): Promise<void> {
  const day = new Date(Date.now()).toISOString().slice(0, 10)
  if (sweptDay === day) return
  try {
    if ((await readText(SWEEP_MARK))?.text !== day) {
      let cursor: string | undefined
      do {
        const page = await list({ prefix: 'voice-link/', limit: SWEEP_PAGE, cursor })
        const old = page.blobs.filter((blob) => blob.pathname.endsWith('.bin') && Date.now() - new Date(blob.uploadedAt).getTime() >= NOTE_TTL_MS)
        await remove(old.map((blob) => blob.pathname))
        cursor = page.hasMore ? page.cursor : undefined
      } while (cursor)
      // Marked only once the walk is done, so a walk that failed is tried again.
      await put(SWEEP_MARK, day, { ...WRITE_OPTIONS, allowOverwrite: true })
    }
    sweptDay = day
  } catch (error) {
    report(error)
  }
}

function report(error: unknown) {
  console.error('voice-link', error instanceof Error ? error.name : 'Error')
}

interface Call {
  origin: string | null
  id: string
  note: string | null
}

/** The checks every method shares. */
function handle(run: (request: Request, call: Call) => Promise<Response>) {
  return async (request: Request): Promise<Response> => {
    const origin = request.headers.get('origin')
    if (rateLimited(request)) return json(429, 'rate_limited', origin)
    const params = new URL(request.url).searchParams
    const id = params.get('id') ?? ''
    if (!ID_PATTERN.test(id)) return json(400, 'bad_id', origin)
    const note = params.get('note')
    if (note !== null && !NOTE_NAME_PATTERN.test(note)) return json(400, 'bad_note', origin)
    try {
      return await run(request, { origin, id, note })
    } catch (error) {
      report(error)
      return json(503, 'store_unavailable', origin)
    }
  }
}

export function OPTIONS(request: Request): Response {
  return empty(204, request.headers.get('origin'))
}

/** Opens a mailbox. The body is the hash of the write token. */
export const POST = handle(async (request, { origin, id }) => {
  if (!(await mayRead(id, request))) return json(401, 'unauthorized', origin)
  if (Number(request.headers.get('content-length') ?? 0) > 100) return json(413, 'too_large', origin)
  const w = await request.text()
  if (!KEY_PATTERN.test(w)) return json(400, 'bad_body', origin)
  const current = await readBox(id)
  if (current) return !current.box.stopped && current.box.w === w ? empty(204, origin) : json(403, 'not_allowed', origin)
  if (!(await withinBudget())) return json(429, 'daily_limit', origin)
  await put(boxPath(id), JSON.stringify({ v: 1, w, notes: [] } satisfies Box), { ...WRITE_OPTIONS, allowOverwrite: false })
  await sweepOthers()
  return empty(204, origin)
})

/** Adds one sealed note, by whoever holds the link. */
export const PUT = handle(async (request, { origin, id }) => {
  const token = bearer(request)
  if (!token) return json(401, 'unauthorized', origin)
  const current = await readBox(id)
  if (!current) return json(404, 'not_found', origin)
  if (current.box.stopped || !current.box.w) return json(403, 'not_allowed', origin)
  if (!same(await hashToken(token), current.box.w)) return json(401, 'unauthorized', origin)
  if (current.box.notes.filter((note) => fresh(note)).length >= MAX_WAITING) return json(409, 'full', origin)
  if (Number(request.headers.get('content-length') ?? 0) > MAX_NOTE_BYTES) return json(413, 'too_large', origin)
  const body = new Uint8Array(await request.arrayBuffer())
  if (body.length > MAX_NOTE_BYTES) return json(413, 'too_large', origin)
  if (body.length < MIN_NOTE_BYTES || body[0] !== NOTE_FORMAT_VERSION) return json(400, 'bad_body', origin)
  if (!(await withinBudget())) return json(429, 'daily_limit', origin)

  const name = bytesToBase64Url(crypto.getRandomValues(new Uint8Array(16)))
  const path = notePath(id, name)
  await put(path, Buffer.from(body), { ...WRITE_OPTIONS, allowOverwrite: false })
  // The note only exists once the mailbox names it. A stop or another note in between changes the ETag.
  let added = false
  try {
    for (let attempt = 0; attempt < 5 && !added; attempt++) {
      const now = await readBox(id)
      if (!now || now.box.stopped) return json(403, 'not_allowed', origin)
      const kept = now.box.notes.filter((note) => fresh(note))
      if (kept.length >= MAX_WAITING) return json(409, 'full', origin)
      added = await swapBox(id, { ...now.box, notes: [...kept, { n: name, at: Date.now() }] }, now.etag)
      if (added) await remove(now.box.notes.filter((note) => !fresh(note)).map((note) => notePath(id, note.n))).catch(report)
    }
  } finally {
    if (!added) await del(path).catch(report)
  }
  if (!added) return json(503, 'store_unavailable', origin)
  await sweepOthers()
  return empty(204, origin)
})

/** Lists what is waiting, or returns one note. */
export const GET = handle(async (request, { origin, id, note }) => {
  if (!(await mayRead(id, request))) return json(401, 'unauthorized', origin)
  const current = await readBox(id)
  if (!current || current.box.stopped) return json(404, 'not_found', origin)
  if (note === null) {
    const box = await sweepOwn(id, current.box, current.etag)
    await sweepOthers()
    return reply(200, { notes: box.notes.map(({ n }) => n) }, origin)
  }
  if (!current.box.notes.some(({ n }) => n === note)) return json(404, 'not_found', origin)
  const result = await get(notePath(id, note), { access: 'private', useCache: false })
  if (!result) return json(404, 'not_found', origin)
  if (result.statusCode !== 200) throw new Error('Unexpected Blob response')
  return new Response(result.stream, {
    status: 200,
    headers: {
      'Content-Type': 'application/octet-stream',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      ...cors(origin),
    },
  })
})

/** Removes one collected note, or with no note closes the mailbox for good. */
export const DELETE = handle(async (request, { origin, id, note }) => {
  if (!(await mayRead(id, request))) return json(401, 'unauthorized', origin)
  if (note !== null) {
    for (let attempt = 0; attempt < 5; attempt++) {
      const current = await readBox(id)
      const listed = current?.box.notes.some(({ n }) => n === note)
      if (current && listed) {
        const notes = current.box.notes.filter(({ n }) => n !== note)
        if (!(await swapBox(id, { ...current.box, notes }, current.etag))) continue
      }
      await del(notePath(id, note))
      return empty(204, origin)
    }
    return json(503, 'store_unavailable', origin)
  }
  // Nothing was ever opened: writing a marker would let anyone fill the store with them.
  if (!(await readText(boxPath(id)))) return empty(204, origin)
  // Unconditional, so it beats any note being added: that one must still match the ETag this replaces.
  await put(boxPath(id), JSON.stringify({ v: 1, stopped: true, notes: [] } satisfies Box), { ...WRITE_OPTIONS, allowOverwrite: true })
  const page = await list({ prefix: `voice-link/${id}/`, limit: 100 })
  await remove(page.blobs.map((blob) => blob.pathname).filter((path) => path !== boxPath(id)))
  return empty(204, origin)
})
