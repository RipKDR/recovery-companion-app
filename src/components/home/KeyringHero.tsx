import { lazy, Suspense, useState, type ReactNode, useEffect } from 'react'
import { AudioLines, RotateCw } from 'lucide-react'
import { Link } from 'wouter'
import { metalFor } from './keyring-style'
import { formatDateTime, getCleanDays, getTodayDateKey, parseCleanDate } from '@/lib/time'
import { useRecoveryStore } from '@/store'
import { Keyring } from './Keyring'
import { earnedKeytags, formatCleanDuration, keytagLabel, keytagToPickUp, keytagsFromIds, nextKeytag, pickupId, ringKeytags, type KeytagSpec } from './keytags'
import { baselined, seenKey } from '@/lib/unlocks'
import { OPEN_KEYTAGS } from '@/components/unlocks/events'

const KeytagSheet = lazy(() => import('./KeytagSheet'))

interface KeyringHeroProps {
  cleanDate: string
  now: Date
  timezone: string
  /** The member's avatar, when they have asked for it on Home. */
  figure?: ReactNode
}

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
  useEffect(() => {
    const open = (event: Event) => openSheet((event as CustomEvent<string>).detail)
    window.addEventListener(OPEN_KEYTAGS, open)
    return () => window.removeEventListener(OPEN_KEYTAGS, open)
  })
  const voiceNotes = useRecoveryStore((state) => state.voiceNotes)
  // What was already here when Home opened. Anything from a link after that has just arrived.
  const [known] = useState(() => new Set(Object.keys(useRecoveryStore.getState().voiceNotes)))
  const pickedUp = useRecoveryStore((state) => state.celebratedMilestones)
  const celebrateMilestone = useRecoveryStore((state) => state.celebrateMilestone)
  // The tag picked up during this visit. Kept after the store records it, so the caption stays while Home is open.
  const [pickup, setPickup] = useState<KeytagSpec | null>(null)
  // The tag left for the stage, decided as Home comes up. Undefined until then.
  const [turnedUp, setTurnedUp] = useState<KeytagSpec | null | undefined>(undefined)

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
  const current = earnedKeytags(clean, now)
  const tags = discreet ? current : ringKeytags(current, pickedUp ?? {})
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
  const toPickUp = discreet ? null : keytagToPickUp(clean, now, pickedUp || {})
  // A tag already due as Home comes up, and earned since moments began, swings onto the ring on the unlock stage
  // instead of dropping here. One earned while Home is open drops here as it always has.
  if (turnedUp === undefined) {
    const stage =
      toPickUp !== null &&
      baselined(pickedUp ?? {}, cleanDate) &&
      !pickedUp?.[seenKey({ kind: 'keytag', id: toPickUp.id })] &&
      // The hero can also turn up under an open sheet, as when the cover is changed: no stage then.
      !document.querySelector('[role="dialog"], [role="alertdialog"]')
    setTurnedUp(toPickUp && stage ? toPickUp : null)
  }
  const arriving = toPickUp && turnedUp?.id === toPickUp.id ? null : toPickUp
  // The tag to say so about: dropped here, or put on the ring by the stage.
  const onRing = pickup ?? (turnedUp && pickedUp?.[pickupId(turnedUp)] ? turnedUp : null)

  const pickupLine = onRing && (onRing.id === 'welcome' && tags.length > current.length
    ? 'Your earlier tags are still here.'
    : `Your ${onRing.name} keytag is on the ring.`)

  const days = getCleanDays(cleanDate, now.getTime()) ?? 0
  const next = nextKeytag(clean, now)
  const duration = formatCleanDuration(clean, now)
  // The numeral already gives the day count. Until there are months to show, give the start date instead.
  const detail = duration === `${days} ${days === 1 ? 'day' : 'days'}`
    ? `Since ${formatDateTime(clean, timezone, { weekday: undefined, year: undefined, hour: undefined, minute: undefined })}`
    : duration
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
          <div className="flex items-center justify-between gap-4">
            <h2 id="sobriety-heading" className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1 text-foreground [overflow-wrap:anywhere]">
              <span className="font-serif text-[clamp(2.75rem,18vw,5rem)] font-medium leading-[0.95] text-primary tracking-[-0.035em] [font-optical-sizing:auto] data-[first]:text-[min(2.75rem,12vw)]" data-first={dayOne || undefined} data-testid="clean-days">
                {dayOne ? 'Day one' : days.toLocaleString()}
              </span>
              <span className="min-w-0 flex-1 basis-28">
                {!dayOne && <span className="block text-xl font-semibold tracking-[-0.01em]">{days === 1 ? 'day clean' : 'days clean'}</span>}
                <span className="block text-base font-normal text-muted-foreground">
                  {dayOne ? `Counting from ${countingFrom}` : detail}
                </span>
              </span>
            </h2>
            {figure}
          </div>
          <button
            type="button"
            onClick={() => openSheet(arrived?.tagId)}
            className="over-scene flex min-h-11 w-full flex-wrap items-center justify-between gap-x-3 rounded-lg text-left text-sm text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring"
            data-testid="button-keytags"
          >
            <span aria-live="polite" data-testid="keytag-pickup">
              {pickupLine ?? (next && (
                <span data-testid="next-keytag">
                  {next.daysLeft} {next.daysLeft === 1 ? 'day' : 'days'} to your {next.tag.unit === 'YEARS' ? `${next.tag.figure}-year` : next.tag.name} keytag
                </span>
              ))}
            </span>
            <span className="inline-flex items-center gap-1 font-semibold text-foreground underline decoration-foreground/30 underline-offset-4">
              {onRing ? 'Write on it' : <><RotateCw className="size-[14px]" aria-hidden="true" />Flip tags</>}
            </span>
          </button>
          <div aria-live="polite" className="mt-4 empty:hidden" data-testid="voice-arrived">
            {arrived && arrivedOn && <Arrived text={`${arrived.from} left you their voice. Tap your ${keytagLabel(arrivedOn)} keytag.`} onOpen={() => openSheet(arrived.tagId)} />}
          </div>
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