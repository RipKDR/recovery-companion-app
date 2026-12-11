export type SharePlatform = 'ios' | 'android' | 'web'

export type ShareTargetId = 'whatsapp' | 'telegram' | 'messenger' | 'instagram' | 'gmail' | 'sms'

export interface ShareTarget {
  id: ShareTargetId
  label: string
  /**
   * Prefill opens the app with the message already written.
   * Paste copies the message and opens the app. Messenger and Instagram have no
   * share URL that keeps the key, which sits after # in the link.
   */
  mode: 'prefill' | 'paste'
  href: string
}

const SHARE_NOTE =
  'Recovery Companion sponsor link. Open it in Safari or Chrome. Anyone with this link can read my step work.'

export function sponsorShareMessage(url: string): string {
  return `${SHARE_NOTE}\n\n${url}`
}

/** Share URLs for one sponsor link. The key stays in the message body, never in an app-open address. */
export function sponsorShareTargets(url: string, platform: SharePlatform): ShareTarget[] {
  const message = encodeURIComponent(sponsorShareMessage(url))
  const sms = platform === 'ios' ? `sms:&body=${message}` : `sms:?body=${message}`
  return [
    { id: 'whatsapp', label: 'WhatsApp', mode: 'prefill', href: `https://wa.me/?text=${message}` },
    { id: 'telegram', label: 'Telegram', mode: 'prefill', href: `https://t.me/share/url?text=${message}` },
    { id: 'messenger', label: 'Messenger', mode: 'paste', href: 'https://www.messenger.com/' },
    { id: 'instagram', label: 'Instagram', mode: 'paste', href: 'https://www.instagram.com/direct/inbox/' },
    {
      id: 'gmail',
      label: 'Gmail',
      mode: 'prefill',
      href: `mailto:?subject=${encodeURIComponent('Sponsor link')}&body=${message}`,
    },
    { id: 'sms', label: 'SMS', mode: 'prefill', href: sms },
  ]
}

function legacyCopy(text: string): boolean {
  try {
    const area = document.createElement('textarea')
    area.value = text
    area.setAttribute('readonly', '')
    area.style.position = 'fixed'
    area.style.opacity = '0'
    document.body.appendChild(area)
    area.select()
    const ok = document.execCommand('copy')
    area.remove()
    return ok
  } catch {
    return false
  }
}

export function copyText(text: string): Promise<boolean> {
  if (navigator.clipboard?.writeText) {
    return navigator.clipboard.writeText(text).then(
      () => true,
      () => legacyCopy(text),
    )
  }
  return Promise.resolve(legacyCopy(text))
}
