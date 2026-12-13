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
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from '@/components/ui/drawer'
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
  if (link.lastError) return SEND_ERROR_TEXT[link.lastError]
  if (upToDate && link.publishedAtISO) {
    return `Up to date. Last sent ${formatDistanceToNow(new Date(link.publishedAtISO), { addSuffix: true })}.`
  }
  if (isCapReached(link)) return 'Automatic sending is paused until tomorrow. Send now to send anyway.'
  return 'New answers will be sent shortly.'
}

const STOP_FAILED = "Couldn't reach the server, so sharing is still on. Try again when you're online."

/** Asks before the link stops working. Stays open, with the reason, if stopping fails. */
function StopSharingSheet({
  open,
  onOpenChange,
  busy,
  error,
  onConfirm,
  onCloseAutoFocus,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  busy: boolean
  error: string | undefined
  onConfirm: () => void
  onCloseAutoFocus: (event: Event) => void
}) {
  const contentRef = useRef<HTMLDivElement>(null)
  return (
    <Drawer open={open} onOpenChange={(next) => !busy && onOpenChange(next)}>
      <DrawerContent
        ref={contentRef}
        className="max-h-[94dvh] rounded-t-[1.75rem] border-border/80 bg-background"
        onOpenAutoFocus={(event) => {
          const title = contentRef.current?.querySelector<HTMLElement>('[data-sheet-title]')
          if (!title) return
          event.preventDefault()
          title.focus({ preventScroll: true })
        }}
        onCloseAutoFocus={onCloseAutoFocus}
        data-testid="sheet-stop-sharing"
      >
        <div className="overflow-y-auto overscroll-contain px-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-5">
          <DrawerTitle
            tabIndex={-1}
            data-sheet-title=""
            className="text-2xl font-semibold tracking-[-0.02em] text-foreground focus:outline-none"
          >
            Stop sharing?
          </DrawerTitle>
          <DrawerDescription className="mt-2 text-base leading-relaxed text-muted-foreground">
            Your sponsor won't be able to read your step work any more. Their notes stay on their phone, and you can
            make a new link later.
          </DrawerDescription>
          {error && (
            <p
              role="alert"
              className="mt-4 border-l-2 border-destructive pl-4 text-[0.9375rem] font-medium leading-snug text-foreground"
              data-testid="text-stop-sharing-error"
            >
              {error}
            </p>
          )}
          <div className="mt-6 space-y-2">
            <button
              type="button"
              onClick={onConfirm}
              disabled={busy}
              className="flex min-h-12 w-full items-center justify-center rounded-full bg-destructive px-6 text-base font-semibold text-destructive-foreground transition-[opacity,transform] duration-150 active:scale-[0.98] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              data-testid="button-confirm-stop-sharing"
            >
              {busy ? 'Stopping…' : 'Stop sharing'}
            </button>
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              disabled={busy}
              className="flex min-h-11 w-full items-center justify-center rounded-full text-[0.9375rem] font-medium text-muted-foreground transition-colors hover:text-foreground disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              data-testid="button-keep-sharing"
            >
              Keep sharing
            </button>
          </div>
        </div>
      </DrawerContent>
    </Drawer>
  )
}

const PROMISES = [
  'Your answers are locked on this phone before they leave it.',
  'Only someone with the link can unlock them.',
  'Your sponsor sees your step answers and nothing else.',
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
    if (await run(createSponsorLink, createErrorText)) setShowQr(true)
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
  const linkUrl = sponsorLink ? buildLinkUrl(WEB_ORIGIN, sponsorLink.id, sponsorLink.key) : undefined

  return (
    <div className="mx-auto max-w-2xl px-6 pb-[calc(7rem+env(safe-area-inset-bottom))] pt-8" data-testid="sponsor-connection">
      <header className="mb-6">
        <p className="font-mono text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          Sponsor link
        </p>
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="mt-3 text-2xl font-bold tracking-[-0.02em] text-foreground focus:outline-none"
          data-testid="text-sponsor-connection-title"
        >
          {sponsorLink ? 'Your sponsor can read your step work' : 'Let your sponsor read your step work'}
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
            {busy ? 'Creating…' : 'Create sponsor link'}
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
            {sponsorLink.lastError !== 'too-large' && !upToDate && (
              <div className="pt-2">
                <Submit onPress={() => void sendNow()} disabled={busy} testId="button-send-now">
                  {busy ? 'Sending…' : 'Send now'}
                </Submit>
              </div>
            )}
          </Section>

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
            {showQr && linkUrl && (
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
              detail="The link stops working. Your answers stay on this phone."
              testId="button-stop-sharing"
            />
            <details className="mt-2 text-xs text-muted-foreground">
              <summary className="cursor-pointer py-2">Details</summary>
              <p className="break-all font-mono">Link id: {sponsorLink.id}</p>
            </details>
          </Section>
        </div>
      )}

      <StopSharingSheet
        open={stopOpen}
        onOpenChange={setStopOpen}
        busy={busy}
        error={stopError}
        onConfirm={() => void stopSharing()}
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
