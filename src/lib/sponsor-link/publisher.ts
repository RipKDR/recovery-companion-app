import { useRecoveryStore, useStorageStatus, waitForSave } from '@/store'
import { stepAnswerKey } from '@/store/step-answer-key'
import type { RecoveryData } from '@/store/state'
import type { SponsorLink, SponsorLinkError } from '@/store/types'
import { buildSnapshot, deleteSponsorSnapshot, uploadSponsorSnapshot } from './client'
import {
  answersFingerprint,
  bytesToBase64Url,
  deriveLinkId,
  sendDelayMs,
  type SnapshotAnswer,
} from './format'

export type PublishOutcome = { ok: true } | { ok: false; error: SponsorLinkError | 'stale' }

type UploadError = SponsorLinkError | 'stale'

export const DAILY_CAP = 40
const BACKGROUND_GAP_MS = 60_000
const RETRY_MS = [30_000, 120_000, 600_000] as const

function localDay(): string {
  const now = new Date()
  return `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`
}

function reviewedAnswer(answer: SnapshotAnswer): SnapshotAnswer {
  return {
    questionId: answer.questionId,
    stepNumber: answer.stepNumber,
    answer: answer.answer,
    updatedAtISO: answer.updatedAtISO,
    ...(answer.round && answer.round > 1 ? { round: answer.round } : {}),
    ...(answer.questionText ? { questionText: answer.questionText } : {}),
  }
}

function validSelection(selection: readonly SnapshotAnswer[]): boolean {
  if (selection.length === 0) return false
  const keys = new Set<string>()
  for (const answer of selection) {
    const key = stepAnswerKey(answer.stepNumber, answer.questionId, answer.round ?? 1)
    if (!answer.answer.trim() || keys.has(key)) return false
    keys.add(key)
  }
  return true
}

/** True only while every previewed answer still matches the saved answer word for word. */
function selectionIsCurrent(selection: readonly SnapshotAnswer[]): boolean {
  const current = useRecoveryStore.getState().stepAnswers
  if (!validSelection(selection)) return false
  for (const answer of selection) {
    const saved = current[stepAnswerKey(answer.stepNumber, answer.questionId, answer.round ?? 1)]
    if (
      !saved ||
      saved.questionId !== answer.questionId ||
      saved.stepNumber !== answer.stepNumber ||
      saved.answer !== answer.answer ||
      saved.updatedAtISO !== answer.updatedAtISO ||
      (saved.round ?? 1) !== (answer.round ?? 1)
    ) {
      return false
    }
  }
  return true
}

export function currentFingerprint(): string {
  return answersFingerprint(Object.values(useRecoveryStore.getState().stepAnswers))
}

/**
 * A book started since the last upload, with nothing in it yet. An older link sends the open book as it stands, so
 * sending now would blank what the sponsor can read before the member has written a word. It waits for the first one.
 * Once anything from the new book has gone, taking words out again is sent like any other edit.
 */
export function awaitingFirstWords(
  state: Pick<RecoveryData, 'stepAnswers' | 'stepBooks' | 'openBookId' | 'sponsorLink'>,
): boolean {
  const started = state.stepBooks[state.openBookId]?.startedAtISO
  if (!started || !state.sponsorLink || state.sponsorLink.reviewedOnly) return false
  const sent = state.sponsorLink.publishedAtISO
  return !(sent && sent > started) && !Object.values(state.stepAnswers).some((answer) => answer.answer.trim())
}

export function isCapReached(link: SponsorLink): boolean {
  return link.publishDay === localDay() && (link.publishCount ?? 0) >= DAILY_CAP
}

/** One upload at a time. Later calls wait for the earlier one. */
let queue: Promise<unknown> = Promise.resolve()

