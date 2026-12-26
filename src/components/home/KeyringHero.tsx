import { lazy, Suspense, useState, type ReactNode } from 'react'
import { AudioLines } from 'lucide-react'
import { Link } from 'wouter'
import { metalFor } from './keyring-style'
import { formatDateTime, getCleanDays, getTodayDateKey, parseCleanDate } from '@/lib/time'
import { useRecoveryStore } from '@/store'
import { Keyring } from './Keyring'
import { earnedKeytags, formatCleanDuration, keytagLabel, keytagToPickUp, keytagsFromIds, nextKeytag, pickupId, type KeytagSpec } from './keytags'

const KeytagSheet = lazy(() => import('./KeytagSheet'))

interface KeyringHeroProps {
  cleanDate: string
  now: Date
  timezone: string
  /** The member's avatar, when they have asked for it on Home. */
  figure?: ReactNode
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
        <p className="text-[0.8125rem] font-semibold text-muted-foreground">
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
/** A voice has just landed. The words say where, and pressing them goes there. */
function Arrived({ text, onOpen }: { text: string; onOpen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex min-h-14 w-full items-center gap-3 rounded-2xl bg-foreground/[0.06] px-4 py-3 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-1 motion-safe:duration-500"
    >
      <AudioLines className="h-5 w-5 shrink-0 text-foreground" aria-hidden="true" />
      <span className="min-w-0 text-base font-medium leading-snug text-foreground [overflow-wrap:anywhere]">{text}</span>
    </button>
  )
}

export function KeyringHero({ cleanDate, now, timezone, figure }: KeyringHeroProps) {
  const discreet = useRecoveryStore((state) => state.settings.discreetMode)
  const cover = useRecoveryStore((state) => state.settings.homeCover)
  const feedback = useRecoveryStore((state) => state.settings.keyringFeedback)
  const reducedMotion = useRecoveryStore((state) => state.settings.reducedMotion)
  const metal = useRecoveryStore((state) => state.settings.keyringMetal)
  const strap = useRecoveryStore((state) => state.settings.keyringStrap)
  // null until first opened, so the sheet's code loads only when it is wanted and it can animate closed.
  const [sheetOpen, setSheetOpen] = useState<boolean | null>(null)
  // A new number each time, so the sheet opens on the tag just tapped.
  const [opened, setOpened] = useState<{ tagId?: string; n: number }>({ n: 0 })
  const openSheet = (tagId?: string) => {
    setOpened((was) => ({ tagId, n: was.n + 1 }))
    setSheetOpen(true)
  }
  const voiceNotes = useRecoveryStore((state) => state.voiceNotes)
  // What was already here when Home opened. Anything from a link after that has just arrived.
  const [known] = useState(() => new Set(Object.keys(useRecoveryStore.getState().voiceNotes)))
  const pickedUp = useRecoveryStore((state) => state.celebratedMilestones)
  const celebrateMilestone = useRecoveryStore((state) => state.celebrateMilestone)
  // The tag picked up during this visit. Kept after the store records it, so the caption stays while Home is open.
  const [pickup, setPickup] = useState<KeytagSpec | null>(null)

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
  const tags = earnedKeytags(clean, now)
  const tagIds = tags.map((tag) => tag.id).join(',')
  const held = Object.values(voiceNotes)
  const voices = discreet
    ? ''
    : tags
        .flatMap((tag) => {
          const here = held.filter((note) => note.tagId === tag.id)
          return here.length ? [`${tag.id}:${here.some((note) => !note.heardAtISO) ? 2 : 1}`] : []
        })
        .join(',')
  const arrived = discreet
    ? undefined
    : held
        .filter((note) => note.source === 'link' && !note.heardAtISO && !known.has(note.id))
        .sort((a, b) => b.receivedAtISO.localeCompare(a.receivedAtISO))[0]
  const arrivedOn = arrived && keytagsFromIds(arrived.tagId)[0]
  const arriving = discreet ? null : keytagToPickUp(clean, now, pickedUp || {})

  const days = getCleanDays(cleanDate, now.getTime()) ?? 0
  const next = nextKeytag(clean, now)
  // The first 24 hours read as a beginning, not a zero. They can start on yesterday's date, so "today" is checked.
  const dayOne = days === 0
  const countingFrom =
    getTodayDateKey(timezone, clean) === getTodayDateKey(timezone, now)
      ? 'today'
      : formatDateTime(clean, timezone, { weekday: undefined, year: undefined })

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

  if (!discreet && cover === 'pocket') {
    const trim = metalFor(metal)
    return (
      <div className="pt-5" data-testid="clean-time-hero">
        <button type="button" className="flex min-h-28 w-full items-center gap-4 rounded-xl text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring" onClick={() => openSheet()} data-testid="button-keytags">
          <svg className="w-[30%] max-w-[7rem] shrink-0" viewBox="0 0 110 124" aria-hidden="true" data-testid="pocket-tags">
            <circle cx="55" cy="24" r="19" fill="none" stroke={trim.deep} strokeWidth="7" />
            <circle cx="55" cy="23" r="19" fill="none" stroke={trim.light} strokeWidth="3" />
            {tags.slice(-3).map((tag, index, stack) => (
              <g key={tag.id} transform={`rotate(${((stack.length - 1) / 2 - index) * 22} 55 42)`}>
                <path d="M32 55a23 23 0 0 1 46 0v46q0 10-10 10H42q-10 0-10-10Z" fill={tag.colour} stroke="#1115" />
                <path d="M35 56a20 20 0 0 1 40 0" fill="none" stroke="#fff5" strokeWidth="2" />
                <circle cx="55" cy="43" r="5" fill={trim.deep} stroke={trim.mid} strokeWidth="2" />
                <text x="55" y="80" textAnchor="middle" fontSize="23" fontWeight="800" fill={tag.ink}>{tag.figure}</text>
                <text x="55" y="94" textAnchor="middle" fontSize="7" fontWeight="700" fill={tag.ink}>{tag.unit}</text>
              </g>
            ))}
            <path d="M36 24a19 19 0 0 0 19 19" fill="none" stroke={trim.mid} strokeWidth="5" strokeLinecap="round" />
          </svg>
          <span className="min-w-0 [overflow-wrap:anywhere]">
            <span id="sobriety-heading" className="block text-lg font-semibold leading-tight">
              <span className="block font-serif text-[clamp(2rem,12vw,3.25rem)] font-medium leading-none tracking-tight text-primary" data-testid="clean-days">{dayOne ? 'Day one' : days.toLocaleString()}</span>
              {!dayOne && (days === 1 ? 'day clean' : 'days clean')}
            </span>
            {dayOne && <span className="mt-1 block text-sm text-muted-foreground">Counting from {countingFrom}</span>}
            <span className="mt-1 block text-sm font-medium underline decoration-foreground/30 underline-offset-4">Open keytags</span>
          </span>
        </button>
        {figure && <div className="mt-4">{figure}</div>}
        <div aria-live="polite" className="mt-3 empty:hidden" data-testid="voice-arrived">
          {arrived && arrivedOn && <Arrived text={`${arrived.from} left you their voice. Open your keytags.`} onOpen={() => openSheet(arrived.tagId)} />}
        </div>
        {sheetOpen !== null && <Suspense fallback={null}><KeytagSheet key={opened.n} tagIds={tagIds} initialTagId={arrived?.tagId} open={sheetOpen} onOpenChange={setSheetOpen} /></Suspense>}
      </div>
    )
  }

  return (
    <div data-testid="clean-time-hero">
      <Keyring
        tagIds={tagIds}
        arriving={arriving?.id ?? null}
        covered={!discreet && sheetOpen === true}
        onArrive={onArrive}
        discreet={discreet}
        feedback={discreet ? 'silent' : feedback}
        reduceMotion={reducedMotion}
        metal={discreet ? undefined : metal}
        strap={discreet ? undefined : strap}
        className="-mx-[min(1.5rem,6vw)] rounded-none focus-visible:outline-offset-[-2px]"
        voices={voices}
        onPick={discreet ? undefined : openSheet}
      />
      {discreet ? <h2 id="sobriety-heading" className="sr-only">Home</h2> : (
        <>
          <div className="flex items-end justify-between gap-4">
            <div className="min-w-0">
              <h2 id="sobriety-heading" className="mt-1 text-foreground">
                <span className="block font-serif text-[clamp(2.75rem,19vw,5rem)] font-medium leading-[0.9] text-primary tracking-[-0.035em] [font-optical-sizing:auto]" data-testid="clean-days">
                  {dayOne ? 'Day one' : days.toLocaleString()}
                </span>
                {!dayOne && (
                  <>
                    {' '}
                    <span className="mt-2 block text-xl font-semibold tracking-[-0.01em]">
                      {days === 1 ? 'day clean' : 'days clean'}
                    </span>
                  </>
                )}
              </h2>
              <p className={dayOne ? 'mt-3 text-base text-muted-foreground' : 'mt-1 text-base text-muted-foreground'}>
                {dayOne ? `Counting from ${countingFrom}` : formatCleanDuration(clean, now)}
              </p>
            </div>
            {figure}
          </div>
          {/* Always mounted, so a screen reader hears the pickup when it lands. */}
          {/* A voice that came in while Home was open. Always mounted, so it is read out when it lands. */}
          <div aria-live="polite" className="mt-4 empty:hidden" data-testid="voice-arrived">
            {arrived && arrivedOn && (
              <Arrived text={`${arrived.from} left you their voice. Tap your ${keytagLabel(arrivedOn)} keytag.`} onOpen={() => openSheet(arrived.tagId)} />
            )}
          </div>
          <div aria-live="polite" className="empty:hidden mt-5 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-1 motion-safe:duration-500" data-testid="keytag-pickup">
            {pickup && <Pickup tag={pickup} discreet={discreet} />}
          </div>
          {next && !pickup && (
            <p className="mt-4 text-sm text-muted-foreground" data-testid="next-keytag">
              <span className="font-semibold text-foreground">
                {next.daysLeft} {next.daysLeft === 1 ? 'day' : 'days'}
              </span>{' '}
              {`to your ${next.tag.unit === 'YEARS' ? `${next.tag.figure}-year` : next.tag.name} keytag`}
            </p>
          )}
          <button
            type="button"
            onClick={() => openSheet(arrived?.tagId)}
            className="mt-3 min-h-11 text-sm font-semibold text-foreground underline decoration-foreground/25 underline-offset-4 hover:decoration-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            data-testid="button-keytags"
          >
            {pickup ? 'Write on the back of it' : 'Turn your keytags over'}
          </button>
        </>
      )}
      {!discreet && sheetOpen !== null && (
        <Suspense fallback={null}>
          <KeytagSheet key={opened.n} tagIds={tagIds} initialTagId={opened.tagId} open={sheetOpen} onOpenChange={setSheetOpen} />
        </Suspense>
      )}
    </div>
  )
}