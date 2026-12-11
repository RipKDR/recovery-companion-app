import { del, get, put } from '@vercel/blob'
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
    'Access-Control-Allow-Headers': 'Authorization, Content-Type',
    Vary: 'Origin',
  }
}

function json(status: number, error: string, origin: string | null): Response {
  return new Response(JSON.stringify({ error }), {
    status,
    headers: { 'Content-Type': 'application/json', ...cors(origin) },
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
    const result = await get(blobPath(id), { access: 'private', useCache: false })
    if (!result) return json(404, 'not_found', origin)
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
    await put(blobPath(id), Buffer.from(body), {
      access: 'private',
      allowOverwrite: true,
      addRandomSuffix: false,
      contentType: 'application/octet-stream',
      cacheControlMaxAge: 60,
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
    await del(blobPath(id))
    return empty(204, origin)
  } catch (error) {
    console.error('sponsor-link', error instanceof Error ? error.name : 'Error')
    return json(503, 'store_unavailable', origin)
  }
}
