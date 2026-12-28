import { useEffect, useRef, useState } from 'react'
import { formatDistanceToNow } from 'date-fns'
import { QRCodeSVG } from 'qrcode.react'
import { ArrowDown, ArrowRight, Lock, QrCode, Unlink } from 'lucide-react'
import { Link } from 'wouter'
import { useRecoveryStore } from '@/store'
import { stepAnswerKey } from '@/store/step-answer-key'
import { loadStepContent } from '@/lib/content-loader'
import { WEB_ORIGIN } from '@/lib/api-base'
import { cn } from '@/lib/utils'
import { answersFingerprint, buildLinkUrl, type SnapshotAnswer } from '@/lib/sponsor-link/format'
import {
  awaitingFirstWords,
  createSponsorLink,
  isCapReached,
  publishNow,
  publishSelectedAnswers,
  revokeSponsorLink,
  type PublishOutcome,
} from '@/lib/sponsor-link/publisher'
import { isStepData } from '@/components/steps/types'
import { ConfirmSheet } from '@/components/ui/confirm-sheet'
import { RowButton, RowGlyph, Section } from '@/components/ui/section'
import { Submit } from '@/components/home/check-in-kit'
import { SendSponsorLink } from '@/components/sponsor-link/SendSponsorLink'
import type { SponsorLink, SponsorLinkError, StepAnswer } from '@/store/types'

const GLYPH = 'h-[1.125rem] w-[1.125rem]'

// Outlined, so the filled button stays the one that opens the send review.
const NEXT_STEP =
  'mt-4 flex min-h-12 w-full items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 text-left text-base font-semibold text-foreground hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'

const SEND_ERROR_TEXT: Record<SponsorLinkError, string> = {
  offline: "Waiting to send. Your latest answers go to your sponsor when you're back online.",
  server: "Couldn't send your latest answers. The app will keep trying.",
  rejected: 'This link has stopped working. Stop sharing, then create a new link and show your sponsor the new code.',
  'too-large': 'Your step work is too large to share. Your answers are safe on this phone.',
}

const REVIEWED_ERROR_TEXT: Record<SponsorLinkError, string> = {
  offline: "Couldn't send. You're offline. Check your connection, choose answers and confirm again.",
  server: "Couldn't send. Check your connection, choose answers and confirm again.",
  rejected: 'This link has stopped working. Stop sharing, then create a new link and show your sponsor the new code.',
  'too-large': 'Your selected answers are too large to share. Your answers are safe on this phone.',
}

const STALE_TEXT =
  'Your answers changed after this preview. Nothing was sent. Close this, check the answers, and confirm again.'

type ReviewAnswer = SnapshotAnswer & { key: string }

type SendDraft = { answers: ReviewAnswer[]; creating: boolean }

function reviewAnswers(stepAnswers: Record<string, StepAnswer>): ReviewAnswer[] {
  return Object.values(stepAnswers)
    .filter((answer) => answer.answer.trim())
    .map((answer) => ({
      key: stepAnswerKey(answer.stepNumber, answer.questionId, answer.round ?? 1),
      questionId: answer.questionId,
      stepNumber: answer.stepNumber,
      answer: answer.answer,
      updatedAtISO: answer.updatedAtISO,
      ...(answer.round && answer.round > 1 ? { round: answer.round } : {}),
      ...(answer.questionText ? { questionText: answer.questionText } : {}),
    }))
    .sort(
      (a, b) =>
        a.stepNumber - b.stepNumber ||
        a.questionId.localeCompare(b.questionId, undefined, { numeric: true }) ||
        (a.round ?? 1) - (b.round ?? 1),
    )
}

/** Step, round when it is a later one, and the wording it was written against: stored first, then this phone's copy. */
function answerLabel(answer: SnapshotAnswer, prompts: Record<string, string>): string {
  const prompt =
    answer.questionText ?? prompts[stepAnswerKey(answer.stepNumber, answer.questionId)] ?? `Question ${answer.questionId}`
  const round = answer.round && answer.round > 1 ? `Round ${answer.round} · ` : ''
  return `Step ${answer.stepNumber} · ${round}${prompt}`
}

function reviewedErrorText(error: SponsorLinkError | 'stale'): string {
  return error === 'stale' ? STALE_TEXT : REVIEWED_ERROR_TEXT[error]
}