function upload(
  link: SponsorLink,
  automatic: boolean,
  creating = false,
  selection?: readonly SnapshotAnswer[],
): Promise<{ link: SponsorLink; error: UploadError | null }> {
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
    // Checked at send time: a new book may have been started while this waited its turn.
    if (!link.reviewedOnly && awaitingFirstWords(state)) return { link: state.sponsorLink ?? link, error: null }
    // Any save while an upload runs schedules another. By its turn, these answers may have just been sent.
    if (automatic && state.sponsorLink?.publishedFingerprint === currentFingerprint()) return { link: state.sponsorLink, error: null }
    if (link.reviewedOnly) {
      if (!selection || !validSelection(selection)) return { link, error: 'rejected' as const }
      // The member may have edited an answer while the preview or confirmation was open.
      if (!selectionIsCurrent(selection)) return { link, error: 'stale' as const }
    }
    const answers = selection ? selection.map(reviewedAnswer) : Object.values(state.stepAnswers)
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
        sharedAnswerKeys: selection
          ? selection.map((answer) => stepAnswerKey(answer.stepNumber, answer.questionId, answer.round ?? 1))
          : link.sharedAnswerKeys,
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

async function publishExisting(
  automatic: boolean,
  selection?: readonly SnapshotAnswer[],
): Promise<PublishOutcome> {
  const link = useRecoveryStore.getState().sponsorLink
  if (!link || link.stopRequested) return { ok: false, error: 'rejected' }
  // Older links keep automatic updates. Reviewed links can only upload through an explicit selection.
  if (link.reviewedOnly && !selection) return { ok: false, error: 'rejected' }
  const result = await upload(link, automatic, false, selection)
  // Revoked or replaced while the upload ran: do not bring the old link back.
  const current = useRecoveryStore.getState().sponsorLink
  if (current?.id === link.id && !current.stopRequested) useRecoveryStore.getState().setSponsorLink(result.link)
  return result.error ? { ok: false, error: result.error } : { ok: true }
}

let creating = false

/** True from the tap until the link is saved: answers restored in between would go out with the next update. */
export const isCreatingSponsorLink = () => creating

/** The link is saved only after the first upload succeeds, so a QR never points at nothing. */
export async function createSponsorLink(selection: readonly SnapshotAnswer[]): Promise<PublishOutcome> {
  if (!validSelection(selection)) return { ok: false, error: 'rejected' }
  creating = true
  try {
    return await createLink(selection)
  } finally {
    creating = false
  }
}

async function createLink(selection: readonly SnapshotAnswer[]): Promise<PublishOutcome> {
  const tokenBytes = crypto.getRandomValues(new Uint8Array(32))
  const keyBytes = crypto.getRandomValues(new Uint8Array(32))
  const result = await upload(
    {
      id: await deriveLinkId(tokenBytes),
      key: bytesToBase64Url(keyBytes),
      writeToken: bytesToBase64Url(tokenBytes),
      createdAtISO: new Date().toISOString(),
      reviewedOnly: true,
    },
    false,
    true,
    selection,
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

/** Older links only: new links require an explicit selection and confirmation through publishSelectedAnswers. */
export function publishNow(): Promise<PublishOutcome> {
  const link = useRecoveryStore.getState().sponsorLink
  if (link?.reviewedOnly) return Promise.resolve({ ok: false, error: 'rejected' })
  return publishExisting(false)
}

/** Sends one exact, previewed selection for a reviewed link. Every call needs a fresh confirmation. */
export function publishSelectedAnswers(selection: readonly SnapshotAnswer[]): Promise<PublishOutcome> {
  const link = useRecoveryStore.getState().sponsorLink
  if (!link?.reviewedOnly || link.stopRequested || !validSelection(selection)) {
    return Promise.resolve({ ok: false, error: 'rejected' })
  }
  return publishExisting(false, selection)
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
    // New links never upload in the background, retry on their own, or send on reconnect.
    if (!link || link.reviewedOnly || link.stopRequested || link.lastError === 'rejected' || isCapReached(link)) return undefined
    if (awaitingFirstWords(useRecoveryStore.getState())) return undefined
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
