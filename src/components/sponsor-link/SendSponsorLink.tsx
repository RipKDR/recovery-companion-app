import { useState } from 'react'
import { Capacitor } from '@capacitor/core'
import { Copy } from 'lucide-react'
import {
  copyText,
  sponsorShareMessage,
  sponsorShareTargets,
  type SharePlatform,
  type ShareTarget,
} from '@/lib/sponsor-link/share'

function sharePlatform(): SharePlatform {
  const current = Capacitor.getPlatform()
  if (current === 'ios' || current === 'android') return current
  return 'web'
}

function opensInNewTab(href: string): boolean {
  return href.startsWith('https://') || href.startsWith('http://')
}

const CHIP =
  'flex min-h-12 items-center justify-center rounded-full bg-foreground/[0.06] px-4 text-[0.9375rem] font-semibold text-foreground transition-[background-color,transform] duration-150 hover:bg-foreground/[0.1] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'

/** The ways to send the link: an app per chip, then Copy. Each chip leaves for that app with the message written. */
export function SendSponsorLink({ url }: { url: string }) {
  const targets = sponsorShareTargets(url, sharePlatform())
  const [status, setStatus] = useState('')

  const copyLink = async () => {
    const copied = await copyText(url)
    setStatus(
      copied ? 'Link copied. Paste it into a message to your sponsor.' : "Couldn't copy the link. Try one of the apps above.",
    )
  }

  const copyForPaste = (target: ShareTarget) => {
    void copyText(sponsorShareMessage(url)).then((copied) => {
      setStatus(
        copied
          ? `Message copied. Paste it into ${target.label}.`
          : `Couldn't copy the message for ${target.label}. Try Copy link instead.`,
      )
    })
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        Anyone with the link can read your step work, and the app you send it through can see it. Send it only to your
        sponsor.
      </p>
      <div className="grid grid-cols-2 gap-2">
        {targets.map((target) => (
          <a
            key={target.id}
            href={target.href}
            {...(opensInNewTab(target.href) ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
            onClick={target.mode === 'paste' ? () => copyForPaste(target) : undefined}
            className={CHIP}
            data-testid={`share-${target.id}`}
          >
            {target.label}
          </a>
        ))}
        <button type="button" onClick={() => void copyLink()} className={`${CHIP} col-span-2 gap-2`} data-testid="button-copy-link">
          <Copy className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          Copy link
        </button>
      </div>
      <p className="min-h-5 text-sm font-medium text-foreground" role="status" data-testid="text-share-status">
        {status}
      </p>
      <p className="text-sm text-muted-foreground">Messenger and Instagram copy the message for you to paste into the chat.</p>
    </div>
  )
}
