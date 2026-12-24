import { get, put } from '@vercel/blob'
import {
  BLOB_FORMAT_VERSION,
  ID_PATTERN,
  KEY_PATTERN,
  MAX_BLOB_BYTES,
  MIN_BLOB_BYTES,
  base64UrlToBytes,
  blobPath,
  deriveLinkId,
} from '../src/lib/sponsor-link/format.ts'

// ponytail: counted per warm instance, not across instances. Same pattern as api/ai-sponsor/chat.ts.
const RATE_LIMIT = 30
const RATE_WINDOW_MS = 60_000
const hits = new Map<string, number[]>()

// A one-byte marker can never be an accepted snapshot. Keep it at the same
// path so even a PUT already in flight must contend with the stop write.
const STOPPED = Buffer.from([0])
const POLICY_MARKER = Buffer.from([1])
const REVIEWED_CONSENT = 'reviewed-v1'
const POLICY_HEADER = 'X-Sponsor-Consent'
const WRITE_OPTIONS = {
  access: 'private',
  addRandomSuffix: false,
  contentType: 'application/octet-stream',
  cacheControlMaxAge: 60,
} as const

function policyPath(id: string) {
  return `${blobPath(id)}.consent`
}

async function readPolicy(id: string): Promise<boolean> {
  const result = await get(policyPath(id), { access: 'private', useCache: false })
  if (!result) return false
  await result.stream?.cancel()
  if (result.statusCode !== 200) throw new Error('Unexpected policy response')
  return true
}

async function recordPolicy(id: string): Promise<void> {
  try {
    await put(policyPath(id), POLICY_MARKER, { ...WRITE_OPTIONS, allowOverwrite: false })
  } catch (error) {
    // A second reviewed upload may have created the same marker concurrently.
    if (!(await readPolicy(id))) throw error
  }
}

async function readLink(id: string) {
  const result = await get(blobPath(id), { access: 'private', useCache: false })
  if (!result) return null
  if (result.statusCode !== 200) throw new Error('Unexpected Blob response')
  if (result.blob.size === STOPPED.length) {
    await result.stream.cancel()
    return 'stopped'
  }
  if (!(result.blob.size >= MIN_BLOB_BYTES)) {
    await result.stream.cancel()
    throw new Error('Unknown Blob size')
  }
  return result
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
    'Access-Control-Allow-Methods': 'GET, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type, X-Sponsor-Consent',
    Vary: 'Origin',
  }
}

function json(status: number, error: string, origin: string | null): Response {
  return new Response(JSON.stringify({ error }), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...cors(origin) },
  })
}

function empty(status: number, origin: string | null): Response {
  return new Response(null, { status, headers: cors(origin) })
}

function rateLimited(ip: string): boolean {
  const now = Date.now()
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < RATE_WINDOW_MS)
  recent.push(now)
  hits.set(ip, recent)
  if (hits.size > 5000) hits.clear()
  return recent.length > RATE_LIMIT
}

function allowList(): Set<string> | null {
  const raw = process.env.SPONSOR_LINK_IDS
  if (!raw) return null
  return new Set(raw.split(',').map((id) => id.trim()).filter(Boolean))
}

function listed(id: string): boolean {
  const list = allowList()
  return !list || list.has(id)
}

async function authorized(id: string, request: Request): Promise<boolean> {
  const header = request.headers.get('authorization')
  const match = header ? /^Bearer (.+)$/i.exec(header) : null
  const tokenText = match?.[1]
  if (!tokenText || !KEY_PATTERN.test(tokenText)) return false
  const token = base64UrlToBytes(tokenText)
  if (!token || token.length !== 32) return false
  return (await deriveLinkId(token)) === id
}

function clientIp(request: Request): string {
  return request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown'
}

export function OPTIONS(request: Request): Response {
  return empty(204, request.headers.get('origin'))
}

export async function GET(request: Request): Promise<Response> {
  const origin = request.headers.get('origin')
  if (rateLimited(clientIp(request))) return json(429, 'rate_limited', origin)
  const id = new URL(request.url).searchParams.get('id') ?? ''
  if (!ID_PATTERN.test(id)) return json(400, 'bad_id', origin)
  if (!listed(id)) return json(404, 'not_found', origin)
  try {
    const result = await readLink(id)
    if (!result || result === 'stopped') return json(404, 'not_found', origin)
    return new Response(result.stream, {
      status: 200,
      headers: {
        'Content-Type': 'application/octet-stream',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        ...cors(origin),
      },
    })
  } catch (error) {
    console.error('sponsor-link', error instanceof Error ? error.name : 'Error')
    return json(503, 'store_unavailable', origin)
  }
}

export async function PUT(request: Request): Promise<Response> {
  const origin = request.headers.get('origin')
  if (rateLimited(clientIp(request))) return json(429, 'rate_limited', origin)
  const id = new URL(request.url).searchParams.get('id') ?? ''
  if (!ID_PATTERN.test(id)) return json(400, 'bad_id', origin)
  if (!listed(id)) return json(403, 'not_allowed', origin)
  if (!(await authorized(id, request))) return json(401, 'unauthorized', origin)
  const declared = request.headers.get('content-length')
  if (declared !== null && Number(declared) > MAX_BLOB_BYTES) return json(413, 'too_large', origin)
  const body = new Uint8Array(await request.arrayBuffer())
  if (body.length < MIN_BLOB_BYTES || body.length > MAX_BLOB_BYTES || body[0] !== BLOB_FORMAT_VERSION) {
    return json(400, 'bad_body', origin)
  }
  try {
    const current = await readLink(id)
    if (current === 'stopped') return json(403, 'not_allowed', origin)
    await current?.stream.cancel()
    const reviewed = request.headers.get(POLICY_HEADER) === REVIEWED_CONSENT
    const protectedLink = await readPolicy(id)
    if (protectedLink && !reviewed) return json(403, 'review_required', origin)
    if (!protectedLink && reviewed) await recordPolicy(id)
    if (current && !current.blob.etag) return json(503, 'store_unavailable', origin)
    // Never overwrite unconditionally. A concurrent stop changes the ETag
    // (or occupies a previously empty path) before this write can commit.
    await put(blobPath(id), Buffer.from(body), {
      ...WRITE_OPTIONS,
      ...(current ? { ifMatch: current.blob.etag } : { allowOverwrite: false }),
    })
    return empty(204, origin)
  } catch (error) {
    console.error('sponsor-link', error instanceof Error ? error.name : 'Error')
    return json(503, 'store_unavailable', origin)
  }
}

export async function DELETE(request: Request): Promise<Response> {
  const origin = request.headers.get('origin')
  if (rateLimited(clientIp(request))) return json(429, 'rate_limited', origin)
  const id = new URL(request.url).searchParams.get('id') ?? ''
  if (!ID_PATTERN.test(id)) return json(400, 'bad_id', origin)
  if (!listed(id)) return json(401, 'unauthorized', origin)
  if (!(await authorized(id, request))) return json(401, 'unauthorized', origin)
  try {
    await put(blobPath(id), STOPPED, { ...WRITE_OPTIONS, allowOverwrite: true })
    return empty(204, origin)
  } catch (error) {
    console.error('sponsor-link', error instanceof Error ? error.name : 'Error')
    return json(503, 'store_unavailable', origin)
  }
}
