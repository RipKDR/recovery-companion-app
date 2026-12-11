import { Capacitor } from '@capacitor/core'
import { Button } from '@/components/ui/button'
import { useToast } from '@/hooks/use-toast'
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

export function SendSponsorLink({ url }: { url: string }) {
  const { toast } = useToast()
  const targets = sponsorShareTargets(url, sharePlatform())

  const copyLink = async () => {
    const copied = await copyText(url)
    toast(
      copied
        ? { title: 'Link copied' }
        : { title: "Couldn't copy the link", variant: 'destructive' },
    )
  }

  const copyForPaste = (target: ShareTarget) => {
    void copyText(sponsorShareMessage(url)).then((copied) => {
      toast(
        copied
          ? { title: `Message copied. Paste it into ${target.label}.` }
          : { title: "Couldn't copy the link", variant: 'destructive' },
      )
    })
  }

  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">Send the link</p>
      <p className="text-sm text-muted-foreground">
        Anyone with this link can read your step work. The app you send it through can see the link. Send it only to
        your sponsor.
      </p>
      <div className="grid grid-cols-2 gap-2">
        {targets.map((target) => (
          <Button key={target.id} asChild variant="outline" className="min-h-[44px] w-full">
            <a
              href={target.href}
              {...(opensInNewTab(target.href) ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
              onClick={target.mode === 'paste' ? () => copyForPaste(target) : undefined}
            >
              {target.label}
            </a>
          </Button>
        ))}
      </div>
      <Button type="button" variant="outline" className="min-h-[44px] w-full" onClick={() => void copyLink()}>
        Copy link
      </Button>
      <p className="text-xs text-muted-foreground">
        Messenger and Instagram copy a message with the link, for you to paste into the chat.
      </p>
    </div>
  )
}
