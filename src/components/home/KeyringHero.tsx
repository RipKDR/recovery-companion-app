import { useEffect, useState } from 'react'
import { Link } from 'wouter'
import { getCleanDays, parseCleanDate } from '@/lib/time'
import { useRecoveryStore } from '@/store'
import { Keyring } from './Keyring'
import { earnedKeytags, formatCleanDuration, keytagLabel, keytagToPickUp, nextKeytag, pickupId, type KeytagSpec } from './keytags'

interface KeyringHeroProps {
  cleanDate: string
}

interface PickupProps {
  tag: KeytagSpec
  discreet: boolean
}

/**
 * Said once, as the tag catches on the ring. Points at the room, where the real keytag is handed over, instead of
 * cheering. Discreet mode says only that something was added.
 */
function Pickup({ tag, discreet }: PickupProps) {
  if (discreet) {
    return <p className="text-base font-medium text-foreground">Something new on your keyring.</p>
  }
  return (
    <div className="flex gap-3">
      <span
        aria-hidden="true"
        className="mt-[0.3rem] h-3 w-3 shrink-0 rounded-full shadow-[inset_0_0_0_1px_rgba(0,0,0,.25)]"
        style={{ background: tag.colour }}
      />
      <div>
        <p className="font-mono text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          {keytagLabel(tag)}
        </p>
        <p className="mt-1 text-base font-semibold text-foreground">Your {tag.name} keytag is on the ring.</p>
        <p className="mt-1 text-sm text-muted-foreground">
          {tag.id === 'welcome'
            ? 'Any meeting will hand you one, new or coming back.'
            : 'Pick up the real one at your next meeting.'}{' '}
          <Link
            href="/meetings"
            className="inline-flex min-h-11 items-center font-semibold text-foreground underline decoration-foreground/30 underline-offset-4 hover:decoration-foreground"
          >
            Find a meeting
          </Link>
        </p>
      </div>
    </div>
  )
}

/**
 * Home's top: the keyring, then clean time said plainly. No streaks, no score. A newly earned keytag drops onto
 * the ring instead of opening a pop-up.
 */
export function KeyringHero({ cleanDate }: KeyringHeroProps) {
  const discreet = useRecoveryStore((state) => state.settings.discreetMode)
  const feedback = useRecoveryStore((state) => state.settings.keyringFeedback)
  const reducedMotion = useRecoveryStore((state) => state.settings.reducedMotion)
  const pickedUp = useRecoveryStore((state) => state.celebratedMilestones)
  const celebrateMilestone = useRecoveryStore((state) => state.celebrateMilestone)
  const [now, setNow] = useState(() => new Date())
  // The tag picked up during this visit. Kept after the store records it, so the caption stays while Home is open.
  const [pickup, setPickup] = useState<KeytagSpec | null>(null)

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
          {discreet ? 'Your start date needs a look' : 'Your clean date needs a look'}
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
  const arriving = keytagToPickUp(clean, now, pickedUp || {})

  const days = getCleanDays(cleanDate, now.getTime()) ?? 0
  const next = nextKeytag(clean, now)

  const onArrive = () => {
    if (!arriving) return
    celebrateMilestone({
      id: pickupId(arriving),
      type: 'keytag',
      milestone: arriving.id,
      celebratedAtISO: new Date().toISOString(),
    })
    setPickup(arriving)
  }

  return (
    <div data-testid="clean-time-hero">
      <Keyring
        tagIds={tagIds}
        arriving={arriving?.id ?? null}
        onArrive={onArrive}
        discreet={discreet}
        feedback={feedback}
        reduceMotion={reducedMotion}
        className="-mx-6 rounded-none focus-visible:outline-offset-[-2px]"
      />
      <h2 id="sobriety-heading" className="mt-1 text-foreground">
        <span className="block text-[4.5rem] leading-[0.9] font-extrabold tracking-[-0.035em]" data-testid="clean-days">
          {days.toLocaleString()}
        </span>{' '}
        <span className="mt-2 block text-xl font-semibold tracking-[-0.01em]">
          {discreet ? (days === 1 ? 'day' : 'days') : days === 1 ? 'day clean' : 'days clean'}
        </span>
      </h2>
      <p className="mt-1 text-base text-muted-foreground">{formatCleanDuration(clean, now)}</p>
      {/* Always mounted, so a screen reader hears the pickup when it lands. */}
      <div aria-live="polite" className="empty:hidden mt-5 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-1 motion-safe:duration-500" data-testid="keytag-pickup">
        {pickup && <Pickup tag={pickup} discreet={discreet} />}
      </div>
      {next && !pickup && (
        <p className="mt-4 text-sm text-muted-foreground" data-testid="next-keytag">
          <span className="font-semibold text-foreground">
            {next.daysLeft} {next.daysLeft === 1 ? 'day' : 'days'}
          </span>{' '}
          {discreet ? 'to the next one' : `to your ${next.tag.name} keytag`}
        </p>
      )}
    </div>
  )
}
