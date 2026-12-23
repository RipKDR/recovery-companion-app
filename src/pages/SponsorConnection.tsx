import { useRef, useState } from 'react'
import { formatDistanceToNow } from 'date-fns'
import { QRCodeSVG } from 'qrcode.react'
import { Lock, QrCode, Unlink } from 'lucide-react'
import { useRecoveryStore } from '@/store'
import { WEB_ORIGIN } from '@/lib/api-base'
import { cn } from '@/lib/utils'
import { answersFingerprint, buildLinkUrl } from '@/lib/sponsor-link/format'
import {
  createSponsorLink,
  isCapReached,
  publishNow,
  revokeSponsorLink,
  type PublishOutcome,
} from '@/lib/sponsor-link/publisher'
import { ConfirmSheet } from '@/components/ui/confirm-sheet'
import { RowButton, RowGlyph, Section } from '@/components/ui/section'
import { Submit } from '@/components/home/check-in-kit'
import { SendSponsorLink } from '@/components/sponsor-link/SendSponsorLink'
import type { SponsorLink, SponsorLinkError } from '@/store/types'

const GLYPH = 'h-[1.125rem] w-[1.125rem]'

const SEND_ERROR_TEXT: Record<SponsorLinkError, string> = {
  offline: "Waiting to send. Your latest answers go to your sponsor when you're back online.",
  server: "Couldn't send your latest answers. The app will keep trying.",
  rejected: 'This link has stopped working. Stop sharing, then create a new link and show your sponsor the new code.',
  'too-large': 'Your step work is too large to share. Your answers are safe on this phone.',
}

function createErrorText(error: SponsorLinkError): string {
  if (error === 'offline') return 'You need an internet connection to create the link. Nothing was shared.'
  if (error === 'too-large') return SEND_ERROR_TEXT['too-large']
  return "Couldn't create the link. Try again in a minute. Nothing was shared."
}

function statusText(link: SponsorLink, upToDate: boolean): string {
  if (link.stopRequested) return 'Updates paused. The old link may still work. Try Stop sharing again.'
  if (link.lastError) return SEND_ERROR_TEXT[link.lastError]
  if (upToDate && link.publishedAtISO) {
    return `Up to date. Last sent ${formatDistanceToNow(new Date(link.publishedAtISO), { addSuffix: true })}.`
  }
  if (isCapReached(link)) return 'Automatic sending is paused until tomorrow. Send now to send anyway.'
  return 'New answers will be sent shortly.'
}

const STOP_FAILED = "Couldn't confirm that sharing stopped. The old link may still work. Check your connection and phone storage, then try again."

const PROMISES = [
  'Creating a link uploads all non-empty step answers, including unfinished ones. Edits are shared automatically, including when you reconnect.',
  'Anyone with the link can read those answers, which questions they belong to and when they were edited and shared.',
  'Your answers are encrypted on this phone before upload. Your profile name, clean date, journal and contacts are not included.',
  'Stopping the link cannot erase copies someone already saw or saved.',
]

export default function SponsorConnection() {
  const stepAnswers = useRecoveryStore((s) => s.stepAnswers)
  const sponsorLink = useRecoveryStore((s) => s.sponsorLink)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<string | undefined>()
  const [showQr, setShowQr] = useState(false)
  const [stopOpen, setStopOpen] = useState(false)
  const [stopError, setStopError] = useState<string | undefined>()
  const headingRef = useRef<HTMLHeadingElement>(null)
  const stoppedRef = useRef(false)

  const run = async (action: () => Promise<PublishOutcome>, failText: (error: SponsorLinkError) => string | undefined) => {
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

  const create = async () => {
    setShowQr(false)
    await run(createSponsorLink, createErrorText)
  }
  // Send errors are stored on the link and shown by the status line.
  const sendNow = () => run(publishNow, () => undefined)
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
      setShowQr(false)
      setStopOpen(false)
    } catch {
      setStopError(STOP_FAILED)
    } finally {
      setBusy(false)
    }
  }

  const upToDate = sponsorLink?.publishedFingerprint === answersFingerprint(Object.values(stepAnswers))
  const linkUrl = sponsorLink && !sponsorLink.stopRequested ? buildLinkUrl(WEB_ORIGIN, sponsorLink.id, sponsorLink.key) : undefined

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
          {sponsorLink?.stopRequested ? 'Updates paused' : sponsorLink ? 'Your sponsor can read your step work' : 'Let your sponsor read your step work'}
        </h1>
        {!sponsorLink && (
          <p className="mt-1 text-base text-muted-foreground">Show them a code in person, or send them the link.</p>
        )}
      </header>

      {notice && (
        <p role="alert" className="mb-5 text-sm text-destructive">
          {notice}
        </p>
      )}

      {!sponsorLink ? (
        <div className="space-y-7">
          <ul className="space-y-3">
            {PROMISES.map((promise) => (
              <li key={promise} className="flex items-start gap-3 text-[0.9375rem] leading-snug text-foreground">
                <Lock className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" strokeWidth={1.75} aria-hidden="true" />
                {promise}
              </li>
            ))}
          </ul>
          <Submit onPress={() => void create()} disabled={busy} testId="button-create-sponsor-link">
            {busy ? 'Creating…' : 'Create link and share answers'}
          </Submit>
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
                className={cn('text-[0.9375rem] leading-snug', sponsorLink.lastError ? 'text-destructive' : 'text-foreground')}
                data-testid="text-sponsor-status"
              >
                {statusText(sponsorLink, upToDate)}
              </p>
            </div>
            {!sponsorLink.stopRequested && sponsorLink.lastError !== 'too-large' && !upToDate && (
              <div className="pt-2">
                <Submit onPress={() => void sendNow()} disabled={busy} testId="button-send-now">
                  {busy ? 'Sending…' : 'Send now'}
                </Submit>
              </div>
            )}
          </Section>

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
                    Anyone who scans this can read your step work, so only show it to your sponsor.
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
                  <Unlink className={cn(GLYPH, 'text-destructive')} strokeWidth={1.75} aria-hidden="true" />
                </RowGlyph>
              }
              title={<span className="text-destructive">Stop sharing</span>}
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