function statusText(link: SponsorLink, upToDate: boolean, waiting: boolean): string {
  if (link.stopRequested) return 'Updates paused. The old link may still work. Try Stop sharing again.'
  if (waiting) return 'Your new book has nothing in it yet. Your sponsor still sees what was last sent.'
  if (link.reviewedOnly) {
    if (link.lastError) return REVIEWED_ERROR_TEXT[link.lastError]
    if (link.publishedAtISO) {
      return `Last sent ${formatDistanceToNow(new Date(link.publishedAtISO), { addSuffix: true })}. Nothing is sent until you choose answers and confirm.`
    }
    return 'Nothing sent yet. Choose answers and confirm to send.'
  }
  if (link.lastError) return SEND_ERROR_TEXT[link.lastError]
  if (upToDate && link.publishedAtISO) {
    return `Up to date. Last sent ${formatDistanceToNow(new Date(link.publishedAtISO), { addSuffix: true })}.`
  }
  if (isCapReached(link)) return 'Automatic sending is paused until tomorrow. Send now to send anyway.'
  return 'New answers will be sent shortly.'
}

const STOP_FAILED = "Couldn't confirm that sharing stopped. The old link may still work. Check your connection and phone storage, then try again."

const PROMISES = [
  'Choose any step answers, including unfinished ones. Nothing is sent until you preview the exact answers and confirm.',
  'Every send needs its own confirmation. New links do not upload in the background, retry on their own, or send when you reconnect.',
  'Anyone with the link can read the answers you send, which questions they belong to and when they were edited and sent.',
  'Your answers are encrypted on this phone before upload. Your profile name, clean date, journal and contacts are not included.',
  'Stopping the link cannot erase copies someone already saw or saved.',
]

function SheetAnswerPreview({ answers, prompts }: { answers: readonly ReviewAnswer[]; prompts: Record<string, string> }) {
  // ConfirmSheet puts its description inside a <p>, so this preview uses only phrasing elements.
  return (
    <span className="block space-y-3">
      {answers.map((answer) => (
        <span key={answer.key} className="block rounded-2xl border border-border/80 bg-card px-4 py-3 text-left">
          <span className="block text-[0.8125rem] font-semibold text-muted-foreground">
            {answerLabel(answer, prompts)}
          </span>
          <span className="mt-1 block whitespace-pre-wrap break-words text-[0.9375rem] leading-relaxed text-foreground">
            {answer.answer}
          </span>
        </span>
      ))}
    </span>
  )
}

function AnswerPreview({ answers, prompts }: { answers: readonly ReviewAnswer[]; prompts: Record<string, string> }) {
  return (
    <ul className="space-y-3">
      {answers.map((answer) => (
        <li key={answer.key} className="rounded-2xl border border-border/80 bg-card px-4 py-3">
          <p className="text-[0.8125rem] font-semibold text-muted-foreground">
            {answerLabel(answer, prompts)}
          </p>
          <p className="mt-1 whitespace-pre-wrap break-words text-[0.9375rem] leading-relaxed text-foreground">
            {answer.answer}
          </p>
        </li>
      ))}
    </ul>
  )
}

