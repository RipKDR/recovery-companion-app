import type { SponsorLink, SponsorLinkError } from '@/store/types'
import { API_BASE } from '@/lib/api-base'
import { seal } from './crypto'
import { MAX_BLOB_BYTES, base64UrlToBytes, bytesToBuffer, type SnapshotAnswer, type SnapshotV1 } from './format'

function classify(status: number): SponsorLinkError {
  if (status === 413) return 'too-large'
  if (status === 401 || status === 403) return 'rejected'
  if (status === 0 && !navigator.onLine) return 'offline'
  return 'server'
}

export function buildSnapshot(answers: readonly SnapshotAnswer[]): SnapshotV1 {
  // Pick fields explicitly: legacy and imported objects can carry extra private properties.
  const kept = answers
    .filter(({ answer }) => answer.trim())
    .map(({ questionId, stepNumber, answer, updatedAtISO, round, questionText }) => ({
      questionId,
      stepNumber,
      answer,
      updatedAtISO,
      ...(round && round > 1 ? { round } : {}),
      ...(questionText ? { questionText } : {}),
    }))
  let lastActivityISO: string | null = null
  for (const answer of kept) {
    if (!lastActivityISO || answer.updatedAtISO > lastActivityISO) lastActivityISO = answer.updatedAtISO
  }
  return { v: 1, publishedAtISO: new Date().toISOString(), lastActivityISO, memberName: null, answers: kept }
}

export async function uploadSponsorSnapshot(
  link: Pick<SponsorLink, 'id' | 'key' | 'writeToken' | 'reviewedOnly'>,
  snapshot: SnapshotV1,
): Promise<SponsorLinkError | null> {
  const keyBytes = base64UrlToBytes(link.key)
  if (!keyBytes || keyBytes.length !== 32) return 'rejected'
  try {
    const body = await seal(keyBytes, link.id, snapshot)
    if (body.byteLength > MAX_BLOB_BYTES) return 'too-large'
    const headers: Record<string, string> = { Authorization: `Bearer ${link.writeToken}`, 'Content-Type': 'application/octet-stream' }
    // The server pins this link against legacy clients, which cannot send this header.
    if (link.reviewedOnly === true) headers['X-Sponsor-Consent'] = 'reviewed-v1'
    const res = await fetch(`${API_BASE}/api/sponsor-link?id=${encodeURIComponent(link.id)}`, {
      method: 'PUT',
      headers,
      body: new Blob([bytesToBuffer(body)]),
    })
    return res.status === 204 ? null : classify(res.status)
  } catch {
    return navigator.onLine ? 'server' : 'offline'
  }
}

export async function deleteSponsorSnapshot(
  link: Pick<SponsorLink, 'id' | 'writeToken'>,
): Promise<SponsorLinkError | null> {
  try {
    const res = await fetch(`${API_BASE}/api/sponsor-link?id=${encodeURIComponent(link.id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${link.writeToken}` },
    })
    // The API acknowledges an idempotent delete with 204. A missing route or HTML fallback is not proof.
    if (res.status === 204) return null
    return classify(res.status)
  } catch {
    return navigator.onLine ? 'server' : 'offline'
  }
}
