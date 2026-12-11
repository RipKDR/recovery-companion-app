import { useRecoveryStore } from '@/store'
import type { SponsorLink, SponsorLinkError } from '@/store/types'
import { buildSnapshot, deleteSponsorSnapshot, uploadSponsorSnapshot } from './client'
import { answersFingerprint, bytesToBase64Url, deriveLinkId, sendDelayMs } from './format'

export type PublishOutcome = { ok: true } | { ok: false; error: SponsorLinkError }

export const DAILY_CAP = 40
const BACKGROUND_GAP_MS = 60_000
const RETRY_MS = [30_000, 120_000, 600_000] as const

function localDay(): string {
  const now = new Date()
  return `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`
}

export function currentFingerprint(): string {
  return answersFingerprint(Object.values(useRecoveryStore.getState().stepAnswers))
}

export function isCapReached(link: SponsorLink): boolean {
  return link.publishDay === localDay() && (link.publishCount ?? 0) >= DAILY_CAP
}

/** One upload at a time. Later calls wait for the earlier one. */
let queue: Promise<unknown> = Promise.resolve()

function upload(link: SponsorLink, automatic: boolean): Promise<{ link: SponsorLink; error: SponsorLinkError | null }> {
  const run = async () => {
    const state = useRecoveryStore.getState()
    const answers = Object.values(state.stepAnswers)
    // Taken with the snapshot, not after the upload, so an edit made mid-upload still counts as unsent.
    const fingerprint = answersFingerprint(answers)
    const snapshot = buildSnapshot(state.profile?.name ?? null, answers)
    const error = await uploadSponsorSnapshot(link, snapshot)
    if (error) {
      return {
        link: {
          ...link,
          lastError: error,
          tooLargeFingerprint: error === 'too-large' ? fingerprint : link.tooLargeFingerprint,
        },
        error,
      }
    }
    const day = localDay()
    const count = link.publishDay === day ? (link.publishCount ?? 0) : 0
    return {
      link: {
        ...link,
        publishedAtISO: snapshot.publishedAtISO,
        publishedFingerprint: fingerprint,
        tooLargeFingerprint: undefined,
        lastError: undefined,
        publishDay: day,
        publishCount: automatic ? count + 1 : count,
      },
      error: null,
    }
  }
  const result = queue.then(run, run)
  queue = result.catch(() => {})
  return result
}

async function publishExisting(automatic: boolean): Promise<PublishOutcome> {
  const link = useRecoveryStore.getState().sponsorLink
  if (!link) return { ok: false, error: 'rejected' }
  const result = await upload(link, automatic)
  // Revoked or replaced while the upload ran: do not bring the old link back.
  if (useRecoveryStore.getState().sponsorLink?.id === link.id) useRecoveryStore.getState().setSponsorLink(result.link)
  return result.error ? { ok: false, error: result.error } : { ok: true }
}

/** The link is saved only after the first upload succeeds, so a QR never points at nothing. */
export async function createSponsorLink(): Promise<PublishOutcome> {
  const tokenBytes = crypto.getRandomValues(new Uint8Array(32))
  const keyBytes = crypto.getRandomValues(new Uint8Array(32))
  const result = await upload(
    {
      id: await deriveLinkId(tokenBytes),
      key: bytesToBase64Url(keyBytes),
      writeToken: bytesToBase64Url(tokenBytes),
      createdAtISO: new Date().toISOString(),
    },
    false,
  )
  if (result.error) return { ok: false, error: result.error }
  useRecoveryStore.getState().setSponsorLink(result.link)
  return { ok: true }
}

export function publishNow(): Promise<PublishOutcome> {
  return publishExisting(false)
}

/** Keeps the link when the delete fails. No silent half-revoked state. */
export async function revokeSponsorLink(): Promise<PublishOutcome> {
  const link = useRecoveryStore.getState().sponsorLink
  if (!link) return { ok: true }
  const error = await deleteSponsorSnapshot(link)
  if (error) return { ok: false, error }
  useRecoveryStore.getState().setSponsorLink(undefined)
  return { ok: true }
}

/** Call once. Returns a stop function. */
export function startSponsorLinkPublisher(): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined
  let changedAt = 0
  let retries = 0
  let retryAt = 0

  /** The link, when an automatic upload is due at some point. Undefined otherwise. */
  const pendingLink = (): SponsorLink | undefined => {
    // Before hydration the store is empty. Uploading then would wipe the sponsor's view.
    if (!useRecoveryStore.persist.hasHydrated()) return undefined
    const link = useRecoveryStore.getState().sponsorLink
    if (!link || link.lastError === 'rejected' || isCapReached(link)) return undefined
    const fingerprint = currentFingerprint()
    if (fingerprint === link.publishedFingerprint || fingerprint === link.tooLargeFingerprint) return undefined
    return link
  }

  const send = async () => {
    clearTimeout(timer)
    if (!pendingLink()) return
    const outcome = await publishExisting(true)
    if (outcome.ok) {
      retries = 0
      retryAt = 0
    } else if (outcome.error !== 'rejected' && outcome.error !== 'too-large') {
      retryAt = Date.now() + RETRY_MS[Math.min(retries, RETRY_MS.length - 1)]!
      retries++
    }
    schedule()
  }

  const schedule = () => {
    clearTimeout(timer)
    const link = pendingLink()
    if (!link) return
    const publishedAt = link.publishedAtISO ? Date.parse(link.publishedAtISO) : 0
    timer = setTimeout(() => void send(), sendDelayMs(Date.now(), changedAt, publishedAt, retryAt))
  }

  const wake = () => {
    retryAt = 0
    schedule()
  }

  // ponytail: visibilitychange covers Android backgrounding in the WebView. Add @capacitor/app pause/resume if uploads are missed.
  const onVisibility = () => {
    if (document.visibilityState === 'visible') return wake()
    const link = pendingLink()
    const publishedAt = link?.publishedAtISO ? Date.parse(link.publishedAtISO) : 0
    if (link && Date.now() - publishedAt >= BACKGROUND_GAP_MS) void send()
  }

  const unsubscribe = useRecoveryStore.subscribe((state, prev) => {
    if (state.stepAnswers === prev.stepAnswers && state.sponsorLink?.id === prev.sponsorLink?.id) return
    changedAt = Date.now()
    schedule()
  })
  const unhydrate = useRecoveryStore.persist.onFinishHydration(schedule)
  document.addEventListener('visibilitychange', onVisibility)
  window.addEventListener('online', wake)
  schedule()

  return () => {
    clearTimeout(timer)
    unsubscribe()
    unhydrate()
    document.removeEventListener('visibilitychange', onVisibility)
    window.removeEventListener('online', wake)
  }
}
