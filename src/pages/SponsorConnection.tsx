import { useState } from 'react'
import { formatDistanceToNow } from 'date-fns'
import { QRCodeSVG } from 'qrcode.react'
import { Users } from 'lucide-react'
import { useRecoveryStore } from '@/store'
import { WEB_ORIGIN } from '@/lib/api-base'
import { answersFingerprint, buildLinkUrl } from '@/lib/sponsor-link/format'
import {
  createSponsorLink,
  isCapReached,
  publishNow,
  revokeSponsorLink,
  type PublishOutcome,
} from '@/lib/sponsor-link/publisher'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Button, buttonVariants } from '@/components/ui/button'
import { SendSponsorLink } from '@/components/sponsor-link/SendSponsorLink'
import { Card, CardContent } from '@/components/ui/card'
import type { SponsorLink, SponsorLinkError } from '@/store/types'

const SEND_ERROR_TEXT: Record<SponsorLinkError, string> = {
  offline: "Waiting to send. Your latest answers will go to your sponsor when you're back online.",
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
  if (isCapReached(link)) return 'Automatic sending is paused until tomorrow. Tap Send now to send anyway.'
  return 'New answers will be sent shortly.'
}

export default function SponsorConnection() {
  const stepAnswers = useRecoveryStore((s) => s.stepAnswers)
  const sponsorLink = useRecoveryStore((s) => s.sponsorLink)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<string | undefined>()
  const [showQr, setShowQr] = useState(false)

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
  const stopSharing = async () => {
    const stopped = await run(
      revokeSponsorLink,
      () => "Couldn't reach the server, so sharing is still on. Try again when you're online.",
    )
    if (stopped) setShowQr(false)
  }

  const upToDate = sponsorLink?.publishedFingerprint === answersFingerprint(Object.values(stepAnswers))
  const linkUrl = sponsorLink ? buildLinkUrl(WEB_ORIGIN, sponsorLink.id, sponsorLink.key) : undefined

  return (
    <div className="max-w-xl mx-auto px-6 pb-[calc(5.5rem+env(safe-area-inset-bottom))] pt-6">
      <header className="space-y-2 mb-6">
        <div className="flex items-center gap-2">
          <Users className="h-6 w-6 text-primary" />
          <h1 className="text-3xl font-bold tracking-tight">Sponsor link</h1>
        </div>
        <p className="text-sm text-muted-foreground">
          Let your sponsor read your step work. Show him a code in person, or send him the link. Your answers are locked
          on this phone before they are sent. Only someone with the link can read them. He sees your answers to all step
          questions, nothing else.
        </p>
      </header>

      {notice && (
        <p role="alert" className="mb-4 text-sm text-destructive">
          {notice}
        </p>
      )}

      {!sponsorLink ? (
        <Button className="min-h-[44px] w-full" disabled={busy} onClick={() => void create()}>
          {busy ? 'Creating…' : 'Create sponsor link'}
        </Button>
      ) : (
        <Card>
          <CardContent className="p-6 space-y-4">
            <p role="status" className={sponsorLink.lastError ? 'text-sm text-destructive' : 'text-sm'}>
              {statusText(sponsorLink, upToDate)}
            </p>
            {showQr && linkUrl && (
              <div className="space-y-2">
                <div className="flex justify-center">
                  <div className="bg-white p-3" role="img" aria-label="Sponsor link QR code">
                    <QRCodeSVG value={linkUrl} level="M" size={260} marginSize={4} />
                  </div>
                </div>
                <p className="text-sm">
                  Ask your sponsor to point his phone camera at this. Anyone who scans it can read your step work, so
                  only show it to him.
                </p>
              </div>
            )}
            <Button className="min-h-[44px] w-full" variant="outline" onClick={() => setShowQr((shown) => !shown)}>
              {showQr ? 'Hide QR code' : 'Show QR code'}
            </Button>
            {linkUrl && <SendSponsorLink url={linkUrl} />}
            {sponsorLink.lastError !== 'too-large' && (
              <Button className="min-h-[44px] w-full" disabled={busy} onClick={() => void sendNow()}>
                {busy ? 'Working…' : 'Send now'}
              </Button>
            )}
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button className="min-h-[44px] w-full" variant="outline" disabled={busy}>
                  Stop sharing
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Stop sharing?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Your sponsor will no longer be able to read your step work. His notes stay on his phone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    className={buttonVariants({ variant: 'destructive' })}
                    onClick={() => void stopSharing()}
                  >
                    Stop sharing
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
            <details className="text-xs text-muted-foreground">
              <summary>Details</summary>
              <p className="break-all">Link id: {sponsorLink.id}</p>
            </details>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