export default function SponsorConnection() {
  const stepAnswers = useRecoveryStore((s) => s.stepAnswers)
  const sponsorLink = useRecoveryStore((s) => s.sponsorLink)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<string | undefined>()
  const [showQr, setShowQr] = useState(false)
  const [stopOpen, setStopOpen] = useState(false)
  const [stopError, setStopError] = useState<string | undefined>()
  const [prompts, setPrompts] = useState<Record<string, string>>({})
  const [selectedKeys, setSelectedKeys] = useState<string[]>([])
  const [sendDraft, setSendDraft] = useState<SendDraft | null>(null)
  const [sendError, setSendError] = useState<string | undefined>()
  const headingRef = useRef<HTMLHeadingElement>(null)
  const chooseRef = useRef<HTMLHeadingElement>(null)
  const stoppedRef = useRef(false)

  const answerList = reviewAnswers(stepAnswers)
  const stepsKey = [...new Set(answerList.map((answer) => answer.stepNumber))]
    .sort((a, b) => a - b)
    .join(',')

  useEffect(() => {
    if (!stepsKey) return
    let live = true
    const numbers = stepsKey.split(',').map(Number)
    void Promise.all(numbers.map((stepNumber) => loadStepContent(stepNumber))).then((loaded) => {
      if (!live) return
      const next: Record<string, string> = {}
      loaded.forEach((raw, index) => {
        if (!isStepData(raw)) return
        for (const question of raw.questions) next[stepAnswerKey(numbers[index]!, question.id)] = question.prompt
      })
      setPrompts((current) => ({ ...current, ...next }))
    })
    return () => {
      live = false
    }
  }, [stepsKey])

  const selectedKeysSet = new Set(selectedKeys)
  const selectedAnswers = answerList.filter((answer) => selectedKeysSet.has(answer.key))
  const legacy = Boolean(sponsorLink && !sponsorLink.reviewedOnly)

  const run = async (
    action: () => Promise<PublishOutcome>,
    failText: (error: SponsorLinkError | 'stale') => string | undefined,
  ) => {
    setBusy(true)
    setNotice(undefined)
    try {
      const outcome = await action()
      if (!outcome.ok) setNotice(failText(outcome.error))
      return outcome.ok
    } catch {
      setNotice(failText('server'))
      return false
    } finally {
      setBusy(false)
    }
  }

  // Older links keep the automatic sender; this is their manual send.
  const sendNow = () => run(publishNow, () => undefined)

  const toggleAnswer = (key: string) => {
    setSelectedKeys((keys) => (keys.includes(key) ? keys.filter((selected) => selected !== key) : [...keys, key]))
  }

  const goToChoices = () => {
    chooseRef.current?.scrollIntoView({ block: 'start' })
    chooseRef.current?.focus({ preventScroll: true })
  }

  const openSendSheet = () => {
    if (!selectedAnswers.length || busy) return
    setSendError(undefined)
    setSendDraft({
      answers: selectedAnswers.map(({ key, questionId, stepNumber, answer, updatedAtISO, round, questionText }) => ({
        key,
        questionId,
        stepNumber,
        answer,
        updatedAtISO,
        ...(round && round > 1 ? { round } : {}),
        ...(questionText ? { questionText } : {}),
      })),
      creating: !sponsorLink,
    })
  }

  const confirmSend = async () => {
    const draft = sendDraft
    if (!draft) return
    setBusy(true)
    setSendError(undefined)
    setNotice(undefined)
    try {
      const outcome = draft.creating
        ? await createSponsorLink(draft.answers)
        : await publishSelectedAnswers(draft.answers)
      if (outcome.ok) {
        setSelectedKeys([])
        setSendDraft(null)
        setShowQr(false)
        return
      }
      setSendError(reviewedErrorText(outcome.error))
    } catch {
      setSendError(reviewedErrorText('server'))
    } finally {
      setBusy(false)
    }
  }

  const openStopSheet = () => {
    setStopError(undefined)
    setStopOpen(true)
  }

  const stopSharing = async () => {
    setStopError(undefined)
    setBusy(true)
    try {
      const outcome = await revokeSponsorLink()
      if (!outcome.ok) {
        setStopError(STOP_FAILED)
        return
      }
      stoppedRef.current = true
      setSelectedKeys([])
      setSendDraft(null)
      setSendError(undefined)
      setShowQr(false)
      setStopOpen(false)
    } catch {
      setStopError(STOP_FAILED)
    } finally {
      setBusy(false)
    }
  }

  const upToDate = sponsorLink?.publishedFingerprint === answersFingerprint(Object.values(stepAnswers))
  const waiting = useRecoveryStore(awaitingFirstWords)
  const linkUrl = sponsorLink && !sponsorLink.stopRequested ? buildLinkUrl(WEB_ORIGIN, sponsorLink.id, sponsorLink.key) : undefined

  const selector = (
    <div className="mt-3 space-y-5">
      {answerList.length === 0 ? (
        <p className="text-[0.9375rem] leading-relaxed text-muted-foreground" data-testid="text-no-answers">
          Write a step answer first. Then come back to choose what to share.
        </p>
      ) : (
        <ul className="space-y-2" aria-label="Step answers you can share">
          {answerList.map((answer) => (
            <li key={answer.key}>
              <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-border/80 bg-card px-4 py-3">
                <input
                  type="checkbox"
                  checked={selectedKeysSet.has(answer.key)}
                  onChange={() => toggleAnswer(answer.key)}
                  className="mt-1 h-4 w-4 shrink-0 accent-foreground"
                  data-testid={`checkbox-share-${answer.key}`}
                />
                <span className="min-w-0">
                  <span className="block text-[0.8125rem] font-semibold text-muted-foreground">
                    {answerLabel(answer, prompts)}
                  </span>
                  <span className="mt-1 block whitespace-pre-wrap break-words text-[0.9375rem] leading-relaxed text-foreground">
                    {answer.answer}
                  </span>
                </span>
              </label>
            </li>
          ))}
        </ul>
      )}

      <div data-testid="preview-selected">
        <p className="text-[0.9375rem] font-semibold text-foreground">
          {selectedAnswers.length ? `Your sponsor will see only these answers (${selectedAnswers.length})` : 'Nothing selected'}
        </p>
        {selectedAnswers.length ? (
          <div className="mt-3">
            <AnswerPreview answers={selectedAnswers} prompts={prompts} />
          </div>
        ) : (
          <p className="mt-1 text-sm text-muted-foreground">Choose at least one answer above. Nothing is sent yet.</p>
        )}
      </div>

      <Submit
        onPress={openSendSheet}
        disabled={busy || selectedAnswers.length === 0}
        testId={sponsorLink ? 'button-send-selected' : 'button-create-sponsor-link'}
      >
        {busy
          ? 'Sending…'
          : sponsorLink
            ? `Review and send (${selectedAnswers.length})`
            : `Review and create link (${selectedAnswers.length})`}
      </Submit>
      <p className="text-sm text-muted-foreground">Nothing is uploaded until you confirm on the next screen.</p>
    </div>
  )

  return (
    <div className="mx-auto max-w-2xl px-6 pb-[calc(7rem+env(safe-area-inset-bottom))] pt-8" data-testid="sponsor-connection">
      <header className="mb-6">
        <p className="text-[0.8125rem] font-semibold text-muted-foreground">
          Sponsor link
        </p>
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="mt-3 font-serif text-[1.875rem] font-medium leading-[1.1] tracking-[-0.02em] [font-optical-sizing:auto] text-foreground focus:outline-none"
          data-testid="text-sponsor-connection-title"
        >
          {sponsorLink?.stopRequested
            ? 'Updates paused'
            : legacy
              ? 'Your sponsor can read your step work'
              : sponsorLink
                ? 'Your sponsor can read the answers you sent'
                : 'Let your sponsor read your step work'}
        </h1>
        {!sponsorLink && (
          <>
            <p className="mt-1 text-base text-muted-foreground">Show them a code in person, or send them the link.</p>
            {answerList.length ? (
              <button type="button" onClick={goToChoices} className={NEXT_STEP} data-testid="button-choose-answers">
                Choose what to share
                <ArrowDown className={cn(GLYPH, 'shrink-0')} strokeWidth={1.75} aria-hidden="true" />
              </button>
            ) : (
              <Link href="/steps" className={NEXT_STEP} data-testid="link-write-answer">
                Write a step answer first
                <ArrowRight className={cn(GLYPH, 'shrink-0')} strokeWidth={1.75} aria-hidden="true" />
              </Link>
            )}
          </>
        )}
        {legacy && (
          <p className="mt-2 text-sm font-medium text-foreground" data-testid="text-legacy-link">
            {sponsorLink?.stopRequested
              ? 'Older link. Automatic updates are paused.'
              : 'Older link. New edits are sent automatically.'}
          </p>
        )}
      </header>

      {notice && (
        <p role="alert" className="mb-5 rounded-xl bg-card px-4 py-3 text-sm text-destructive-text">
          {notice}
        </p>
      )}

      {!sponsorLink ? (
        <div className="space-y-7">
          <ul className="space-y-3" data-testid="sponsor-promises">
            {PROMISES.map((promise) => (
              <li key={promise} className="flex items-start gap-3 text-[0.9375rem] leading-snug text-foreground">
                <Lock className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" strokeWidth={1.75} aria-hidden="true" />
                {promise}
              </li>
            ))}
          </ul>
          <Section id="sponsor-choose" label="Choose what to share" testId="sponsor-choose" headingRef={chooseRef}>
            {selector}
          </Section>
        </div>
      ) : (
        <div className="space-y-7">
          <Section id="sponsor-status" label="Status" testId="sponsor-status">
            <div className="flex items-start gap-3 py-2">
              <span
                className={cn(
                  'mt-[0.4375rem] h-2 w-2 shrink-0 rounded-full',
                  sponsorLink.lastError ? 'bg-destructive' : upToDate ? 'bg-foreground' : 'bg-muted-foreground',
                )}
                aria-hidden="true"
              />
              <p
                role="status"
                className={cn('text-[0.9375rem] leading-snug', sponsorLink.lastError ? 'text-destructive-text' : 'text-foreground')}
                data-testid="text-sponsor-status"
              >
                {statusText(sponsorLink, upToDate, waiting)}
              </p>
            </div>
            {legacy && !waiting && !sponsorLink.stopRequested && sponsorLink.lastError !== 'too-large' && !upToDate && (
              <div className="pt-2">
                <Submit onPress={() => void sendNow()} disabled={busy} testId="button-send-now">
                  {busy ? 'Sending…' : 'Send now'}
                </Submit>
              </div>
            )}
          </Section>

          {sponsorLink.reviewedOnly && !sponsorLink.stopRequested && (
            <Section id="sponsor-choose" label="Choose what to send" testId="sponsor-choose">
              {selector}
            </Section>
          )}

          {linkUrl && (
            <Section id="sponsor-code" label="In person" testId="sponsor-code">
              <RowButton
                onClick={() => setShowQr((shown) => !shown)}
                aria-expanded={showQr}
                leading={
                  <RowGlyph>
                    <QrCode className={GLYPH} strokeWidth={1.75} aria-hidden="true" />
                  </RowGlyph>
                }
                title={showQr ? 'Hide the code' : 'Show the code'}
                detail="Your sponsor scans it with their phone camera"
                trailing={<span />}
                testId="button-toggle-qr"
              />
              {showQr && (
                <div className="mt-3 space-y-3">
                  <div className="flex justify-center">
                    <div className="rounded-3xl bg-white p-4" role="img" aria-label="Sponsor link code">
                      <QRCodeSVG value={linkUrl} level="M" size={240} marginSize={2} />
                    </div>
                  </div>
                  <p className="text-center text-sm text-muted-foreground">
                    Anyone who scans this can read the step work you send, so only show it to your sponsor.
                  </p>
                </div>
              )}
            </Section>
          )}

          {linkUrl && (
            <Section id="sponsor-send" label="Send the link" testId="sponsor-send">
              <div className="pt-1">
                <SendSponsorLink url={linkUrl} />
              </div>
            </Section>
          )}

          <Section id="sponsor-stop" label="Stop sharing" testId="sponsor-stop">
            <RowButton
              disabled={busy}
              onClick={openStopSheet}
              aria-haspopup="dialog"
              leading={
                <RowGlyph>
                  <Unlink className={cn(GLYPH, 'text-destructive-text')} strokeWidth={1.75} aria-hidden="true" />
                </RowGlyph>
              }
              title={<span className="text-destructive-text">Stop sharing</span>}
              detail="Remove the online copy. Your answers stay on this phone."
              testId="button-stop-sharing"
            />
            <details className="mt-2 text-xs text-muted-foreground">
              <summary className="cursor-pointer py-2">Details</summary>
              <p className="break-all font-mono">Link id: {sponsorLink.id}</p>
            </details>
          </Section>
        </div>
      )}

      <ConfirmSheet
        open={Boolean(sendDraft)}
        onOpenChange={(next) => {
          if (busy || next) return
          setSendDraft(null)
          setSendError(undefined)
        }}
        title={sendDraft?.creating ? 'Create link and send these answers?' : 'Send these answers?'}
        description={
          <span className="block space-y-3">
            <span className="block">
              {sendDraft?.creating
                ? 'No link exists yet. If you confirm, this link starts with only these answers:'
                : 'Only these answers will be sent to your sponsor:'}
            </span>
            {sendDraft && <SheetAnswerPreview answers={sendDraft.answers} prompts={prompts} />}
            <span className="block">
              Anyone with the link can read them. Each send needs a new confirmation, and you can stop sharing later.
            </span>
          </span>
        }
        confirmLabel={sendDraft?.creating ? 'Confirm and create link' : 'Confirm and send'}
        busyLabel="Sending…"
        cancelLabel="Go back"
        busy={busy}
        error={sendError}
        onConfirm={() => void confirmSend()}
        testId="sheet-send-answers"
        confirmTestId="button-confirm-send-answers"
        cancelTestId="button-cancel-send-answers"
        errorTestId="text-send-answers-error"
      />

      <ConfirmSheet
        open={stopOpen}
        onOpenChange={setStopOpen}
        title="Stop sharing?"
        description="This removes the online copy after any current upload finishes. It cannot erase what someone already saw, their notes, or copies saved offline."
        confirmLabel="Stop sharing"
        busyLabel="Stopping…"
        cancelLabel={sponsorLink?.stopRequested ? 'Close' : 'Keep sharing'}
        busy={busy}
        error={stopError}
        onConfirm={() => void stopSharing()}
        testId="sheet-stop-sharing"
        confirmTestId="button-confirm-stop-sharing"
        cancelTestId="button-keep-sharing"
        errorTestId="text-stop-sharing-error"
        onCloseAutoFocus={(event) => {
          // The Stop sharing row is gone once sharing stops; land on the page's new heading instead.
          if (!stoppedRef.current) return
          stoppedRef.current = false
          event.preventDefault()
          headingRef.current?.focus({ preventScroll: true })
        }}
      />
    </div>
  )
}
