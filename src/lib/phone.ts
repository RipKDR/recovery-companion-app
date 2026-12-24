import { Capacitor } from '@capacitor/core'

/** Dialers accept spaces, but not every one: keep digits and a leading +. The (0) in "+61 (0)2" is not dialled. */
export function dial(phone: string) {
  const digits = typeof phone === 'string' ? phone.replace(/^(\s*\+\d+\s*)\(0\)/, '$1').replace(/[ ().-]/g, '') : ''
  return /^\+?\d{3,15}$/.test(digits) ? digits : ''
}

export const isDialable = (phone: unknown): phone is string => typeof phone === 'string' && dial(phone) !== ''

export const firstName = (name: string) => typeof name === 'string' ? name.trim().split(/\s+/)[0] ?? '' : ''

const isIOS = () => Capacitor.getPlatform() === 'ios' || /iPhone|iPad|iPod/.test(navigator.userAgent)

/** Opens a text with the words already in it. The member still presses send. iPhone wants "&" where Android wants "?". */
export function smsHref(phone: string, body = '') {
  const to = `sms:${dial(phone)}`
  return body ? `${to}${isIOS() ? '&' : '?'}body=${encodeURIComponent(body)}` : to
}

const escapeCard = (text: string) => text.replace(/[\\;,]/g, '\\$&').replace(/\s+/g, ' ').trim()

/** A plain contact card: a name and a number, and nothing that says where it came from. */
export function contactCard(name: string, phone: string) {
  const safe = escapeCard(name)
  return ['BEGIN:VCARD', 'VERSION:3.0', `N:;${safe};;;`, `FN:${safe}`, `TEL;TYPE=CELL:${dial(phone)}`, 'END:VCARD'].join('\r\n')
}