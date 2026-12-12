import { useEffect, useState } from 'react'
import { Link } from 'wouter'
import { getCleanDays, parseCleanDate } from '@/lib/time'
import { Keyring } from './Keyring'
import { earnedKeytags, formatCleanDuration, nextKeytag } from './keytags'

interface KeyringHeroProps {
  cleanDate: string
}

/** Home's top: the keyring, then clean time said plainly. No streaks, no score. */
export function KeyringHero({ cleanDate }: KeyringHeroProps) {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 60_000)
    return () => clearInterval(interval)
  }, [])

  const clean = parseCleanDate(cleanDate, now.getTime())
  // A clean date the app can't read (in the future, or malformed) gets a way to fix it, not an empty hero.
  if (!clean) {
    return (
      <div className="pt-16" data-testid="clean-time-hero">
        <h2 id="sobriety-heading" className="text-xl font-semibold tracking-[-0.01em] text-foreground">
          Your clean date needs a look
        </h2>
        <p className="mt-1 text-base text-muted-foreground">
          It's in the future or unreadable, so your time can't be counted. Fix it in{' '}
          <Link href="/settings" className="font-semibold text-foreground underline underline-offset-4">
            Settings
          </Link>
          .
        </p>
      </div>
    )
  }
  // The keyring keys its physics on this string, so it only rebuilds when a tag is earned, not every minute.
  const tagIds = earnedKeytags(clean, now)
    .map((tag) => tag.id)
    .join(',')

  const days = getCleanDays(cleanDate, now.getTime()) ?? 0
  const next = nextKeytag(clean, now)

  return (
    <div data-testid="clean-time-hero">
      <Keyring tagIds={tagIds} className="-mx-6 rounded-none focus-visible:outline-offset-[-2px]" />
      <h2 id="sobriety-heading" className="mt-1 text-foreground">
        <span className="block text-[4.5rem] leading-[0.9] font-extrabold tracking-[-0.035em]" data-testid="clean-days">
          {days.toLocaleString()}
        </span>{' '}
        <span className="mt-2 block text-xl font-semibold tracking-[-0.01em]">{days === 1 ? 'day clean' : 'days clean'}</span>
      </h2>
      <p className="mt-1 text-base text-muted-foreground">{formatCleanDuration(clean, now)}</p>
      {next && (
        <p className="mt-4 text-sm text-muted-foreground">
          <span className="font-semibold text-foreground">
            {next.daysLeft} {next.daysLeft === 1 ? 'day' : 'days'}
          </span>{' '}
          to your {next.tag.name} keytag
        </p>
      )}
    </div>
  )
}
