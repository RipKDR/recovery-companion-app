import { useRecoveryStore, useStorageStatus, waitForSave } from '@/store'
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

function upload(link: SponsorLink, automatic: boolean, creating = false): Promise<{ link: SponsorLink; error: SponsorLinkError | null }> {
  const run = async () => {
    // A failed local edit must not become the sponsor’s only copy. This includes manual uploads.
    if (!(await waitForSave()) || useStorageStatus.getState() !== 'saved') {
      return { link, error: 'server' as const }
    }
    const state = useRecoveryStore.getState()
    // A queued send may have outlived the member’s consent while waiting for an earlier write.
    if (creating ? state.sponsorLink : state.sponsorLink?.id !== link.id || state.sponsorLink.stopRequested) {
      return { link, error: 'rejected' as const }
    }
    const answers = Object.values(state.stepAnswers)
    // Taken with the snapshot, not after the upload, so an edit made mid-upload still counts as unsent.
    const fingerprint = answersFingerprint(answers)
    const snapshot = buildSnapshot(answers)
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
  if (!link || link.stopRequested) return { ok: false, error: 'rejected' }
  const result = await upload(link, automatic)
  // Revoked or replaced while the upload ran: do not bring the old link back.
  const current = useRecoveryStore.getState().sponsorLink
  if (current?.id === link.id && !current.stopRequested) useRecoveryStore.getState().setSponsorLink(result.link)
  return result.error ? { ok: false, error: result.error } : { ok: true }
}

let creating = false

/** True from the tap until the link is saved: answers restored in between would go out with the next update. */
export const isCreatingSponsorLink = () => creating

/** The link is saved only after the first upload succeeds, so a QR never points at nothing. */
export async function createSponsorLink(): Promise<PublishOutcome> {
  creating = true
  try {
    return await createLink()
  } finally {
    creating = false
  }
}

async function createLink(): Promise<PublishOutcome> {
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
    true,
  )
  if (result.error) return { ok: false, error: result.error }
  useRecoveryStore.getState().setSponsorLink(result.link)
  if (!(await waitForSave())) {
    // Do not hand out a link if this device could not keep the key needed to stop it.
    await revokeSponsorLink()
    return { ok: false, error: 'server' }
  }
  return { ok: true }
}

export function publishNow(): Promise<PublishOutcome> {
  return publishExisting(false)
}

/** Stop scheduling immediately, then drain any PUT before the final DELETE. Keep retry possible. */
export async function revokeSponsorLink(): Promise<PublishOutcome> {
  const { sponsorLink: link, setSponsorLink } = useRecoveryStore.getState()
  if (!link) return { ok: true }
  const paused = { ...link, stopRequested: true }
  setSponsorLink(paused)
  await Promise.all([queue, waitForSave()])
  const error = await deleteSponsorSnapshot(link)
  if (error) return { ok: false, error }
  if (useRecoveryStore.getState().sponsorLink?.id === link.id) {
    setSponsorLink(undefined)
    if (!(await waitForSave())) {
      setSponsorLink(paused)
      return { ok: false, error: 'server' }
    }
  }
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
    if (!useRecoveryStore.persist.hasHydrated() || useStorageStatus.getState() !== 'saved') return undefined
    const link = useRecoveryStore.getState().sponsorLink
    if (!link || link.stopRequested || link.lastError === 'rejected' || isCapReached(link)) return undefined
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
  const stopWatchingWrites = useStorageStatus.subscribe((state) => {
    if (state === 'saved') schedule()
  })
  document.addEventListener('visibilitychange', onVisibility)
  window.addEventListener('online', wake)
  schedule()

  return () => {
    clearTimeout(timer)
    unsubscribe()
    unhydrate()
    stopWatchingWrites()
    document.removeEventListener('visibilitychange', onVisibility)
    window.removeEventListener('online', wake)
  }
}
